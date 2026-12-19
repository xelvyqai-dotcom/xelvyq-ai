"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { Box, Camera, CameraOff, Cuboid, Rotate3D, Sparkles, Move, Maximize2, RefreshCw, Wrench, Eye } from "lucide-react";
import ThreeDEditor from "./three-d-editor";

type ModelKind = "cube" | "bottle" | "car" | "sneaker";

export default function ThreeDStudio() {
  const [kind, setKind] = useState<ModelKind>("car");
  const [workspace, setWorkspace] = useState<"modeler" | "preview">("modeler");
  const [color, setColor] = useState("#9b83e8");
  const [rotation, setRotation] = useState(28);
  const [scale, setScale] = useState(1);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [position, setPosition] = useState({ x: 50, y: 57 });
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dragRef = useRef<{x:number;y:number;px:number;py:number}|null>(null);

  useEffect(() => () => { streamRef.current?.getTracks().forEach(track => track.stop()); }, []);

  async function toggleCamera() {
    if (cameraOn) {
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setCameraOn(false);
      return;
    }
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access requires HTTPS and a supported browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      setCameraError("Camera permission was blocked or no camera is available. Allow camera access and try again.");
    }
  }

  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x:event.clientX, y:event.clientY, px:position.x, py:position.y };
  }
  function pointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    const rect = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!rect) return;
    setPosition({
      x: Math.max(8, Math.min(92, dragRef.current.px + (event.clientX-dragRef.current.x)/rect.width*100)),
      y: Math.max(12, Math.min(90, dragRef.current.py + (event.clientY-dragRef.current.y)/rect.height*100))
    });
  }

  const labels: Record<ModelKind,string> = { car:"Concept car", bottle:"Product bottle", sneaker:"Sneaker", cube:"3D cube" };
  return (
    <div className="x3d-wrap">
      <div className="x3d-intro"><div className="x3d-kicker"><Sparkles size={13}/> XELVYQ CREATIVE LAB</div><h2>Bring ideas into <em>3D.</em></h2><p>Explore interactive product concepts, rotate and scale the model, or preview it over your phone camera.</p></div>
      <div className="x3d-workspace-tabs" role="tablist" aria-label="3D workspace">
        <button type="button" role="tab" aria-selected={workspace === "modeler"} className={workspace === "modeler" ? "active" : ""} onClick={() => setWorkspace("modeler")}><Wrench size={15}/> 3D Model Editor</button>
        <button type="button" role="tab" aria-selected={workspace === "preview"} className={workspace === "preview" ? "active" : ""} onClick={() => setWorkspace("preview")}><Eye size={15}/> Concept & Camera Preview</button>
      </div>
      {workspace === "modeler" ? <ThreeDEditor /> : <>
      <div className="x3d-layout">
        <section className="x3d-controls">
          <div className="x3d-panel-heading"><span><Cuboid size={17}/></span><div><b>3D object studio</b><small>Interactive concept viewer</small></div></div>
          <label>CHOOSE AN OBJECT</label>
          <div className="x3d-kind-grid">
            {(["car","bottle","sneaker","cube"] as ModelKind[]).map(item=><button key={item} className={kind===item?"active":""} onClick={()=>setKind(item)}>{labels[item]}</button>)}
          </div>
          <label>OBJECT COLOUR</label>
          <div className="x3d-colors">{["#9b83e8","#e5e7eb","#e5a34b","#db6684","#65bda7","#20232c"].map(c=><button key={c} aria-label={"Choose colour "+c} style={{background:c}} className={color===c?"chosen":""} onClick={()=>setColor(c)}/>)}</div>
          <label>ROTATION <span>{rotation}°</span></label>
          <input type="range" min="0" max="360" value={rotation} onChange={e=>setRotation(Number(e.target.value))}/>
          <label>OBJECT SIZE <span>{scale.toFixed(1)}×</span></label>
          <input type="range" min="0.6" max="1.5" step="0.1" value={scale} onChange={e=>setScale(Number(e.target.value))}/>
          <button className="x3d-camera-button" onClick={()=>void toggleCamera()}>{cameraOn?<CameraOff size={16}/>:<Camera size={16}/>} {cameraOn?"Exit camera preview":"Preview in your camera"} <span>↗</span></button>
          {cameraError && <p className="x3d-error" role="alert">{cameraError}</p>}
          <p className="x3d-hint"><Move size={13}/> In camera preview, drag the object to reposition it and use the size control to scale it.</p>
        </section>
        <section className="x3d-viewer">
          <div className="x3d-viewer-top"><span><Box size={14}/> LIVE 3D PREVIEW</span><button onClick={()=>{setRotation(28);setScale(1);setPosition({x:50,y:57});}}><RefreshCw size={13}/> Reset</button></div>
          <div className={"x3d-stage "+(cameraOn?"camera-mode":"")}>
            {cameraOn ? <video ref={videoRef} autoPlay playsInline muted className="x3d-camera-feed"/> : <><div className="x3d-grid-floor"/><div className="x3d-glow"/></>}
            <div className={"x3d-object "+kind} style={{"--object-color":color,"--object-rotation":rotation+"deg","--object-scale":scale,"left":cameraOn?position.x+"%":"50%","top":cameraOn?position.y+"%":"52%" } as CSSProperties} onPointerDown={cameraOn?pointerDown:undefined} onPointerMove={cameraOn?pointerMove:undefined} onPointerUp={()=>{dragRef.current=null;}}>
              {kind==="car" ? <div className="x3d-car"><div className="x3d-car-roof"/><div className="x3d-car-body"/><div className="x3d-car-window"/><i/><b/></div> : kind==="bottle" ? <div className="x3d-bottle"><i/><b/><span/></div> : kind==="sneaker" ? <div className="x3d-shoe"><i/><b/><span/></div> : <div className="x3d-cube"><i/><b/><span/></div>}
            </div>
            {!cameraOn && <div className="x3d-stage-caption"><Rotate3D size={14}/> DRAG CONTROLS · ADJUST ROTATION BELOW</div>}
            {cameraOn && <div className="x3d-ar-label"><Camera size={13}/> CAMERA PREVIEW · DRAG TO MOVE</div>}
          </div>
          <div className="x3d-viewer-foot"><div><b>{labels[kind]}</b><small>Concept visualization · {cameraOn?"Camera overlay":"Studio environment"}</small></div><span><Maximize2 size={13}/> {scale.toFixed(1)}×</span></div>
        </section>
      </div>
      <div className="x3d-disclaimer">Concept preview mode: this is a visual mock-up and camera overlay. Use the 3D Model Editor for editable geometry, transforms, materials, keyframes and GLB export.</div>
      </>}
    </div>
  );
}
