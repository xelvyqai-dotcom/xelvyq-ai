"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Box, Cuboid, Download, FileUp, Film, Layers3, Sparkles, WandSparkles, Share2, CheckCircle2 } from "lucide-react";
import ThreeDEditor from "../../../components/three-d-editor";

type Asset = { name: string; size: string };

const workflows = [
  { icon: Cuboid, title: "Model in real time", detail: "Create objects, select them and move, rotate or scale with precision." },
  { icon: Layers3, title: "Build your scene", detail: "Import GLB assets, compose a scene and shape the look with materials." },
  { icon: Film, title: "Create shareable visuals", detail: "Export a 3D asset or a crisp PNG preview for your portfolio and socials." },
];

export default function ThreeDStudioPage() {
  const picker = useRef<HTMLInputElement>(null);
  const [projectName, setProjectName] = useState("My first 3D project");
  const [brief, setBrief] = useState("");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [created, setCreated] = useState(false);
  const [notice, setNotice] = useState("");

  function addFiles(files: FileList | null) {
    if (!files) return;
    const accepted = Array.from(files).filter((file) => /\.(blend|obj|fbx|glb|gltf|stl|usd|usdz)$/i.test(file.name));
    if (accepted.length !== files.length) setNotice("Some files were skipped. Supported project formats: .blend, .obj, .fbx, .glb, .gltf, .stl, .usd and .usdz.");
    setAssets((current) => [...current, ...accepted.map((file) => ({
      name: file.name,
      size: file.size < 1024 * 1024 ? Math.max(1, Math.round(file.size / 1024)) + " KB" : (file.size / (1024 * 1024)).toFixed(1) + " MB",
    }))]);
  }

  function downloadBrief() {
    const payload = { product: "XELVYQ AI 3D Studio", projectName, creativeBrief: brief, assets: assets.map((asset) => asset.name), createdAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (projectName.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "xelvyq-project") + "-brief.json";
    link.click();
    URL.revokeObjectURL(url);
    setNotice("Your project brief has been downloaded.");
  }

  return (
    <main style={{ minHeight: "100vh", background: "#09090f", color: "#f4f0ff", padding: "26px clamp(16px,4vw,54px) 60px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <a href="/workspace" style={{ display: "inline-flex", gap: 8, alignItems: "center", color: "#aaa0c7", textDecoration: "none", fontSize: 13, marginBottom: 30 }}><ArrowLeft size={16} /> Back to workspace</a>
        <div style={{ position: "relative", overflow: "hidden", border: "1px solid #392b54", borderRadius: 24, padding: "clamp(24px,5vw,52px)", background: "radial-gradient(ellipse at 82% 15%,rgba(145,91,255,.25),transparent 38%),radial-gradient(ellipse at 15% 100%,rgba(65,48,105,.25),transparent 42%),linear-gradient(135deg,#171321,#0e0d15 65%)" }}>
          <div style={{ position: "absolute", right: "7%", top: "13%", opacity: .13, pointerEvents: "none" }}><Box size={190} strokeWidth={.5} /></div>
          <div style={{ position: "relative", maxWidth: 700 }}>
            <div style={{ color: "#c5aaff", fontSize: 11, letterSpacing: 3, textTransform: "uppercase" }}>XELVYQ AI · CREATIVE STUDIO</div>
            <h1 style={{ fontSize: "clamp(40px,7vw,70px)", margin: "14px 0 12px", letterSpacing: -3, lineHeight: 1 }}>Create beyond <span style={{ color: "#b99aff" }}>2D.</span></h1>
            <p style={{ color: "#b5aec4", maxWidth: 590, lineHeight: 1.8, margin: 0, fontSize: 15 }}>Your space to shape 3D ideas into real assets. Model, compose, transform and export — with a workflow designed to grow into Blender-powered production.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 25 }}>
              <a href="#editor" style={{ background: "#b99aff", color: "#171020", borderRadius: 10, padding: "12px 17px", textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open 3D workspace ↘</a>
              <a href="https://www.blender.org/download/" target="_blank" rel="noreferrer" style={{ border: "1px solid #5b4b75", color: "#e2d7f5", borderRadius: 10, padding: "12px 17px", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>Get Blender ↗</a>
            </div>
          </div>
        </div>

        <section id="editor" style={{ marginTop: 28, scrollMarginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 15, flexWrap: "wrap", marginBottom: 13 }}>
            <div><div style={{ color: "#b99aff", fontSize: 10, letterSpacing: 2 }}>LIVE EDITOR</div><h2 style={{ fontSize: 22, margin: "6px 0 0" }}>Your 3D canvas</h2></div>
            <span style={{ color: "#958da5", fontSize: 11 }}>Browser-based · no install required</span>
          </div>
          <ThreeDEditor />
        </section>

        <section style={{ marginTop: 34, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14 }}>
          {workflows.map(({ icon: Icon, title, detail }) => <article key={title} style={{ border: "1px solid #292437", background: "linear-gradient(145deg,#171321,#101018)", borderRadius: 16, padding: 20 }}>
            <Icon size={22} color="#c4aaff" />
            <h2 style={{ fontSize: 16, margin: "17px 0 7px" }}>{title}</h2>
            <p style={{ color: "#9993a9", fontSize: 12, lineHeight: 1.7, margin: 0 }}>{detail}</p>
          </article>)}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "minmax(0,1.25fr) minmax(270px,.75fr)", gap: 18, marginTop: 22 }}>
          <div style={{ border: "1px solid #302941", borderRadius: 18, background: "#111019", padding: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#c5b1ff", fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase" }}><Sparkles size={16} /> Project brief</div>
            <label style={{ display: "block", color: "#bdb6cc", fontSize: 12, marginTop: 22 }}>Project name</label>
            <input value={projectName} onChange={(event) => { setProjectName(event.target.value); setCreated(false); }} maxLength={80} style={{ width: "100%", marginTop: 8, boxSizing: "border-box", background: "#0b0a11", border: "1px solid #393148", borderRadius: 9, padding: 12, color: "white", outlineColor: "#a88aff" }} />
            <label style={{ display: "block", color: "#bdb6cc", fontSize: 12, marginTop: 17 }}>Describe your creative idea</label>
            <textarea value={brief} onChange={(event) => { setBrief(event.target.value); setCreated(false); }} maxLength={3000} placeholder="Example: A premium metallic product render, dark studio backdrop, soft reflections and electric-purple rim lighting…" rows={4} style={{ width: "100%", marginTop: 8, boxSizing: "border-box", resize: "vertical", background: "#0b0a11", border: "1px solid #393148", borderRadius: 9, padding: 12, color: "white", outlineColor: "#a88aff", lineHeight: 1.6 }} />
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 15 }}>
              <button onClick={() => { setCreated(true); setNotice("Project brief is ready to export."); }} disabled={!projectName.trim()} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: 0, borderRadius: 9, background: "#a88aff", color: "#171020", padding: "11px 15px", fontWeight: 700, cursor: "pointer", opacity: projectName.trim() ? 1 : .5 }}><CheckCircle2 size={16} /> Prepare brief</button>
              <button onClick={downloadBrief} disabled={!projectName.trim()} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid #493b60", borderRadius: 9, background: "#1a1724", color: "#ddd4ef", padding: "10px 14px", cursor: "pointer" }}><Download size={15} /> Download JSON</button>
            </div>
            {created && <p role="status" style={{ color: "#b9e8d5", fontSize: 12, lineHeight: 1.6 }}>Brief prepared. Download it to keep a copy of your idea and asset list.</p>}
          </div>

          <div style={{ border: "1px solid #302941", borderRadius: 18, background: "#111019", padding: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#c5b1ff", fontSize: 12, letterSpacing: 1.5, textTransform: "uppercase" }}><FileUp size={16} /> Asset checklist</div>
            <p style={{ color: "#9993a9", fontSize: 12, lineHeight: 1.6 }}>Keep track of source assets for your project. Preview import in the live editor currently supports GLB and self-contained GLTF.</p>
            <input ref={picker} type="file" multiple accept=".blend,.obj,.fbx,.glb,.gltf,.stl,.usd,.usdz" onChange={(event) => { addFiles(event.target.files); event.currentTarget.value = ""; }} style={{ display: "none" }} />
            <button onClick={() => picker.current?.click()} style={{ width: "100%", minHeight: 90, border: "1px dashed #66548c", borderRadius: 12, background: "#171321", color: "#d8caff", display: "grid", placeItems: "center", gap: 6, cursor: "pointer" }}><FileUp size={22} /><span style={{ fontSize: 12 }}>Choose 3D project files</span></button>
            {assets.length > 0 && <ul style={{ paddingLeft: 18, color: "#c5bfd2", fontSize: 12, lineHeight: 1.9 }}>{assets.map((asset, index) => <li key={asset.name + index}>{asset.name} · {asset.size}</li>)}</ul>}
            <div style={{ color: "#898397", fontSize: 11, marginTop: 14 }}>Selected files stay local in this browser session; they are not uploaded or stored on XELVYQ servers.</div>
            {notice && <p role="status" style={{ color: "#c5b1ff", fontSize: 11, lineHeight: 1.5 }}>{notice}</p>}
          </div>
        </section>

        <section style={{ marginTop: 20, border: "1px solid #3a2e50", borderRadius: 16, padding: 20, background: "linear-gradient(110deg,rgba(115,79,174,.14),rgba(20,17,29,.7))" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}><WandSparkles size={18} color="#c4aaff" /><strong style={{ fontSize: 14 }}>What works today — and what comes next</strong></div>
          <p style={{ color: "#aaa3b9", fontSize: 12, lineHeight: 1.7, marginBottom: 0 }}>Available now in this browser editor: primitive modeling, object selection, move/rotate/scale, duplicate/delete, camera focus, GLB import/export and PNG capture. Blender desktop remains the engine for native .blend projects. Cloud Blender rendering, AI text-to-3D generation, animation timelines, persistent cloud projects and team collaboration are future integrations and are not represented as live features yet.</p>
        </section>
      </div>
      <style jsx>{`@media(max-width:760px){section[style*="1.25fr"]{grid-template-columns:1fr!important}}`}</style>
    </main>
  );
}
