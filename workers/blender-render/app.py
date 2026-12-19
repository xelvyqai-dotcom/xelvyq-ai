import hmac
import os
import subprocess
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.responses import Response

app = FastAPI(title="XELVYQ Blender Render Worker", version="0.1.0")

MAX_UPLOAD_BYTES = 30 * 1024 * 1024
RENDER_TIMEOUT_SECONDS = 120
BLENDER_BIN = os.environ.get("BLENDER_BIN", "blender")
WORKER_API_KEY = os.environ.get("WORKER_API_KEY", "")


@app.get("/health")
def health():
    return {"ok": True, "service": "xelvyq-blender-render", "version": "0.1.0"}


@app.post("/v1/render/glb")
async def render_glb(
    file: UploadFile = File(...),
    x_worker_key: str | None = Header(default=None),
):
    if not WORKER_API_KEY:
        raise HTTPException(status_code=503, detail="Render worker is not configured")
    if not x_worker_key or not hmac.compare_digest(x_worker_key, WORKER_API_KEY):
        raise HTTPException(status_code=401, detail="Unauthorized")
    if Path(file.filename or "").suffix.lower() != ".glb":
        raise HTTPException(status_code=415, detail="Upload a .glb scene file")

    payload = await file.read(MAX_UPLOAD_BYTES + 1)
    if not payload:
        raise HTTPException(status_code=400, detail="The uploaded file is empty")
    if len(payload) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="GLB exceeds the 30 MB upload limit")

    with tempfile.TemporaryDirectory(prefix="xelvyq-render-") as temp_dir:
        root = Path(temp_dir)
        source = root / "scene.glb"
        output = root / "render.png"
        source.write_bytes(payload)
        script = Path(__file__).with_name("render_scene.py")
        command = [
            BLENDER_BIN,
            "--background",
            "--factory-startup",
            "--disable-autoexec",
            "--python-exit-code",
            "1",
            "--python",
            str(script),
            "--",
            str(source),
            str(output),
        ]
        try:
            result = subprocess.run(
                command,
                cwd=temp_dir,
                capture_output=True,
                text=True,
                timeout=RENDER_TIMEOUT_SECONDS,
                check=False,
            )
        except subprocess.TimeoutExpired as exc:
            raise HTTPException(status_code=504, detail="Render exceeded the 120 second limit") from exc

        if result.returncode != 0 or not output.is_file():
            # Keep detailed Blender output in server logs, not in the public response.
            print("Blender render failed:", (result.stderr or result.stdout)[-4000:])
            raise HTTPException(status_code=422, detail="Blender could not render this GLB file")

        image_bytes = output.read_bytes()
        return Response(
            content=image_bytes,
            media_type="image/png",
            headers={"Cache-Control": "no-store", "X-Render-Engine": "Blender"},
        )
