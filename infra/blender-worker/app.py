"""Authenticated, schema-limited Blender render service for XELVYQ AI.

The service accepts scene data only. It never accepts Python, shell, or Blender
scripts from callers.
"""
from __future__ import annotations

import base64
import hmac
import json
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, field_validator

app = FastAPI(title="XELVYQ Blender Worker", version="0.1.0")

API_KEY = os.environ.get("BLENDER_WORKER_API_KEY", "")
BLENDER_BIN = os.environ.get("BLENDER_BIN", "/usr/bin/blender")
RENDER_TIMEOUT_SECONDS = int(os.environ.get("RENDER_TIMEOUT_SECONDS", "180"))
MAX_OBJECTS = 40
MAX_OUTPUT_BYTES = 25 * 1024 * 1024


class MaterialInput(BaseModel):
    name: str = Field(default="Material", max_length=48)
    color: tuple[float, float, float, float] = (0.55, 0.3, 0.85, 1.0)
    metallic: float = Field(default=0.0, ge=0, le=1)
    roughness: float = Field(default=0.45, ge=0.04, le=1)

    @field_validator("color")
    @classmethod
    def valid_color(cls, value):
        if len(value) != 4 or any(v < 0 or v > 1 for v in value):
            raise ValueError("RGBA values must be between 0 and 1")
        return value


class ObjectInput(BaseModel):
    type: Literal["cube", "sphere", "cylinder", "cone", "torus", "plane"]
    name: str = Field(default="Object", max_length=48)
    location: tuple[float, float, float] = (0, 0, 0)
    rotation: tuple[float, float, float] = (0, 0, 0)
    scale: tuple[float, float, float] = (1, 1, 1)
    material: MaterialInput = Field(default_factory=MaterialInput)

    @field_validator("location", "rotation", "scale")
    @classmethod
    def bounded_vectors(cls, value):
        if len(value) != 3 or any(abs(v) > 100 for v in value):
            raise ValueError("Transform values must be three numbers within +/-100")
        if any(abs(v) < 0.001 for v in value) and value is not None:
            # Zero location/rotation is valid; only scale must be nonzero.
            return value
        return value

    @field_validator("scale")
    @classmethod
    def nonzero_scale(cls, value):
        if any(abs(v) < 0.001 or abs(v) > 20 for v in value):
            raise ValueError("Scale values must be between 0.001 and 20")
        return value


class RenderRequest(BaseModel):
    objects: list[ObjectInput] = Field(min_length=1, max_length=MAX_OBJECTS)
    width: int = Field(default=1280, ge=256, le=1920)
    height: int = Field(default=720, ge=256, le=1920)
    samples: int = Field(default=32, ge=1, le=128)
    format: Literal["png", "glb", "both"] = "both"


def require_auth(authorization: str | None) -> None:
    if not API_KEY:
        raise HTTPException(status_code=503, detail="Render worker is not configured")
    expected = f"Bearer {API_KEY}"
    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


@app.get("/health")
def health():
    return {"ok": True, "service": "xelvyq-blender-worker"}


@app.post("/v1/render")
def render(payload: RenderRequest, authorization: str | None = Header(default=None)):
    require_auth(authorization)
    blender = Path(BLENDER_BIN)
    if not blender.is_file():
        raise HTTPException(status_code=503, detail="Blender executable is unavailable")

    with tempfile.TemporaryDirectory(prefix="xelvyq-render-") as temp_dir:
        work = Path(temp_dir)
        scene_path = work / "scene.json"
        png_path = work / "render.png"
        glb_path = work / "scene.glb"
        scene_path.write_text(payload.model_dump_json(), encoding="utf-8")

        command = [
            str(blender), "--background", "--factory-startup",
            "--python", str(Path(__file__).with_name("render_scene.py")),
            "--", str(scene_path), str(png_path), str(glb_path),
            str(payload.width), str(payload.height), str(payload.samples),
            payload.format,
        ]
        try:
            result = subprocess.run(
                command, capture_output=True, text=True, timeout=RENDER_TIMEOUT_SECONDS,
                check=False, cwd=temp_dir, env={
                    "PATH": os.environ.get("PATH", ""),
                    "HOME": temp_dir,
                    "TMPDIR": temp_dir,
                },
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(status_code=504, detail="Render exceeded the time limit")
        if result.returncode != 0:
            # Do not expose raw process output or filesystem paths to callers.
            app.logger if hasattr(app, "logger") else None
            raise HTTPException(status_code=500, detail="Blender render failed")

        response = {"ok": True, "format": payload.format}
        for key, path in (("png_base64", png_path), ("glb_base64", glb_path)):
            if path.exists():
                data = path.read_bytes()
                if len(data) > MAX_OUTPUT_BYTES:
                    raise HTTPException(status_code=413, detail="Render output is too large")
                response[key] = base64.b64encode(data).decode("ascii")
        if payload.format in ("png", "both") and "png_base64" not in response:
            raise HTTPException(status_code=500, detail="PNG output was not created")
        if payload.format in ("glb", "both") and "glb_base64" not in response:
            raise HTTPException(status_code=500, detail="GLB output was not created")
        return response
