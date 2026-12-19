"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { Box, Circle, Download, FileUp, RotateCcw, Shapes, Sparkles, Copy, Trash2, Move, Rotate3D, Scaling, Camera, Focus, Paintbrush, Workflow } from "lucide-react";

type PrimitiveKind = "box" | "sphere" | "cylinder" | "torus" | "cone" | "plane";
type TransformMode = "translate" | "rotate" | "scale";
type TransformKeyframe = { uuid: string; frame: number; position: [number,number,number]; rotation: [number,number,number]; scale: [number,number,number] };
type MaterialNode = "color" | "roughness" | "metalness";

export default function ThreeDEditor() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const selectedRef = useRef<THREE.Object3D | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const projectFileRef = useRef<HTMLInputElement>(null);
  const texturePaintRef = useRef<Map<string, { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }>>(new Map());
  const historyRef = useRef<{ undo: string[]; redo: string[] }>({ undo: [], redo: [] });
  const [historyVersion, setHistoryVersion] = useState(0);
  const [cameraFov, setCameraFov] = useState(45);
  const [objects, setObjects] = useState(0);
  const [selectedName, setSelectedName] = useState("");
  const [message, setMessage] = useState("Ready · add an object, select it, then transform your scene.");
  const [color, setColor] = useState("#a78bfa");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<TransformMode>("translate");
  const [prompt, setPrompt] = useState("");
  const [roughness, setRoughness] = useState(0.3);
  const [metalness, setMetalness] = useState(0.42);
  const [sceneRevision, setSceneRevision] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(1);
  const [keyframes, setKeyframes] = useState<TransformKeyframe[]>([]);
  const [playing, setPlaying] = useState(false);
  const [vertexIndex, setVertexIndex] = useState(0);
  const [vertexCoords, setVertexCoords] = useState<[number, number, number]>([0, 0, 0]);
  const [sculptMode, setSculptMode] = useState<"inflate" | "deflate" | "smooth">("inflate");
  const [sculptRadius, setSculptRadius] = useState(0.8);
  const [sculptStrength, setSculptStrength] = useState(0.35);
  const [sculptingEnabled, setSculptingEnabled] = useState(false);
  const [selectedFaceIndex, setSelectedFaceIndex] = useState<number | null>(null);
  const [extrusionDistance, setExtrusionDistance] = useState(0.35);
  const [uvProjection, setUvProjection] = useState<"xy" | "xz" | "yz">("xz");
  const [texturePaintEnabled, setTexturePaintEnabled] = useState(false);
  const [texturePaintColor, setTexturePaintColor] = useState("#ff4fd8");
  const [textureBrushSize, setTextureBrushSize] = useState(36);
  const [textureBrushOpacity, setTextureBrushOpacity] = useState(0.85);
  const [materialNodes, setMaterialNodes] = useState<MaterialNode[]>(["color", "roughness", "metalness"]);

  const makeHistorySnapshot = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return "";
    const snapshot = new THREE.Scene();
    scene.children.forEach((child) => {
      if (child instanceof THREE.GridHelper || child instanceof THREE.Light || child === transformRef.current?.getHelper() || (child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry")) return;
      snapshot.add(child.clone(true));
    });
    return JSON.stringify(snapshot.toJSON());
  }, []);

  const captureHistory = useCallback(() => {
    const snapshot = makeHistorySnapshot();
    if (!snapshot) return;
    const history = historyRef.current;
    history.undo.push(snapshot);
    if (history.undo.length > 50) history.undo.shift();
    history.redo = [];
    setHistoryVersion((version) => version + 1);
  }, [makeHistorySnapshot]);

  const restoreHistorySnapshot = useCallback((serialized: string) => {
    const scene = sceneRef.current;
    if (!scene) return;
    try {
      const restored = new THREE.ObjectLoader().parse(JSON.parse(serialized));
      const removable = scene.children.filter((child) => !(child instanceof THREE.GridHelper) && !(child instanceof THREE.Light) && child !== transformRef.current?.getHelper() && !(child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry"));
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
      const restoredChildren = restored.children.slice();
      restoredChildren.forEach((child) => scene.add(child));
      const meshes: THREE.Object3D[] = [];
      restoredChildren.forEach((child) => child.traverse((item) => { if (item instanceof THREE.Mesh) meshes.push(item); }));
      const first = restoredChildren[0] ?? null;
      selectedRef.current = first;
      if (first) transformRef.current?.attach(first); else transformRef.current?.detach();
      setSelectedName(first?.name || "");
      setObjects(meshes.length);
      setSelectedFaceIndex(null);
      setSceneRevision((revision) => revision + 1);
      setMessage("Scene history restored.");
    } catch {
      setMessage("Could not restore this history step.");
    }
  }, []);

  const undo = useCallback(() => {
    const history = historyRef.current;
    if (!history.undo.length) return;
    const current = makeHistorySnapshot();
    if (current) history.redo.push(current);
    const previous = history.undo.pop();
    if (previous) restoreHistorySnapshot(previous);
    setHistoryVersion((version) => version + 1);
    setMessage("Undo completed.");
  }, [makeHistorySnapshot, restoreHistorySnapshot]);

  const redo = useCallback(() => {
    const history = historyRef.current;
    if (!history.redo.length) return;
    const current = makeHistorySnapshot();
    if (current) history.undo.push(current);
    const next = history.redo.pop();
    if (next) restoreHistorySnapshot(next);
    setHistoryVersion((version) => version + 1);
    setMessage("Redo completed.");
  }, [makeHistorySnapshot, restoreHistorySnapshot]);

  const setCameraView = useCallback((view: "perspective" | "front" | "back" | "left" | "right" | "top") => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const target = controls.target.clone();
    const distance = Math.max(camera.position.distanceTo(target), 5);
    const offsets: Record<typeof view, THREE.Vector3> = {
      perspective: new THREE.Vector3(5, 4, 7),
      front: new THREE.Vector3(0, 0, distance),
      back: new THREE.Vector3(0, 0, -distance),
      left: new THREE.Vector3(-distance, 0, 0),
      right: new THREE.Vector3(distance, 0, 0),
      top: new THREE.Vector3(0, distance, 0.001),
    };
    camera.position.copy(target).add(offsets[view]);
    camera.up.set(0, 1, 0);
    if (view === "top") camera.up.set(0, 0, -1);
    camera.lookAt(target);
    controls.target.copy(target);
    controls.update();
    setMessage(view[0].toUpperCase() + view.slice(1) + " camera view.");
  }, []);

  const updateCameraFov = useCallback((value: number) => {
    const camera = cameraRef.current;
    if (!camera) return;
    const next = THREE.MathUtils.clamp(value, 20, 90);
    camera.fov = next;
    camera.updateProjectionMatrix();
    setCameraFov(next);
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!renderer || !camera || !controls || !sculptingEnabled) return;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let painting = false;
    const paint = (event: PointerEvent) => {
      const selected = selectedRef.current;
      if (!painting || !selected) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const meshes: THREE.Mesh[] = [];
      selected.traverse((item) => { if (item instanceof THREE.Mesh && item.visible) meshes.push(item); });
      if (selected instanceof THREE.Mesh && !meshes.includes(selected)) meshes.push(selected);
      const hit = raycaster.intersectObjects(meshes, false)[0];
      if (!hit || !(hit.object instanceof THREE.Mesh)) return;
      const mesh = hit.object, geometry = mesh.geometry;
      const position = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
      if (!position) return;
      if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
      const normals = geometry.getAttribute("normal") as THREE.BufferAttribute;
      const center = mesh.worldToLocal(hit.point.clone());
      const original = new Float32Array(position.array as ArrayLike<number>);
      const radius = Math.max(0.05, sculptRadius);
      for (let i = 0; i < position.count; i++) {
        const dx = original[i*3]-center.x, dy = original[i*3+1]-center.y, dz = original[i*3+2]-center.z;
        const distance = Math.hypot(dx,dy,dz);
        if (distance > radius) continue;
        const amount = sculptStrength * 0.16 * Math.pow(1-distance/radius,2);
        if (sculptMode === "smooth") {
          position.setXYZ(i, THREE.MathUtils.lerp(original[i*3],center.x,amount*.35), THREE.MathUtils.lerp(original[i*3+1],center.y,amount*.35), THREE.MathUtils.lerp(original[i*3+2],center.z,amount*.35));
        } else {
          const sign = sculptMode === "inflate" ? 1 : -1;
          position.setXYZ(i, original[i*3]+normals.getX(i)*amount*sign, original[i*3+1]+normals.getY(i)*amount*sign, original[i*3+2]+normals.getZ(i)*amount*sign);
        }
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    };
    const down = (event: PointerEvent) => { if (event.button !== 0) return; captureHistory(); painting = true; controls.enabled = false; renderer.domElement.setPointerCapture?.(event.pointerId); paint(event); };
    const move = (event: PointerEvent) => { if (painting) paint(event); };
    const up = () => { painting = false; controls.enabled = true; };
    renderer.domElement.addEventListener("pointerdown",down); renderer.domElement.addEventListener("pointermove",move);
    renderer.domElement.addEventListener("pointerup",up); renderer.domElement.addEventListener("pointercancel",up);
    return () => { up(); renderer.domElement.removeEventListener("pointerdown",down); renderer.domElement.removeEventListener("pointermove",move); renderer.domElement.removeEventListener("pointerup",up); renderer.domElement.removeEventListener("pointercancel",up); };
  }, [sculptingEnabled, sculptMode, sculptRadius, sculptStrength]);

  useEffect(() => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!renderer || !camera || !controls || !texturePaintEnabled) return;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let painting = false;
    const paintAt = (event: PointerEvent) => {
      const selected = selectedRef.current;
      if (!selected) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const meshes: THREE.Mesh[] = [];
      selected.traverse((item) => { if (item instanceof THREE.Mesh && item.visible) meshes.push(item); });
      if (selected instanceof THREE.Mesh && !meshes.includes(selected)) meshes.push(selected);
      const hit = raycaster.intersectObjects(meshes, false)[0];
      if (!hit || !(hit.object instanceof THREE.Mesh) || !hit.uv) return;
      const mesh = hit.object;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (!materials.some((material) => material instanceof THREE.MeshStandardMaterial)) return;
      const textureId = typeof mesh.userData.xelvyqTexturePaintId === "string"
        ? mesh.userData.xelvyqTexturePaintId
        : (mesh.userData.xelvyqTexturePaintId = mesh.uuid);
      let entry = texturePaintRef.current.get(textureId);
      if (!entry) {
        const canvas = document.createElement("canvas");
        canvas.width = 1024; canvas.height = 1024;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        entry = { canvas, texture };
        texturePaintRef.current.set(textureId, entry);
      }
      materials.forEach((material) => {
        if (material instanceof THREE.MeshStandardMaterial) {
          material.map = entry!.texture;
          material.needsUpdate = true;
        }
      });
      const context = entry.canvas.getContext("2d");
      if (!context) return;
      const x = THREE.MathUtils.clamp(hit.uv.x * entry.canvas.width, 0, entry.canvas.width);
      const y = THREE.MathUtils.clamp((1 - hit.uv.y) * entry.canvas.height, 0, entry.canvas.height);
      context.globalAlpha = textureBrushOpacity;
      context.fillStyle = texturePaintColor;
      context.beginPath();
      context.arc(x, y, Math.max(1, textureBrushSize / 2), 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
      entry.texture.needsUpdate = true;
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !selectedRef.current) return;
      captureHistory();
      paintAt(event);
      painting = true;
      controls.enabled = false;
      renderer.domElement.setPointerCapture?.(event.pointerId);
    };
    const move = (event: PointerEvent) => { if (painting) paintAt(event); };
    const up = () => { painting = false; controls.enabled = true; };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);
    return () => {
      up();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointercancel", up);
    };
  }, [texturePaintEnabled, texturePaintColor, textureBrushSize, textureBrushOpacity, captureHistory]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#111019");
    scene.fog = new THREE.Fog("#111019", 14, 34);
    const camera = new THREE.PerspectiveCamera(45, host.clientWidth / Math.max(host.clientHeight, 1), 0.1, 1000);
    camera.position.set(5, 4, 7);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.8, 0);
    const transform = new TransformControls(camera, renderer.domElement);
    transform.setMode("translate");
    transform.addEventListener("dragging-changed", (event) => { controls.enabled = !event.value; if (event.value) captureHistory(); });
    scene.add(transform.getHelper());
    scene.add(new THREE.HemisphereLight(0xded5ff, 0x242033, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(4, 8, 5);
    key.castShadow = true;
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
    floor.receiveShadow = true;
    scene.add(floor);

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    controlsRef.current = controls;
    transformRef.current = transform;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const pointerDown = (event: PointerEvent) => { downX = event.clientX; downY = event.clientY; };
    const pointerUp = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - downX, event.clientY - downY) > 5 || transform.dragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const candidates: THREE.Object3D[] = [];
      scene.traverse((item) => { if (item instanceof THREE.Mesh && item !== floor && item.visible) candidates.push(item); });
      const intersection = raycaster.intersectObjects(candidates, false)[0];
      const hit = intersection?.object ?? null;
      setSelectedFaceIndex(intersection?.faceIndex ?? null);
      selectedRef.current = hit;
      if (hit) {
        transform.attach(hit);
        setVertexIndex(0);
        const editable = hit instanceof THREE.Mesh ? hit : (() => { let found: THREE.Mesh | null = null; hit.traverse((item) => { if (!found && item instanceof THREE.Mesh) found = item; }); return found; })();
        const attr = editable?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
        if (attr?.count) setVertexCoords([attr.getX(0), attr.getY(0), attr.getZ(0)]);
        setSelectedName(hit.name || "3D object");
        setMessage("Selected " + (hit.name || "object") + " · use the gizmo or transform controls below.");
      } else {
        transform.detach();
        setSelectedName("");
        setMessage("Selection cleared. Click an object to select it.");
      }
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    let raf = 0;
    const animate = () => { raf = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); };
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
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      transform.dispose();
      controls.dispose();
      scene.traverse((item) => {
        if (item instanceof THREE.Mesh) {
          item.geometry.dispose();
          const materials = Array.isArray(item.material) ? item.material : [item.material];
          materials.forEach((material) => material.dispose());
        }
      });
      texturePaintRef.current.forEach(({ texture }) => texture.dispose());
      texturePaintRef.current.clear();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
      transformRef.current = null;
    };
  }, []);

  const addPrimitive = useCallback((kind: PrimitiveKind) => {
    const scene = sceneRef.current;
    if (!scene) return;
    captureHistory();
    let geometry: THREE.BufferGeometry;
    if (kind === "sphere") geometry = new THREE.SphereGeometry(0.8, 48, 32);
    else if (kind === "cylinder") geometry = new THREE.CylinderGeometry(0.65, 0.65, 1.5, 48);
    else if (kind === "torus") geometry = new THREE.TorusGeometry(0.7, 0.24, 20, 64);
    else if (kind === "cone") geometry = new THREE.ConeGeometry(0.75, 1.5, 48);
    else if (kind === "plane") geometry = new THREE.PlaneGeometry(1.6, 1.6, 1, 1);
    else geometry = new THREE.BoxGeometry(1.35, 1.35, 1.35);
    const material = new THREE.MeshStandardMaterial({ color, metalness, roughness, side: kind === "plane" ? THREE.DoubleSide : THREE.FrontSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.position.set((Math.random() - 0.5) * 2.2, 0.8, (Math.random() - 0.5) * 2.2);
    mesh.name = kind[0].toUpperCase() + kind.slice(1) + " " + (objects + 1);
    scene.add(mesh);
    transformRef.current?.attach(mesh);
    selectedRef.current = mesh;
    setSelectedName(mesh.name);
    setObjects((count) => count + 1);
    setSceneRevision((n) => n + 1);
    setMessage(mesh.name + " added and selected.");
  }, [color, objects, metalness, roughness]);

  const buildFromPrompt = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    captureHistory();
    const idea = prompt.trim();
    if (!idea) { setMessage("Describe a 3D idea first."); return; }
    const words = idea.toLowerCase();
    const group: THREE.Object3D[] = [];
    const metal = words.includes("metal") || words.includes("chrome") || words.includes("robot");
    const material = (hex: string, metallic = metal) => new THREE.MeshStandardMaterial({ color: hex, metalness: metallic ? 0.82 : 0.28, roughness: metallic ? 0.2 : 0.38 });
    const add = (geometry: THREE.BufferGeometry, name: string, hex = color, x = 0, y = 0.8, z = 0, scale = 1) => {
      const mesh = new THREE.Mesh(geometry, material(hex));
      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      group.push(mesh);
    };
    const purple = "#9d70ff";
    const silver = "#c7c4d2";
    const accent = words.includes("gold") ? "#d7ad55" : words.includes("blue") ? "#4f9cff" : purple;
    const title = idea.slice(0, 38);
    // Build a local procedural composition from the words in the brief; no external AI service is called.
    if (words.includes("robot") || words.includes("character")) {
      add(new THREE.SphereGeometry(0.62, 32, 24), title + " · head", silver, 0, 2.05, 0);
      add(new THREE.BoxGeometry(1.05, 1.15, 0.58), title + " · body", accent, 0, 0.95, 0);
      add(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 20), title + " · left arm", silver, -0.78, 1.0, 0);
      add(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 20), title + " · right arm", silver, 0.78, 1.0, 0);
      add(new THREE.CylinderGeometry(0.19, 0.22, 0.85, 20), title + " · left leg", accent, -0.3, 0.18, 0);
      add(new THREE.CylinderGeometry(0.19, 0.22, 0.85, 20), title + " · right leg", accent, 0.3, 0.18, 0);
    } else if (words.includes("ring") || words.includes("logo") || words.includes("orb")) {
      add(new THREE.TorusKnotGeometry(0.78, 0.22, 120, 18), title + " · hero form", accent, 0, 1.1, 0);
      add(new THREE.TorusGeometry(1.25, 0.045, 12, 80), title + " · orbit", silver, 0, 1.1, 0);
      add(new THREE.SphereGeometry(0.2, 24, 16), title + " · core", silver, 0, 1.1, 0);
    } else if (words.includes("car") || words.includes("vehicle")) {
      add(new THREE.BoxGeometry(2.6, 0.48, 1.2), title + " · chassis", accent, 0, 0.58, 0);
      add(new THREE.BoxGeometry(1.35, 0.62, 1.0), title + " · cabin", silver, 0, 1.05, -0.05);
      [-0.85, 0.85].forEach((x) => [-0.58, 0.58].forEach((z) => add(new THREE.CylinderGeometry(0.29, 0.29, 0.18, 32), title + " · wheel", "#24212d", x, 0.3, z)));
    } else {
      add(new THREE.CylinderGeometry(1.05, 1.2, 0.28, 64), title + " · display plinth", "#292536", 0, 0.12, 0);
      if (words.includes("sphere") || words.includes("orb")) add(new THREE.SphereGeometry(0.78, 48, 32), title + " · hero sphere", accent, 0, 1.15, 0);
      else if (words.includes("cylinder") || words.includes("bottle")) add(new THREE.CylinderGeometry(0.48, 0.58, 1.65, 48), title + " · hero form", silver, 0, 1.08, 0);
      else add(new THREE.BoxGeometry(1.35, 1.35, 1.35), title + " · hero object", accent, 0, 1.05, 0);
      if (words.includes("futur") || words.includes("sci") || words.includes("product") || words.includes("premium")) {
        add(new THREE.TorusGeometry(1.05, 0.035, 12, 80), title + " · halo", purple, 0, 1.25, 0);
        add(new THREE.SphereGeometry(0.13, 20, 16), title + " · accent light", silver, 1.15, 1.9, 0);
      }
    }
    if (!group.length) { setMessage("Couldn't interpret that brief. Try product, robot, car, sphere, ring or futuristic."); return; }
    const first = group[0];
    selectedRef.current = first;
    transformRef.current?.attach(first);
    setSelectedName(first.name);
    setObjects((count) => count + group.length);
    setSceneRevision((n) => n + 1);
    setMessage("Built " + group.length + " procedural parts from your brief. Select parts to refine them.");
  }, [prompt, color]);

  const importModel = useCallback((file?: File) => {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setMessage("Live preview supports .glb and self-contained .gltf files. Open .blend projects in Blender desktop.");
      return;
    }
    const url = URL.createObjectURL(file);
    setMessage("Loading " + file.name + "…");
    new GLTFLoader().load(url, (gltf) => {
      captureHistory();
      const model = gltf.scene;
      model.name = file.name;
      model.traverse((item) => { if (item instanceof THREE.Mesh) { item.castShadow = true; item.receiveShadow = true; } });
      sceneRef.current?.add(model);
      transformRef.current?.attach(model);
      selectedRef.current = model;
      setSelectedName(model.name);
      setObjects((count) => count + 1);
      setSceneRevision((n) => n + 1);
      setMessage("Imported " + file.name + " successfully.");
      URL.revokeObjectURL(url);
    }, undefined, () => {
      setMessage("Couldn't load this model. Check that the GLB/GLTF is valid and self-contained.");
      URL.revokeObjectURL(url);
    });
  }, []);

  const saveProject = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    try {
      const project = new THREE.Scene();
      project.name = "XELVYQ AI 3D Project";
      scene.children.forEach((child) => {
        if (child instanceof THREE.GridHelper || child instanceof THREE.Light || child === transformRef.current?.getHelper() || (child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry")) return;
        project.add(child.clone(true));
      });
      const texturePaints: Array<{ id: string; dataUrl: string }> = [];
      project.traverse((item) => {
        if (!(item instanceof THREE.Mesh)) return;
        const id = item.userData.xelvyqTexturePaintId;
        if (typeof id !== "string") return;
        const painted = texturePaintRef.current.get(id);
        if (painted) texturePaints.push({ id, dataUrl: painted.canvas.toDataURL("image/png") });
      });
      const json = project.toJSON();
      const blob = new Blob([JSON.stringify({
        format: "XELVYQ-3D",
        version: 2,
        savedAt: new Date().toISOString(),
        scene: json,
        texturePaints,
      }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "xelvyq-3d-project.json";
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Project saved as an editable XELVYQ 3D JSON file.");
    } catch {
      setMessage("Project save failed. Try exporting the scene as GLB instead.");
    }
  }, []);

  const loadProject = useCallback(async (file?: File) => {
    if (!file) return;
    try {
      captureHistory();
      const data = JSON.parse(await file.text());
      const payload = data?.format === "XELVYQ-3D" ? data.scene : data;
      if (!payload || typeof payload !== "object" || !payload.object) throw new Error("Invalid project");
      const loaded = new THREE.ObjectLoader().parse(payload);
      const scene = sceneRef.current;
      if (!scene) return;

      texturePaintRef.current.forEach(({ texture }) => texture.dispose());
      texturePaintRef.current.clear();
      const texturePaints = Array.isArray(data?.texturePaints) ? data.texturePaints : [];
      for (const savedPaint of texturePaints) {
        if (!savedPaint || typeof savedPaint.id !== "string" || typeof savedPaint.dataUrl !== "string" || !savedPaint.dataUrl.startsWith("data:image/")) continue;
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error("Could not decode a saved texture"));
          image.src = savedPaint.dataUrl;
        });
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth || 1024;
        canvas.height = image.naturalHeight || 1024;
        const context = canvas.getContext("2d");
        if (!context) continue;
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = rendererRef.current?.capabilities.getMaxAnisotropy() ?? 1;
        loaded.traverse((item) => {
          if (!(item instanceof THREE.Mesh) || item.userData.xelvyqTexturePaintId !== savedPaint.id) return;
          const materials = Array.isArray(item.material) ? item.material : [item.material];
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.map = texture;
              material.needsUpdate = true;
            }
          });
        });
        texturePaintRef.current.set(savedPaint.id, { canvas, texture });
      }
      const removable = scene.children.filter((child) => !(child instanceof THREE.GridHelper) && !(child instanceof THREE.Light) && child !== transformRef.current?.getHelper() && !(child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry"));
      removable.forEach((child) => { scene.remove(child); child.traverse((item) => { if (item instanceof THREE.Mesh) { item.geometry.dispose(); const mats = Array.isArray(item.material) ? item.material : [item.material]; mats.forEach((mat) => mat.dispose()); } }); });
      loaded.children.slice().forEach((child) => scene.add(child));
      const meshes: THREE.Object3D[] = [];
      loaded.children.forEach((child) => child.traverse((item) => { if (item instanceof THREE.Mesh) meshes.push(item); }));
      const first = loaded.children[0] ?? null;
      selectedRef.current = first;
      if (first) transformRef.current?.attach(first); else transformRef.current?.detach();
      setSelectedName(first?.name || "");
      setObjects(meshes.length);
      setSelectedFaceIndex(null);
      setSceneRevision((n) => n + 1);
      setMessage("Loaded " + file.name + " · " + meshes.length + " mesh(es) and " + texturePaints.length + " saved texture paint layer(s) restored.");
    } catch {
      setMessage("Couldn't load this project. Choose a valid XELVYQ 3D JSON project file.");
    }
  }, []);

  const exportScene = useCallback(async () => {
    const scene = sceneRef.current;
    if (!scene) return;
    setBusy(true);
    setMessage("Preparing GLB export…");
    try {
      const output = new THREE.Scene();
      scene.children.forEach((child) => {
        if (child instanceof THREE.GridHelper || child instanceof THREE.Light || child === transformRef.current?.getHelper() || (child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry")) return;
        output.add(child.clone(true));
      });
      const result = await new GLTFExporter().parseAsync(output, { binary: true, onlyVisible: true });
      const blob = new Blob([result as ArrayBuffer], { type: "model/gltf-binary" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "xelvyq-3d-scene.glb";
      link.click();
      URL.revokeObjectURL(url);
      setMessage("GLB exported successfully · ready for Blender or another 3D tool.");
    } catch {
      setMessage("Export failed. Check the imported model and try again.");
    } finally { setBusy(false); }
  }, []);


  const updateSelectedMaterial = useCallback((next: { color?: string; roughness?: number; metalness?: number }) => {
    const selected = selectedRef.current;
    if (!selected) { setMessage("Select an object first to edit its material."); return; }
    captureHistory();
    selected.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      const mats = Array.isArray(item.material) ? item.material : [item.material];
      mats.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          if (next.color) mat.color.set(next.color);
          if (next.roughness !== undefined) mat.roughness = next.roughness;
          if (next.metalness !== undefined) mat.metalness = next.metalness;
          mat.needsUpdate = true;
        }
      });
    });
    if (next.color) setColor(next.color);
    if (next.roughness !== undefined) setRoughness(next.roughness);
    if (next.metalness !== undefined) setMetalness(next.metalness);
    setMessage("Selected object's material updated.");
  }, []);

  const toggleMaterialNode = (node: MaterialNode) => {
    setMaterialNodes((current) => current.includes(node) ? current.filter((item) => item !== node) : [...current, node]);
  };

  const applyMaterialNodeGraph = () => {
    const selected = selectedRef.current;
    if (!selected) { setMessage("Select an object before applying the material node graph."); return; }
    if (!materialNodes.length) { setMessage("Add at least one material input node first."); return; }
    captureHistory();
    let updated = 0;
    selected.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      const materials = Array.isArray(item.material) ? item.material : [item.material];
      materials.forEach((material) => {
        if (!(material instanceof THREE.MeshStandardMaterial)) return;
        if (materialNodes.includes("color")) material.color.set(color);
        if (materialNodes.includes("roughness")) material.roughness = roughness;
        if (materialNodes.includes("metalness")) material.metalness = metalness;
        material.needsUpdate = true;
        updated++;
      });
    });
    setMessage(updated ? "Material node graph applied to " + updated + " PBR material slot(s)." : "This object has no supported MeshStandardMaterial slots.");
  };

  const getEditableMesh = () => {
    const selected = selectedRef.current;
    if (!selected) return null;
    if (selected instanceof THREE.Mesh && selected.geometry.getAttribute("position")) return selected;
    let mesh: THREE.Mesh | null = null;
    selected.traverse((item) => { if (!mesh && item instanceof THREE.Mesh && item.geometry.getAttribute("position")) mesh = item; });
    return mesh;
  };
  const loadVertex = (index: number) => {
    const mesh = getEditableMesh();
    const position = mesh?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!position || index < 0 || index >= position.count) { setMessage("Vertex index is outside the selected mesh."); return; }
    setVertexIndex(index);
    setVertexCoords([position.getX(index), position.getY(index), position.getZ(index)]);
  };
  const updateVertex = (axis: 0 | 1 | 2, value: number) => {
    const mesh = getEditableMesh();
    const position = mesh?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!position || vertexIndex < 0 || vertexIndex >= position.count || !Number.isFinite(value)) return;
    captureHistory();
    position.setXYZ(vertexIndex,
      axis === 0 ? value : position.getX(vertexIndex),
      axis === 1 ? value : position.getY(vertexIndex),
      axis === 2 ? value : position.getZ(vertexIndex));
    position.needsUpdate = true;
    mesh!.geometry.computeVertexNormals();
    mesh!.geometry.computeBoundingBox();
    mesh!.geometry.computeBoundingSphere();
    setVertexCoords((old) => old.map((v, i) => i === axis ? value : v) as [number, number, number]);
    setMessage("Edited vertex " + vertexIndex + " on " + mesh!.name + ". Normals and bounds recalculated.");
  };

  const applySculptBrush = () => {
    const mesh = getEditableMesh();
    const position = mesh?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!mesh || !position || vertexIndex < 0 || vertexIndex >= position.count) {
      setMessage("Select a mesh and a valid vertex before sculpting.");
      return;
    }
    captureHistory();
    const geometry = mesh.geometry;
    const center = new THREE.Vector3(position.getX(vertexIndex), position.getY(vertexIndex), position.getZ(vertexIndex));
    const radius = Math.max(0.01, sculptRadius);
    const strength = THREE.MathUtils.clamp(sculptStrength, 0, 1);
    let normals = geometry.getAttribute("normal") as THREE.BufferAttribute | undefined;
    if (!normals || normals.count !== position.count) {
      geometry.computeVertexNormals();
      normals = geometry.getAttribute("normal") as THREE.BufferAttribute;
    }
    const original = new Float32Array(position.array as ArrayLike<number>);
    let adjacency: Set<number>[] | null = null;
    if (sculptMode === "smooth") {
      adjacency = Array.from({ length: position.count }, () => new Set<number>());
      const index = geometry.getIndex();
      const triangleCount = index ? index.count : position.count;
      for (let i = 0; i + 2 < triangleCount; i += 3) {
        const a = index ? index.getX(i) : i;
        const b = index ? index.getX(i + 1) : i + 1;
        const d = index ? index.getX(i + 2) : i + 2;
        adjacency[a]?.add(b); adjacency[a]?.add(d);
        adjacency[b]?.add(a); adjacency[b]?.add(d);
        adjacency[d]?.add(a); adjacency[d]?.add(b);
      }
    }
    let changed = 0;
    for (let i = 0; i < position.count; i++) {
      const x = original[i * 3], y = original[i * 3 + 1], z = original[i * 3 + 2];
      const distance = Math.hypot(x - center.x, y - center.y, z - center.z);
      if (distance > radius) continue;
      const falloff = Math.pow(1 - distance / radius, 2);
      const amount = strength * falloff;
      if (sculptMode === "smooth") {
        const neighbours = adjacency?.[i];
        if (!neighbours?.size) continue;
        let ax = 0, ay = 0, az = 0;
        neighbours.forEach((n) => { ax += original[n * 3]; ay += original[n * 3 + 1]; az += original[n * 3 + 2]; });
        const count = neighbours.size;
        position.setXYZ(i,
          x + (ax / count - x) * amount,
          y + (ay / count - y) * amount,
          z + (az / count - z) * amount);
      } else {
        const direction = sculptMode === "inflate" ? 1 : -1;
        position.setXYZ(i,
          x + normals.getX(i) * amount * 0.35 * direction,
          y + normals.getY(i) * amount * 0.35 * direction,
          z + normals.getZ(i) * amount * 0.35 * direction);
      }
      changed++;
    }
    if (!changed) {
      setMessage("No vertices were inside the brush radius. Increase the radius or choose another vertex.");
      return;
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    setVertexCoords([position.getX(vertexIndex), position.getY(vertexIndex), position.getZ(vertexIndex)]);
    setMessage(sculptMode[0].toUpperCase() + sculptMode.slice(1) + " brush affected " + changed + " vertices on " + mesh.name + ".");
  };

  const extrudeSelectedFace = () => {
    const mesh = getEditableMesh();
    const faceIndex = selectedFaceIndex;
    if (!mesh || faceIndex === null) {
      setMessage("Click a visible mesh face in the viewport first.");
      return;
    }
    captureHistory();
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const position = source.getAttribute("position") as THREE.BufferAttribute;
    const start = faceIndex * 3;
    if (start + 2 >= position.count) {
      source.dispose();
      setMessage("The selected face is no longer available. Select it again.");
      return;
    }
    const a = new THREE.Vector3().fromBufferAttribute(position, start);
    const b = new THREE.Vector3().fromBufferAttribute(position, start + 1);
    const d = new THREE.Vector3().fromBufferAttribute(position, start + 2);
    const normal = new THREE.Triangle(a, b, d).getNormal(new THREE.Vector3()).normalize();
    const offset = normal.clone().multiplyScalar(extrusionDistance);
    const topA = a.clone().add(offset), topB = b.clone().add(offset), topD = d.clone().add(offset);
    const values: number[] = [];
    const uvSource = source.getAttribute("uv") as THREE.BufferAttribute | undefined;
    const uvValues: number[] = [];
    for (let i = 0; i < position.count; i++) {
      if (i >= start && i <= start + 2) continue;
      values.push(position.getX(i), position.getY(i), position.getZ(i));
      if (uvSource) uvValues.push(uvSource.getX(i), uvSource.getY(i));
    }
    const pushTri = (points: THREE.Vector3[], uvs?: number[][]) => {
      points.forEach((p, index) => {
        values.push(p.x, p.y, p.z);
        if (uvSource) {
          const uv = uvs?.[index] ?? [0, 0];
          uvValues.push(uv[0], uv[1]);
        }
      });
    };
    const faceUvs = uvSource ? [0, 1, 2].map((i) => [uvSource.getX(start + i), uvSource.getY(start + i)]) : undefined;
    if (faceUvs) {
      const midAB = [(faceUvs[0][0] + faceUvs[1][0]) / 2, (faceUvs[0][1] + faceUvs[1][1]) / 2];
      const midBD = [(faceUvs[1][0] + faceUvs[2][0]) / 2, (faceUvs[1][1] + faceUvs[2][1]) / 2];
      const midDA = [(faceUvs[2][0] + faceUvs[0][0]) / 2, (faceUvs[2][1] + faceUvs[0][1]) / 2];
      pushTri([topA, topB, topD], faceUvs);
      pushTri([a, b, topB], [faceUvs[0], faceUvs[1], midBD]); pushTri([a, topB, topA], [faceUvs[0], midBD, faceUvs[0]]);
      pushTri([b, d, topD], [faceUvs[1], faceUvs[2], midDA]); pushTri([b, topD, topB], [faceUvs[1], midDA, faceUvs[1]]);
      pushTri([d, a, topA], [faceUvs[2], faceUvs[0], midAB]); pushTri([d, topA, topD], [faceUvs[2], midAB, faceUvs[2]]);
    } else {
      pushTri([topA, topB, topD]);
      pushTri([a, b, topB]); pushTri([a, topB, topA]);
      pushTri([b, d, topD]); pushTri([b, topD, topB]);
      pushTri([d, a, topA]); pushTri([d, topA, topD]);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(values, 3));
    if (uvSource) geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvValues, 2));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    mesh.geometry.dispose();
    mesh.geometry = geometry;
    setSelectedFaceIndex(null);
    setVertexIndex(0);
    setVertexCoords([values[0] || 0, values[1] || 0, values[2] || 0]);
    setMessage("Selected triangular face extruded by " + extrusionDistance.toFixed(2) + " units. UVs were retained where available; normals and bounds recalculated.");
  };

  const generatePlanarUvs = () => {
    const mesh = getEditableMesh();
    if (!mesh) { setMessage("Select a mesh before generating UV coordinates."); return; }
    captureHistory();
    const geometry = mesh.geometry;
    const position = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!position) { setMessage("Selected geometry has no vertex positions."); return; }
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    if (!bounds) return;
    const size = bounds.getSize(new THREE.Vector3());
    const uv: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      if (uvProjection === "xy") uv.push((x - bounds.min.x) / Math.max(size.x, 1e-6), (y - bounds.min.y) / Math.max(size.y, 1e-6));
      else if (uvProjection === "yz") uv.push((y - bounds.min.y) / Math.max(size.y, 1e-6), (z - bounds.min.z) / Math.max(size.z, 1e-6));
      else uv.push((x - bounds.min.x) / Math.max(size.x, 1e-6), (z - bounds.min.z) / Math.max(size.z, 1e-6));
    }
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.attributes.uv.needsUpdate = true;
    setMessage("Planar " + uvProjection.toUpperCase() + " UV coordinates generated for " + mesh.name + ". This is a basic projection, not a full UV unwrap.");
  };

  const updateSelectedTransform = useCallback((axis: "x" | "y" | "z", property: "position" | "rotation" | "scale", value: number) => {
    const selected = selectedRef.current;
    if (!selected || !Number.isFinite(value)) return;
    captureHistory();
    if (property === "rotation") selected.rotation[axis] = THREE.MathUtils.degToRad(value);
    else selected[property][axis] = value;
    selected.updateMatrixWorld(true);
  }, []);


  const selectByUuid = (uuid: string) => {
    const scene = sceneRef.current; if (!scene) return;
    let found: THREE.Object3D | undefined;
    scene.traverse((item) => { if (item.uuid === uuid) found = item; });
    if (!found) return;
    selectedRef.current = found; transformRef.current?.attach(found);
    setVertexIndex(0);
    const editable = found instanceof THREE.Mesh ? found : (() => { let mesh: THREE.Mesh | null = null; found!.traverse((item) => { if (!mesh && item instanceof THREE.Mesh) mesh = item; }); return mesh; })();
    const attr = editable?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (attr?.count) setVertexCoords([attr.getX(0), attr.getY(0), attr.getZ(0)]);
    setSelectedName(found.name || "3D object"); setMessage("Selected " + (found.name || "object") + " from the scene hierarchy.");
  };
  const addKeyframe = () => {
    const selected = selectedRef.current; if (!selected) { setMessage("Select an object before adding a keyframe."); return; }
    const frame: TransformKeyframe = { uuid:selected.uuid, frame:currentFrame, position:[selected.position.x,selected.position.y,selected.position.z], rotation:[selected.rotation.x,selected.rotation.y,selected.rotation.z], scale:[selected.scale.x,selected.scale.y,selected.scale.z] };
    setKeyframes((old) => [...old.filter((k) => !(k.uuid===frame.uuid && k.frame===frame.frame)),frame].sort((a,b)=>a.frame-b.frame));
    setMessage("Keyframe saved for " + selected.name + " at frame " + currentFrame + ".");
  };
  useEffect(() => {
    if (!playing) return;
    let raf=0, last=0, frame=currentFrame;
    const tick=(time:number) => {
      if (time-last >= 1000/24) {
        last=time; frame=frame>=120?1:frame+1; setCurrentFrame(frame);
        const scene=sceneRef.current;
        if (scene) {
          const grouped=new Map<string,TransformKeyframe[]>();
          keyframes.forEach((k)=>grouped.set(k.uuid,[...(grouped.get(k.uuid)||[]),k]));
          grouped.forEach((keys,uuid)=>{
            let target:THREE.Object3D|undefined;
            scene.traverse((item)=>{if(item.uuid===uuid) target=item;});
            if(!target||!keys.length)return;
            const sorted=[...keys].sort((a,b)=>a.frame-b.frame);
            const before=[...sorted].reverse().find((k)=>k.frame<=frame)||sorted[0];
            const after=sorted.find((k)=>k.frame>=frame)||sorted[sorted.length-1];
            const t=THREE.MathUtils.clamp((frame-before.frame)/Math.max(1,after.frame-before.frame),0,1);
            target.position.set(...before.position.map((v,i)=>THREE.MathUtils.lerp(v,after.position[i],t)) as [number,number,number]);
            target.rotation.set(...before.rotation.map((v,i)=>THREE.MathUtils.lerp(v,after.rotation[i],t)) as [number,number,number]);
            target.scale.set(...before.scale.map((v,i)=>THREE.MathUtils.lerp(v,after.scale[i],t)) as [number,number,number]);
          });
        }
      }
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick); return ()=>cancelAnimationFrame(raf);
  },[playing,keyframes]);
  const changeMode = (next: TransformMode) => {
    setMode(next);
    transformRef.current?.setMode(next);
    setMessage("Transform mode: " + next + ".");
  };

  const deleteSelected = () => {
    const selected = selectedRef.current;
    if (selected) captureHistory();
    if (!selected) { setMessage("Select an object first."); return; }
    transformRef.current?.detach();
    selected.parent?.remove(selected);
    selected.traverse((item) => {
      if (item instanceof THREE.Mesh) {
        item.geometry.dispose();
        const mats = Array.isArray(item.material) ? item.material : [item.material];
        mats.forEach((mat) => mat.dispose());
      }
    });
    selectedRef.current = null;
    setSelectedName("");
    setObjects((count) => Math.max(0, count - 1));
    setSceneRevision((n) => n + 1);
    setMessage("Object deleted.");
  };

  const duplicateSelected = () => {
    const selected = selectedRef.current;
    if (selected) captureHistory();
    if (!selected) { setMessage("Select an object first."); return; }
    const clone = selected.clone(true);
    clone.position.x += 1;
    clone.name = selected.name + " copy";
    sceneRef.current?.add(clone);
    transformRef.current?.attach(clone);
    selectedRef.current = clone;
    setSelectedName(clone.name);
    setObjects((count) => count + 1);
    setSceneRevision((n) => n + 1);
    setMessage("Object duplicated.");
  };

  const focusSelected = () => {
    const selected = selectedRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!selected || !camera || !controls) { setMessage("Select an object to focus the camera."); return; }
    const bounds = new THREE.Box3().setFromObject(selected);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3()).length();
    controls.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(1, 0.8, 1.5).normalize().multiplyScalar(Math.max(size * 2, 3)));
    camera.lookAt(center);
    controls.update();
    setMessage("Camera focused on " + selected.name + ".");
  };

  const captureImage = () => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const scene = sceneRef.current;
    if (!renderer || !camera || !scene) return;
    renderer.render(scene, camera);
    renderer.domElement.toBlob((blob) => {
      if (!blob) { setMessage("Couldn't capture the preview image."); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "xelvyq-3d-preview.png";
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Preview image saved as PNG.");
    }, "image/png");
  };

  const mirrorSelected = (axis: "x" | "y" | "z") => {
    const selected = selectedRef.current;
    const scene = sceneRef.current;
    if (!selected || !scene) { setMessage("Select an object before mirroring."); return; }
    captureHistory();
    const mirrored = selected.clone(true);
    mirrored.name = selected.name + " · mirror " + axis.toUpperCase();
    mirrored.scale[axis] *= -1;
    mirrored.traverse((item) => {
      if (item instanceof THREE.Mesh) {
        item.geometry = item.geometry.clone();
        const mats = Array.isArray(item.material) ? item.material : [item.material];
        mats.forEach((mat) => { mat.side = THREE.DoubleSide; mat.needsUpdate = true; });
      }
    });
    scene.add(mirrored);
    transformRef.current?.attach(mirrored);
    selectedRef.current = mirrored;
    setSelectedName(mirrored.name);
    setObjects((count) => count + 1);
    setSceneRevision((n) => n + 1);
    setMessage("Mirrored copy created across the " + axis.toUpperCase() + " axis. Original preserved.");
  };

  const setShading = (flat: boolean) => {
    const mesh = getEditableMesh();
    if (!mesh) { setMessage("Select a mesh to change its shading."); return; }
    captureHistory();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhongMaterial) {
        mat.flatShading = flat;
        mat.needsUpdate = true;
      }
    });
    mesh.geometry.computeVertexNormals();
    setMessage(flat ? "Flat shading enabled on the selected mesh." : "Smooth vertex normals recalculated.");
  };

  const applySelectedTransforms = () => {
    const selected = selectedRef.current;
    if (!selected) { setMessage("Select an object before applying transforms."); return; }
    captureHistory();
    selected.updateMatrix();
    selected.traverse((item) => {
      if (item instanceof THREE.Mesh) {
        item.geometry = item.geometry.clone();
        item.geometry.applyMatrix4(item.matrix);
        item.geometry.computeVertexNormals();
        item.geometry.computeBoundingBox();
        item.geometry.computeBoundingSphere();
        item.position.set(0, 0, 0);
        item.rotation.set(0, 0, 0);
        item.scale.set(1, 1, 1);
        item.updateMatrix();
      }
    });
    selected.position.set(0, 0, 0);
    selected.rotation.set(0, 0, 0);
    selected.scale.set(1, 1, 1);
    selected.updateMatrixWorld(true);
    setMessage("Transforms applied to selected mesh geometry.");
  };

  const centerSelectedOrigin = () => {
    const mesh = getEditableMesh();
    if (!mesh) { setMessage("Select a mesh before centering its origin."); return; }
    captureHistory();
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.computeBoundingBox();
    const center = mesh.geometry.boundingBox?.getCenter(new THREE.Vector3());
    if (!center) return;
    mesh.geometry.translate(-center.x, -center.y, -center.z);
    mesh.position.add(center.applyMatrix4(mesh.parent?.matrixWorld ?? new THREE.Matrix4()));
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    setMessage("Mesh origin centered using its local bounding-box center.");
  };

  const resetScene = () => {
    const scene = sceneRef.current;
    if (scene && scene.children.some((child) => child instanceof THREE.Mesh && child.geometry.type !== "PlaneGeometry")) captureHistory();
    if (!scene) return;
    transformRef.current?.detach();
    const removable = scene.children.filter((child) => !(child instanceof THREE.GridHelper) && !(child instanceof THREE.Light) && child !== transformRef.current?.getHelper() && !(child instanceof THREE.Mesh && child.geometry.type === "PlaneGeometry"));
    removable.forEach((child) => {
      scene.remove(child);
      child.traverse((item) => {
        if (item instanceof THREE.Mesh) {
          item.geometry.dispose();
          const mats = Array.isArray(item.material) ? item.material : [item.material];
          mats.forEach((mat) => mat.dispose());
        }
      });
    });
    selectedRef.current = null;
    setSelectedName("");
    setObjects(0);
    setKeyframes([]); setCurrentFrame(1); setPlaying(false); setSceneRevision((n) => n + 1);
    setMessage("Scene cleared. Add a new object to begin.");
  };

  return (
    <section data-scene-revision={sceneRevision} data-history-version={historyVersion} style={{ border: "1px solid #342b48", borderRadius: 18, overflow: "hidden", background: "#111019", boxShadow: "0 24px 80px rgba(0,0,0,.24)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "14px 16px", borderBottom: "1px solid #2b2539" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 13, fontWeight: 700 }}><Shapes size={17} color="#c3a8ff" /> Interactive 3D workspace <span style={{ color: "#8f879e", fontSize: 11, fontWeight: 400 }}>{objects} object(s)</span></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={saveProject} style={toolStyle}><Download size={14} /> Save project</button>
          <button onClick={() => projectFileRef.current?.click()} style={toolStyle}><FileUp size={14} /> Open project</button>
          <input ref={projectFileRef} type="file" accept=".json,application/json" hidden onChange={(event) => { loadProject(event.target.files?.[0]); event.currentTarget.value = ""; }} />
          <button onClick={() => fileRef.current?.click()} style={toolStyle}><FileUp size={14} /> Import GLB</button>
          <input ref={fileRef} type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" hidden onChange={(event) => { importModel(event.target.files?.[0]); event.currentTarget.value = ""; }} />
          <button onClick={exportScene} disabled={busy} style={{ ...toolStyle, background: "#a88aff", color: "#171020", borderColor: "#a88aff", opacity: busy ? .6 : 1 }}><Download size={14} /> {busy ? "Exporting…" : "Export GLB"}</button>
          <button onClick={captureImage} style={toolStyle}><Camera size={14} /> Save PNG</button>
          <button onClick={resetScene} style={toolStyle}><RotateCcw size={14} /> Clear</button>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "12px 16px", borderTop: "1px solid #2b2539", background: "#15121e" }}>
        <span style={{ color: "#aaa2b9", fontSize: 11, marginRight: 4 }}>HISTORY</span>
        <button onClick={undo} disabled={historyRef.current.undo.length === 0} style={{ ...toolStyle, opacity: historyRef.current.undo.length ? 1 : .4 }} aria-label="Undo last edit">↶ Undo</button>
        <button onClick={redo} disabled={historyRef.current.redo.length === 0} style={{ ...toolStyle, opacity: historyRef.current.redo.length ? 1 : .4 }} aria-label="Redo last edit">↷ Redo</button>
        <span style={{ color: "#827b90", fontSize: 10 }}>{historyRef.current.undo.length} undo step(s) · {historyRef.current.redo.length} redo step(s)</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "12px 16px", borderTop: "1px solid #2b2539", background: "#15121e" }}>
        <span style={{ color: "#aaa2b9", fontSize: 11, marginRight: 4 }}>CAMERA</span>
        {(["perspective", "front", "back", "left", "right", "top"] as const).map((view) => <button key={view} onClick={() => setCameraView(view)} style={toolStyle}>{view[0].toUpperCase() + view.slice(1)}</button>)}
        <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Lens <input aria-label="Camera field of view" type="range" min="20" max="90" step="1" value={cameraFov} onChange={(event) => updateCameraFov(Number(event.target.value))} /><span>{cameraFov}°</span></label>
        <button onClick={() => { updateCameraFov(45); setCameraView("perspective"); }} style={toolStyle}>Reset camera</button>
      </div>
      <div ref={hostRef} aria-label="Interactive 3D viewport. Drag to orbit, scroll to zoom, click an object to select it." style={{ height: "min(58vh,560px)", minHeight: 310, width: "100%", touchAction: "pan-y" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "12px 16px", borderTop: "1px solid #2b2539" }}>
        <span style={{ color: "#aaa2b9", fontSize: 11, marginRight: 4 }}>ADD OBJECT</span>
        <button onClick={() => addPrimitive("box")} style={toolStyle}><Box size={14} /> Cube</button>
        <button onClick={() => addPrimitive("sphere")} style={toolStyle}><Circle size={14} /> Sphere</button>
        <button onClick={() => addPrimitive("cylinder")} style={toolStyle}>Cylinder</button>
        <button onClick={() => addPrimitive("torus")} style={toolStyle}>Torus</button>
        <button onClick={() => addPrimitive("cone")} style={toolStyle}>Cone</button>
        <button onClick={() => addPrimitive("plane")} style={toolStyle}>Plane</button>
        <label style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 11 }}>New material <input aria-label="New object material color" type="color" value={color} onChange={(event) => setColor(event.target.value)} style={{ width: 30, height: 26, border: 0, padding: 0, background: "transparent" }} /></label>
      </div>
      <div style={{ padding: "15px 16px", borderTop: "1px solid #2b2539", background: "linear-gradient(100deg,#191426,#111019)" }}>
        <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1.2, fontWeight: 700, marginBottom: 8 }}>IDEA → 3D STARTER SCENE <span style={{ color: "#827995", fontWeight: 400, letterSpacing: 0 }}>· local procedural builder</span></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input aria-label="Describe a 3D scene" value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") buildFromPrompt(); }} maxLength={240} placeholder="Try: premium futuristic silver product with purple halo lighting…" style={{ flex: "1 1 260px", minWidth: 0, background: "#0c0b12", border: "1px solid #45395c", borderRadius: 9, padding: "11px 12px", color: "#f4efff", outlineColor: "#a88aff" }} />
          <button onClick={buildFromPrompt} style={{ ...toolStyle, background: "#a88aff", color: "#171020", borderColor: "#a88aff", fontWeight: 700, padding: "10px 15px" }}><Sparkles size={14} /> Build scene</button>
        </div>
        <p style={{ color: "#827b90", fontSize: 10, lineHeight: 1.5, margin: "8px 0 0" }}>Creates editable starter geometry from keywords such as product, robot, car, sphere, ring and futuristic. This runs locally; it is not an AI model or cloud generation service.</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "12px 16px", borderTop: "1px solid #2b2539", background: "#15121e" }}>
        <span style={{ color: "#aaa2b9", fontSize: 11, marginRight: 4 }}>TRANSFORM</span>
        <button aria-pressed={mode === "translate"} onClick={() => changeMode("translate")} style={modeStyle(mode === "translate")}><Move size={14} /> Move</button>
        <button aria-pressed={mode === "rotate"} onClick={() => changeMode("rotate")} style={modeStyle(mode === "rotate")}><Rotate3D size={14} /> Rotate</button>
        <button aria-pressed={mode === "scale"} onClick={() => changeMode("scale")} style={modeStyle(mode === "scale")}><Scaling size={14} /> Scale</button>
        <button onClick={duplicateSelected} style={toolStyle}><Copy size={14} /> Duplicate</button>
        <button onClick={deleteSelected} style={toolStyle}><Trash2 size={14} /> Delete</button>
        <button onClick={focusSelected} style={toolStyle}><Focus size={14} /> Focus</button>
        <span style={{ marginLeft: "auto", color: selectedName ? "#d9caff" : "#827b90", fontSize: 11 }}>{selectedName ? "Selected: " + selectedName : "No object selected"}</span>
      </div>

      <div style={{ padding: "14px 16px", borderTop: "1px solid #2b2539", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14, background: "#100e17" }}>
        <div>
          <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 9 }}>OBJECT TRANSFORM · XYZ</div>
          {(["position", "rotation", "scale"] as const).map((property) => (
            <div key={property} style={{ display: "grid", gridTemplateColumns: "58px repeat(3,1fr)", gap: 6, alignItems: "center", marginBottom: 7 }}>
              <span style={{ color: "#aaa2b9", fontSize: 10, textTransform: "capitalize" }}>{property}</span>
              {(["x", "y", "z"] as const).map((axis) => (
                <label key={axis} style={{ display: "flex", alignItems: "center", gap: 4, color: "#827b90", fontSize: 10 }}>
                  {axis.toUpperCase()}
                  <input aria-label={property + " " + axis} type="number" step={property === "rotation" ? 5 : 0.1} defaultValue={property === "scale" ? 1 : 0} onChange={(event) => updateSelectedTransform(axis, property, Number(event.target.value))} style={{ width: "100%", minWidth: 0, background: "#1a1724", color: "#eee7ff", border: "1px solid #45395c", borderRadius: 6, padding: "6px 4px" }} />
                </label>
              ))}
            </div>
          ))}
          <p style={{ color: "#716980", fontSize: 10, margin: "5px 0 0" }}>Enter values to set the selected object's coordinates. Rotation uses degrees.</p>
        </div>
        <div>
          <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 9 }}>MATERIAL EDITOR</div>
          <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#aaa2b9", fontSize: 11, marginBottom: 10 }}>Base color <input aria-label="Selected material color" type="color" value={color} onChange={(event) => updateSelectedMaterial({ color: event.target.value })} style={{ width: 34, height: 25, border: 0, background: "transparent" }} /></label>
          <label style={{ display: "grid", gridTemplateColumns: "75px 1fr 32px", gap: 8, alignItems: "center", color: "#aaa2b9", fontSize: 11, marginBottom: 10 }}>Roughness <input aria-label="Material roughness" type="range" min="0" max="1" step="0.01" value={roughness} onChange={(event) => updateSelectedMaterial({ roughness: Number(event.target.value) })} /><span>{roughness.toFixed(2)}</span></label>
          <label style={{ display: "grid", gridTemplateColumns: "75px 1fr 32px", gap: 8, alignItems: "center", color: "#aaa2b9", fontSize: 11 }}>Metalness <input aria-label="Material metalness" type="range" min="0" max="1" step="0.01" value={metalness} onChange={(event) => updateSelectedMaterial({ metalness: Number(event.target.value) })} /><span>{metalness.toFixed(2)}</span></label>
          <p style={{ color: "#716980", fontSize: 10, margin: "9px 0 0" }}>Material changes apply to the selected mesh or imported model.</p>
        </div>
      </div>


      <div style={{ padding: "15px 16px", borderTop: "1px solid #2b2539", background: "linear-gradient(110deg,#171321,#100e17)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}><Workflow size={15} /> MATERIAL NODE GRAPH <span style={{ color: "#827995", fontWeight: 400, letterSpacing: 0 }}>· PBR inputs → surface output</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 8, alignItems: "center" }}>
          {([
            ["color", "Base Color", color],
            ["roughness", "Roughness", roughness.toFixed(2)],
            ["metalness", "Metalness", metalness.toFixed(2)],
          ] as const).map(([node, label, value]) => <button key={node} onClick={() => toggleMaterialNode(node)} aria-pressed={materialNodes.includes(node)} style={{ ...toolStyle, justifyContent: "space-between", borderColor: materialNodes.includes(node) ? "#a88aff" : "#45395c", background: materialNodes.includes(node) ? "#302440" : "#1a1724" }}><span>{label} node</span><span style={{ color: "#c8b4ff" }}>{materialNodes.includes(node) ? "●" : "○"} {value}</span></button>)}
          <div style={{ border: "1px solid #8d72c7", borderRadius: 9, padding: "9px 11px", color: "#e5d9ff", background: "#241b32", fontSize: 11, textAlign: "center" }}>PBR Surface Output<br /><span style={{ color: "#9d91b2", fontSize: 9 }}>MeshStandardMaterial</span></div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <button onClick={applyMaterialNodeGraph} style={{ ...toolStyle, background: "#a88aff", color: "#171020", borderColor: "#a88aff", fontWeight: 700 }}>Apply node graph</button>
          <span style={{ color: "#827b90", fontSize: 10 }}>{materialNodes.length} input node(s) connected · values come from the Material Editor controls above.</span>
        </div>
        <p style={{ color: "#827b90", fontSize: 10, lineHeight: 1.5, margin: "8px 0 0" }}>Starter PBR node graph with working color, roughness and metalness inputs. Not yet a free-form shader editor or Blender's full node system.</p>
      </div>

      <div style={{ padding: "15px 16px", borderTop: "1px solid #2b2539", background: "#14111d" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 10 }}><Paintbrush size={15} /> TEXTURE PAINT STUDIO <span style={{ color: "#827995", fontWeight: 400, letterSpacing: 0 }}>· paint directly on UV-mapped meshes</span></div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Brush color <input aria-label="Texture paint brush color" type="color" value={texturePaintColor} onChange={(event) => setTexturePaintColor(event.target.value)} style={{ width: 32, height: 25, border: 0, background: "transparent" }} /></label>
          <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Size <input aria-label="Texture brush size" type="range" min="4" max="160" step="2" value={textureBrushSize} onChange={(event) => setTextureBrushSize(Number(event.target.value))} /><span>{textureBrushSize}px</span></label>
          <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Opacity <input aria-label="Texture brush opacity" type="range" min="0.05" max="1" step="0.05" value={textureBrushOpacity} onChange={(event) => setTextureBrushOpacity(Number(event.target.value))} /><span>{Math.round(textureBrushOpacity * 100)}%</span></label>
          <button onClick={() => setTexturePaintEnabled((enabled) => !enabled)} aria-pressed={texturePaintEnabled} style={{ ...toolStyle, background: texturePaintEnabled ? "#6f3fa8" : "#a88aff", color: "#fff", borderColor: "#a88aff", fontWeight: 700 }}>{texturePaintEnabled ? "Stop texture paint" : "Start texture paint"}</button>
        </div>
        <p style={{ color: "#827b90", fontSize: 10, lineHeight: 1.5, margin: "8px 0 0" }}>Select a mesh with UV coordinates, start texture paint, then drag on its visible surface. A 1024 × 1024 canvas texture is created and applied to supported PBR materials. Imported models without UVs cannot be painted until UVs are generated.</p>
      </div>

      <div style={{ padding: "14px 16px", borderTop: "1px solid #2b2539", background: "#171321" }}>
        <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 9 }}>ADVANCED MODELLING · NON-DESTRUCTIVE WORKFLOW</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span style={{ color: "#aaa2b9", fontSize: 10 }}>Mirror copy</span>
          <button onClick={() => mirrorSelected("x")} style={toolStyle}>Mirror X</button>
          <button onClick={() => mirrorSelected("y")} style={toolStyle}>Mirror Y</button>
          <button onClick={() => mirrorSelected("z")} style={toolStyle}>Mirror Z</button>
          <span style={{ width: 1, height: 24, background: "#45395c", margin: "0 4px" }} />
          <button onClick={() => setShading(false)} style={toolStyle}>Smooth shading</button>
          <button onClick={() => setShading(true)} style={toolStyle}>Flat shading</button>
          <button onClick={applySelectedTransforms} style={toolStyle}>Apply transforms</button>
          <button onClick={centerSelectedOrigin} style={toolStyle}>Center origin</button>
        </div>
        <p style={{ color: "#827b90", fontSize: 10, lineHeight: 1.5, margin: "8px 0 0" }}>Mirror creates a separate mirrored copy while preserving the original. Shading, transform application and origin-centering operate on the selected mesh. These are browser-editor tools, not full Blender modifier stacks.</p>
      </div>

      <div style={{ padding: "14px 16px", borderTop: "1px solid #2b2539", background: "#100e17" }}>
        <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 9 }}>MESH EDIT · VERTEX MODE</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 9, alignItems: "end" }}>
          <label style={{ color: "#aaa2b9", fontSize: 10, display: "grid", gap: 5 }}>Vertex index
            <input aria-label="Vertex index" type="number" min="0" step="1" value={vertexIndex} onChange={(event) => loadVertex(Number(event.target.value))} style={{ width: 100, background: "#1a1724", color: "#eee7ff", border: "1px solid #45395c", borderRadius: 6, padding: 8 }} />
          </label>
          {(["X", "Y", "Z"] as const).map((axis, i) => <label key={axis} style={{ color: "#aaa2b9", fontSize: 10, display: "grid", gap: 5 }}>{axis}
            <input aria-label={"Vertex " + axis} type="number" step="0.05" value={vertexCoords[i]} onChange={(event) => updateVertex(i as 0 | 1 | 2, Number(event.target.value))} style={{ width: 100, background: "#1a1724", color: "#eee7ff", border: "1px solid #45395c", borderRadius: 6, padding: 8 }} />
          </label>)}
          <button onClick={() => loadVertex(vertexIndex)} style={toolStyle}>Read vertex</button>
        </div>
        <p style={{ color: "#716980", fontSize: 10, margin: "9px 0 0" }}>Directly edits the selected mesh's position buffer by vertex index. Works on editable mesh geometry; imported grouped models use their first mesh. Edge-loop and face extrusion tools are not included yet.</p>
      </div>

      <div style={{ padding: "14px 16px", borderTop: "1px solid #2b2539", background: "#14111d" }}>
        <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 9 }}>SCULPT BRUSH · LOCAL MESH DEFORMATION</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 9, alignItems: "center" }}>
          <select aria-label="Sculpt brush mode" value={sculptMode} onChange={(event) => setSculptMode(event.target.value as "inflate" | "deflate" | "smooth")} style={{ background: "#1a1724", color: "#eee7ff", border: "1px solid #45395c", borderRadius: 7, padding: 8 }}>
            <option value="inflate">Inflate</option><option value="deflate">Deflate</option><option value="smooth">Smooth</option>
          </select>
          <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Radius <input aria-label="Sculpt brush radius" type="range" min="0.1" max="2.5" step="0.05" value={sculptRadius} onChange={(event) => setSculptRadius(Number(event.target.value))} /><span>{sculptRadius.toFixed(2)}</span></label>
          <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Strength <input aria-label="Sculpt brush strength" type="range" min="0.05" max="1" step="0.05" value={sculptStrength} onChange={(event) => setSculptStrength(Number(event.target.value))} /><span>{sculptStrength.toFixed(2)}</span></label>
          <button onClick={() => setSculptingEnabled((enabled) => !enabled)} aria-pressed={sculptingEnabled} style={{ ...toolStyle, background: sculptingEnabled ? "#6f3fa8" : "#a88aff", color: "#fff", borderColor: "#a88aff", fontWeight: 700 }}>{sculptingEnabled ? "Stop drag sculpt" : "Start drag sculpt"}</button>
          <button onClick={applySculptBrush} style={toolStyle}>Single-point sculpt</button>
        </div>
        <p style={{ color: "#716980", fontSize: 10, margin: "9px 0 0" }}>Enable drag sculpt, then paint directly over the selected object in the viewport. Dragging temporarily pauses orbit controls. Inflate, Deflate and Smooth deform the selected mesh locally; Single-point sculpt remains available.</p>
      </div>

      <div style={{ padding: "14px 16px", borderTop: "1px solid #2b2539", background: "#14111d" }}>
        <div style={{ color: "#c8b4ff", fontSize: 11, letterSpacing: 1, fontWeight: 700, marginBottom: 9 }}>FACE EDIT · EXTRUSION & UV PROJECTION</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 9, alignItems: "center" }}>
          <span style={{ color: "#aaa2b9", fontSize: 10 }}>{selectedFaceIndex === null ? "Click a mesh face in the viewport to select it." : "Selected triangle · face " + selectedFaceIndex}</span>
          <label style={{ display: "flex", alignItems: "center", gap: 7, color: "#aaa2b9", fontSize: 10 }}>Extrusion <input aria-label="Face extrusion distance" type="range" min="0.05" max="2" step="0.05" value={extrusionDistance} onChange={(event) => setExtrusionDistance(Number(event.target.value))} /><span>{extrusionDistance.toFixed(2)}</span></label>
          <button onClick={extrudeSelectedFace} style={{ ...toolStyle, background: "#a88aff", color: "#171020", borderColor: "#a88aff", fontWeight: 700 }}>Extrude selected face</button>
          <select aria-label="UV projection plane" value={uvProjection} onChange={(event) => setUvProjection(event.target.value as "xy" | "xz" | "yz")} style={{ background: "#1a1724", color: "#eee7ff", border: "1px solid #45395c", borderRadius: 7, padding: 8 }}>
            <option value="xy">XY projection</option><option value="xz">XZ projection</option><option value="yz">YZ projection</option>
          </select>
          <button onClick={generatePlanarUvs} style={toolStyle}>Generate planar UVs</button>
        </div>
        <p style={{ color: "#716980", fontSize: 10, margin: "9px 0 0" }}>Face selection targets the triangle under your cursor. Set extrusion depth before applying; existing UVs are retained where available. Planar UV projection writes UV coordinates to the selected mesh. Full UV island packing and unwrap tools are not included.</p>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"minmax(170px,.8fr) minmax(260px,1.4fr)",gap:12,padding:"14px 16px",borderTop:"1px solid #2b2539",background:"#100e17"}}>
        <div><div style={{color:"#c8b4ff",fontSize:11,letterSpacing:1,fontWeight:700,marginBottom:9}}>SCENE HIERARCHY</div>
          <div style={{maxHeight:170,overflow:"auto",display:"grid",gap:5}}>
            {(sceneRef.current?.children.filter((item)=>item instanceof THREE.Mesh&&item.geometry.type!=="PlaneGeometry")||[]).map((item)=><button key={item.uuid} onClick={()=>selectByUuid(item.uuid)} style={{...toolStyle,justifyContent:"flex-start",borderColor:selectedRef.current?.uuid===item.uuid?"#a88aff":"#45395c"}}>{item.name||"Untitled mesh"}</button>)}
            {objects===0&&<span style={{color:"#716980",fontSize:10}}>Your scene objects will appear here.</span>}
          </div>
        </div>
        <div><div style={{display:"flex",justifyContent:"space-between",marginBottom:9}}><div style={{color:"#c8b4ff",fontSize:11,letterSpacing:1,fontWeight:700}}>ANIMATION TIMELINE · 24 FPS</div><span style={{color:"#aaa2b9",fontSize:10}}>Frame {currentFrame} / 120</span></div>
          <input aria-label="Animation timeline frame" type="range" min="1" max="120" value={currentFrame} onChange={(e)=>{setPlaying(false);setCurrentFrame(Number(e.target.value));}} style={{width:"100%",accentColor:"#a88aff"}}/>
          <div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:8}}><button onClick={addKeyframe} style={{...toolStyle,borderColor:"#a88aff"}}>◆ Add keyframe</button><button onClick={()=>setPlaying(v=>!v)} style={{...toolStyle,background:playing?"#493044":"#35284b"}}>{playing?"Pause":"Play preview"}</button><button onClick={()=>{setPlaying(false);setCurrentFrame(1);}} style={toolStyle}>Rewind</button><span style={{color:"#827b90",fontSize:10,alignSelf:"center"}}>{keyframes.length} keyframe(s)</span></div>
          <p style={{color:"#716980",fontSize:10,margin:"8px 0 0"}}>Preview interpolates transforms locally; it does not render a video file.</p>
        </div>
      </div>
      <div role="status" aria-live="polite" style={{ padding: "10px 16px", background: "#0d0c13", color: "#a8a0b7", fontSize: 11, lineHeight: 1.5 }}><Sparkles size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} />{message} Orbit · zoom · pan · click to select.</div>
    </section>
  );
}

function modeStyle(active: boolean): React.CSSProperties {
  return { ...toolStyle, background: active ? "#35284b" : "#1a1724", borderColor: active ? "#a88aff" : "#45395c", color: active ? "#e4d8ff" : "#ddd4ef" };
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
