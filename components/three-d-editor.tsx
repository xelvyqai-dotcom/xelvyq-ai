"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { Box, Circle, Download, FileUp, RotateCcw, Shapes, Sparkles } from "lucide-react";

type PrimitiveKind = "box" | "sphere" | "cylinder" | "torus";

export default function ThreeDEditor() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [objects, setObjects] = useState(0);
  const [message, setMessage] = useState("Ready · add an object or import a GLB/GLTF model.");
  const [color, setColor] = useState("#a78bfa");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#111019");
    scene.fog = new THREE.Fog("#111019", 14, 34);
    const camera = new THREE.PerspectiveCamera(45, host.clientWidth / Math.max(host.clientHeight, 1), 0.1, 100);
    camera.position.set(5, 4, 7);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.8, 0);
    scene.add(new THREE.HemisphereLight(0xded5ff, 0x242033, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(4, 8, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x9c70ff, 26, 18);
    rim.position.set(-4, 3, -3);
    scene.add(rim);
    const grid = new THREE.GridHelper(20, 20, 0x554477, 0x302a40);
    grid.position.y = -0.015;
    scene.add(grid);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: "#15131d", roughness: 0.92 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.03;
    scene.add(floor);

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    controlsRef.current = controls;
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resize = () => {
      if (!host.isConnected) return;
      camera.aspect = host.clientWidth / Math.max(host.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      controls.dispose();
      scene.traverse((item) => {
        if (item instanceof THREE.Mesh) {
          item.geometry.dispose();
          const materials = Array.isArray(item.material) ? item.material : [item.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  const addPrimitive = useCallback((kind: PrimitiveKind) => {
    const scene = sceneRef.current;
    if (!scene) return;
    let geometry: THREE.BufferGeometry;
    if (kind === "sphere") geometry = new THREE.SphereGeometry(0.8, 48, 32);
    else if (kind === "cylinder") geometry = new THREE.CylinderGeometry(0.65, 0.65, 1.5, 48);
    else if (kind === "torus") geometry = new THREE.TorusGeometry(0.7, 0.24, 20, 64);
    else geometry = new THREE.BoxGeometry(1.35, 1.35, 1.35);
    const material = new THREE.MeshStandardMaterial({ color, metalness: 0.42, roughness: 0.3 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set((Math.random() - 0.5) * 2.2, 0.8, (Math.random() - 0.5) * 2.2);
    mesh.name = kind[0].toUpperCase() + kind.slice(1) + " " + (objects + 1);
    scene.add(mesh);
    setObjects((count) => count + 1);
    setMessage(mesh.name + " added to the scene.");
  }, [color, objects]);

  const importModel = useCallback((file?: File) => {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setMessage("For the live 3D preview, import .glb or .gltf files. Open .blend projects in Blender.");
      return;
    }
    const url = URL.createObjectURL(file);
    setMessage("Loading " + file.name + "…");
    new GLTFLoader().load(url, (gltf) => {
      sceneRef.current?.add(gltf.scene);
      setObjects((count) => count + 1);
      setMessage("Imported " + file.name + " successfully.");
      URL.revokeObjectURL(url);
    }, undefined, () => {
      setMessage("Couldn't load this model. Check that the GLB/GLTF file is valid and try again.");
      URL.revokeObjectURL(url);
    });
  }, []);

  const exportScene = useCallback(async () => {
    const scene = sceneRef.current;
    if (!scene) return;
    setBusy(true);
    setMessage("Preparing GLB export…");
    try {
      const exportScene = new THREE.Scene();
      scene.children.forEach((child) => {
        if (child instanceof THREE.GridHelper || child instanceof THREE.Light || (child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry")) return;
        exportScene.add(child.clone(true));
      });
      const exporter = new GLTFExporter();
      const result = await exporter.parseAsync(exportScene, { binary: true, onlyVisible: true });
      const blob = new Blob([result as ArrayBuffer], { type: "model/gltf-binary" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "xelvyq-3d-scene.glb";
      link.click();
      URL.revokeObjectURL(url);
      setMessage("GLB exported. You can open it in Blender or another 3D tool.");
    } catch {
      setMessage("Export failed. Try removing the imported model and exporting again.");
    } finally {
      setBusy(false);
    }
  }, []);

  function resetScene() {
    const scene = sceneRef.current;
    if (!scene) return;
    const removable = scene.children.filter((child) => !(child instanceof THREE.GridHelper) && !(child instanceof THREE.Light) && !(child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry"));
    removable.forEach((child) => {
      scene.remove(child);
      child.traverse((item) => {
        if (item instanceof THREE.Mesh) {
          item.geometry.dispose();
          const materials = Array.isArray(item.material) ? item.material : [item.material];
          materials.forEach((material) => material.dispose());
        }
      });
    });
    setObjects(0);
    setMessage("Scene cleared. Add a new object to begin.");
  }

  return (
    <section style={{ border: "1px solid #342b48", borderRadius: 18, overflow: "hidden", background: "#111019" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "14px 16px", borderBottom: "1px solid #2b2539" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 13, fontWeight: 700 }}><Shapes size={17} color="#c3a8ff" /> Interactive 3D workspace <span style={{ color: "#8f879e", fontSize: 11, fontWeight: 400 }}>{objects} object(s)</span></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => fileRef.current?.click()} style={toolStyle}><FileUp size={14} /> Import GLB</button>
          <input ref={fileRef} type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" hidden onChange={(event) => importModel(event.target.files?.[0])} />
          <button onClick={exportScene} disabled={busy} style={{ ...toolStyle, background: "#a88aff", color: "#171020", borderColor: "#a88aff" }}><Download size={14} /> Export GLB</button>
          <button onClick={resetScene} style={toolStyle}><RotateCcw size={14} /> Clear</button>
        </div>
      </div>
      <div ref={hostRef} style={{ height: "min(54vh,500px)", minHeight: 300, width: "100%", touchAction: "pan-y" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "13px 16px", borderTop: "1px solid #2b2539" }}>
        <span style={{ color: "#aaa2b9", fontSize: 11, marginRight: 4 }}>ADD OBJECT</span>
        <button onClick={() => addPrimitive("box")} style={toolStyle}><Box size={14} /> Cube</button>
        <button onClick={() => addPrimitive("sphere")} style={toolStyle}><Circle size={14} /> Sphere</button>
        <button onClick={() => addPrimitive("cylinder")} style={toolStyle}>Cylinder</button>
        <button onClick={() => addPrimitive("torus")} style={toolStyle}>Torus</button>
        <label style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 11 }}>Material <input aria-label="Object material color" type="color" value={color} onChange={(event) => setColor(event.target.value)} style={{ width: 30, height: 26, border: 0, padding: 0, background: "transparent" }} /></label>
      </div>
      <div role="status" style={{ padding: "10px 16px", background: "#0d0c13", color: "#a8a0b7", fontSize: 11, lineHeight: 1.5 }}><Sparkles size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} />{message} Drag to orbit · pinch/scroll to zoom · right-drag to pan.</div>
    </section>
  );
}

const toolStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 7,
  border: "1px solid #45395c",
  borderRadius: 9,
  background: "#1a1724",
  color: "#ddd4ef",
  padding: "8px 11px",
  fontSize: 11,
  cursor: "pointer",
};
