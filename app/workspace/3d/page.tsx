"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Box, Cuboid, Download, FileUp, Film, Layers3, MonitorPlay, Plus, Sparkles, WandSparkles } from "lucide-react";
import ThreeDEditor from "../../../components/three-d-editor";

type Asset = { name: string; size: string };

const workflows = [
  { icon: Cuboid, title: "Model a 3D object", detail: "Products, props, characters and environments." },
  { icon: Layers3, title: "Build a scene", detail: "Arrange objects, materials, lights and cameras." },
  { icon: Film, title: "Animate & render", detail: "Plan motion, camera moves and cinematic output." },
];

export default function ThreeDStudioPage() {
  const picker = useRef<HTMLInputElement>(null);
  const [projectName, setProjectName] = useState("My first 3D project");
  const [brief, setBrief] = useState("");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [created, setCreated] = useState(false);

  function addFiles(files: FileList | null) {
    if (!files) return;
    setAssets((current) => [
      ...current,
      ...Array.from(files).map((file) => ({
        name: file.name,
        size: file.size < 1024 * 1024 ? Math.max(1, Math.round(file.size / 1024)) + " KB" : (file.size / (1024 * 1024)).toFixed(1) + " MB",
      })),
    ]);
  }

  return (
    <main style={{ minHeight: "100vh", background: "#09090f", color: "#f4f0ff", padding: "26px clamp(16px,4vw,54px) 60px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <a href="/workspace" style={{ display: "inline-flex", gap: 8, alignItems: "center", color: "#aaa0c7", textDecoration: "none", fontSize: 13, marginBottom: 30 }}><ArrowLeft size={16} /> Back to workspace</a>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          <div>
            <div style={{ color: "#bba3ff", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>XELVYQ Creative Studio</div>
            <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "12px 0 10px", letterSpacing: -2 }}>3D Studio<span style={{ color: "#ad8cff" }}>.</span></h1>
            <p style={{ color: "#a6a1b5", maxWidth: 620, lineHeight: 1.7, margin: 0 }}>A home for 3D modeling, product visualization, animation and Blender-based production.</p>
          </div>
          <a href="https://www.blender.org/download/" target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 9, background: "#a88aff", color: "#151020", borderRadius: 10, padding: "12px 16px", textDecoration: "none", fontWeight: 700, fontSize: 13 }}><Download size={16} /> Get Blender</a>
        </div>

        <section style={{ marginTop: 30 }}>
          <ThreeDEditor />
        </section>

        <section style={{ marginTop: 34, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14 }}>
          {workflows.map(({ icon: Icon, title, detail }) => <article key={title} style={{ border: "1px solid #292437", background: "linear-gradient(145deg,#171321,#101018)", borderRadius: 16, padding: 20 }}>
            <Icon size={22} color="#c4aaff" />
            <h2 style={{ fontSize: 16, margin: "17px 0 7px" }}>{title}</h2>
            <p style={{ color: "#9993a9", fontSize: 12, lineHeight: 1.6, margin: 0 }}>{detail}</p>
          </article>)}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "minmax(0,1.25fr) minmax(270px,.75fr)", gap: 18, marginTop: 22 }}>
          <div style={{ border: "1px solid #302941", borderRadius: 18, background: "#111019", padding: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#c5b1ff", fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase" }}><Sparkles size={16} /> Start a project</div>
            <label style={{ display: "block", color: "#bdb6cc", fontSize: 12, marginTop: 22 }}>Project name</label>
            <input value={projectName} onChange={(event) => setProjectName(event.target.value)} style={{ width: "100%", marginTop: 8, boxSizing: "border-box", background: "#0b0a11", border: "1px solid #393148", borderRadius: 9, padding: 12, color: "white", outlineColor: "#a88aff" }} />
            <label style={{ display: "block", color: "#bdb6cc", fontSize: 12, marginTop: 17 }}>What do you want to create?</label>
            <textarea value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="Example: A premium metallic product render with a dark studio background and purple rim lighting…" rows={4} style={{ width: "100%", marginTop: 8, boxSizing: "border-box", resize: "vertical", background: "#0b0a11", border: "1px solid #393148", borderRadius: 9, padding: 12, color: "white", outlineColor: "#a88aff", lineHeight: 1.6 }} />
            <button onClick={() => setCreated(true)} disabled={!projectName.trim()} style={{ marginTop: 15, display: "inline-flex", alignItems: "center", gap: 8, border: 0, borderRadius: 9, background: "#a88aff", color: "#171020", padding: "11px 15px", fontWeight: 700, cursor: "pointer" }}><Plus size={16} /> Create project brief</button>
            {created && <p role="status" style={{ color: "#b9e8d5", fontSize: 12, lineHeight: 1.6 }}>Project brief created in this session: {projectName}. Save or export your brief before leaving this page.</p>}
          </div>

          <div style={{ border: "1px solid #302941", borderRadius: 18, background: "#111019", padding: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#c5b1ff", fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase" }}><FileUp size={16} /> Bring your 3D files</div>
            <p style={{ color: "#9993a9", fontSize: 12, lineHeight: 1.6 }}>Add existing Blender projects or exchange formats to keep your assets together.</p>
            <input ref={picker} type="file" multiple accept=".blend,.obj,.fbx,.glb,.gltf,.stl,.usd,.usdz" onChange={(event) => addFiles(event.target.files)} style={{ display: "none" }} />
            <button onClick={() => picker.current?.click()} style={{ width: "100%", minHeight: 90, border: "1px dashed #66548c", borderRadius: 12, background: "#171321", color: "#d8caff", display: "grid", placeItems: "center", gap: 6, cursor: "pointer" }}><FileUp size={22} /> <span style={{ fontSize: 12 }}>Choose .blend, .obj, .fbx, .glb…</span></button>
            {assets.length > 0 && <ul style={{ paddingLeft: 18, color: "#c5bfd2", fontSize: 12, lineHeight: 1.9 }}>{assets.map((asset, index) => <li key={asset.name + index}>{asset.name} · {asset.size}</li>)}</ul>}
            <div style={{ color: "#898397", fontSize: 11, marginTop: 14 }}>Files are selected locally in this browser session; they are not uploaded or stored on XELVYQ servers.</div>
          </div>
        </section>

        <section style={{ marginTop: 20, border: "1px solid #3a2e50", borderRadius: 16, padding: 20, background: "linear-gradient(110deg,rgba(115,79,174,.14),rgba(20,17,29,.7))" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}><WandSparkles size={18} color="#c4aaff" /><strong style={{ fontSize: 14 }}>Blender integration roadmap</strong></div>
          <p style={{ color: "#aaa3b9", fontSize: 12, lineHeight: 1.7, marginBottom: 0 }}>This is the first 3D Studio workspace foundation. Full in-browser 3D editing, AI text-to-3D generation, cloud Blender rendering and export pipelines still need to be connected and tested before they can be offered as working tools. Blender remains the production engine; XELVYQ will provide the guided creative workspace.</p>
        </section>
      </div>
      <style jsx>{`@media(max-width:760px){section[style*="1.25fr"]{grid-template-columns:1fr!important}}`}</style>
    </main>
  );
}
