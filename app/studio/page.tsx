"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Clapperboard, Film, ImagePlus, WandSparkles, Download, Play, Sparkles, Clock3, MonitorPlay, ChevronDown, LoaderCircle, CheckCircle2, Layers3, Scissors, Flame, Cuboid } from "lucide-react";
import Link from "next/link";
import VideoStudio from "../../components/video-studio";
import ImageStudio from "../../components/image-studio";
import CreativeSuite from "../../components/creative-suite";
import AIDirectorMultishot, { type SavedDirectorProject } from "../../components/ai-director-multishot";
import AIFilmEditor from "../../components/ai-film-editor";
import ViralChallengeStudio from "../../components/viral-challenge-studio";
import ThreeDStudio from "../../components/3d-studio";
import SaveProjectButton from "../../components/save-project-button";
import "./studio.css";

type Shot = { scene: string; duration: string; visual: string; camera: string; audio: string };

const looks = ["Cinematic realism", "Luxury commercial", "Sci-fi atmosphere", "Documentary", "Anime-inspired"];
const ratios = ["16:9 Landscape", "9:16 Vertical", "1:1 Square"];
const durations = ["15 seconds", "30 seconds", "60 seconds", "90 seconds"];

export default function CreativeStudioPage() {
  const [idea, setIdea] = useState("");
  const [format, setFormat] = useState("Luxury commercial");
  const [ratio, setRatio] = useState("9:16 Vertical");
  const [duration, setDuration] = useState("30 seconds");
  const [audience, setAudience] = useState("");
  const [voice, setVoice] = useState("Confident, cinematic");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("director");
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoRatio, setVideoRatio] = useState("16:9");
  const [directorProject, setDirectorProject] = useState<SavedDirectorProject | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const allowedTabs = ["director", "director2", "video", "image", "3d", "suite", "filmEditor", "challenges"];
    if (tab && allowedTabs.includes(tab)) setActiveTab(tab);
    if (params.has("challenge")) setActiveTab("challenges");
    const prompt = params.get("prompt");
    if (prompt) setVideoPrompt(prompt.slice(0, 5000));
    const ratioParam = params.get("ratio");
    if (ratioParam && ["16:9", "9:16", "1:1"].includes(ratioParam)) setVideoRatio(ratioParam);

    const restoreId = params.get("restore");
    if (!restoreId) return;
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/projects?id=" + encodeURIComponent(restoreId), { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) { window.location.assign("/login?next=%2Fprojects"); return; }
        if (!response.ok || !data.project) throw new Error(data.error || "This saved project could not be opened.");
        if (!active) return;
        if (data.project.kind !== "director" || !data.project.content || typeof data.project.content !== "object") {
          throw new Error("This project type cannot be reopened in AI Director.");
        }
        const saved = data.project.content as Record<string, unknown>;
        if (saved.plan && typeof saved.plan === "object") {
          setDirectorProject(saved as SavedDirectorProject);
          setActiveTab("director2");
        } else if (typeof saved.productionPack === "string") {
          setIdea(typeof saved.brief === "string" ? saved.brief : "");
          setFormat(typeof saved.visualDirection === "string" ? saved.visualDirection : "Luxury commercial");
          setRatio(typeof saved.aspectRatio === "string" ? saved.aspectRatio : "9:16 Vertical");
          setDuration(typeof saved.duration === "string" ? saved.duration : "30 seconds");
          setAudience(typeof saved.audience === "string" ? saved.audience : "");
          setVoice(typeof saved.voice === "string" ? saved.voice : "Confident, cinematic");
          setResult(saved.productionPack);
          setActiveTab("director");
        } else {
          throw new Error("This saved Director project has an unsupported format.");
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not restore this project.");
      }
    })();
    return () => { active = false; };
  }, []);

  const sections = useMemo(() => result.split(/\n(?=#{1,3} )/g).filter(Boolean), [result]);

  async function createDirectorPack() {
    if (!idea.trim()) { setError("Describe the video you want to create first."); return; }
    setBusy(true); setError(""); setResult("");
    const prompt = `Act as the XELVYQ AI Director. Create a production-ready video plan from this brief. Do not claim to render or generate a video file. Return a clear Markdown production pack with these exact sections: ## Creative concept, ## Script and voiceover, ## Storyboard (numbered shots with timecodes, visual action, camera movement, lighting, and transition), ## On-screen text, ## Sound design, ## Generation prompts (one detailed standalone prompt per shot, include continuity guidance and negative prompt), ## Editing and export checklist. Brief: ${idea.trim()}. Visual direction: ${format}. Aspect ratio: ${ratio}. Target duration: ${duration}. Audience: ${audience || "Broad social audience"}. Voice direction: ${voice}. Keep the concept original, practical, and consistent across shots. Include a realistic note that final video rendering requires a connected generation provider.`;
    try {
      const body = new FormData();
      body.append("messages", JSON.stringify([{ role: "user", content: prompt }]));
      body.append("research", "false");
      body.append("responseStyle", "Detailed");
      body.append("language", "English");
      const response = await fetch("/api/chat", { method: "POST", body });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "The Director could not create the plan. Please try again.");
      }
      if (!response.body) throw new Error("Streaming is not supported in this browser.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = ""; let output = "";
      const consume = (event: string) => {
        const raw = event.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
        if (!raw || raw === "[DONE]") return;
        try {
          const chunk = JSON.parse(raw);
          output += chunk?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
          setResult(output);
        } catch { /* Ignore incomplete stream frames. */ }
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        const events = buffer.split("\n\n"); buffer = events.pop() || "";
        events.forEach(consume);
      }
      buffer += decoder.decode(); if (buffer.trim()) consume(buffer);
      if (!output.trim()) throw new Error("The Director returned an empty plan. Please try again.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  function downloadPack() {
    if (!result) return;
    const blob = new Blob([`# XELVYQ AI — Director production pack\n\nBrief: ${idea}\n\n${result}\n`], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "xelvyq-ai-director-pack.md"; anchor.click(); URL.revokeObjectURL(url);
  }

  return (
    <main className="studio-shell">
      <aside className="studio-rail">
        <Link href="/" className="studio-brand"><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></Link>
        <div className="studio-rail-label">CREATE</div>
        <Link className="studio-nav" href="/projects"><Layers3 size={17}/> Projects</Link>
        <button className={"studio-nav " + (activeTab === "director" ? "selected" : "")} onClick={() => setActiveTab("director")}><Clapperboard size={17}/> AI Director <span className="studio-new">LIVE</span></button>
        <button className={"studio-nav " + (activeTab === "director2" ? "selected" : "")} onClick={() => setActiveTab("director2")}><Film size={17}/> AI Director 2.0 <span className="studio-new">NEW</span></button>
        <button className={"studio-nav " + (activeTab === "video" ? "selected" : "")} onClick={() => setActiveTab("video")}><Film size={17}/> Video Studio <span className="studio-new">BETA</span></button>
        <button className={"studio-nav " + (activeTab === "image" ? "selected" : "")} onClick={() => setActiveTab("image")}><ImagePlus size={17}/> Image Studio <span className="studio-new">BETA</span></button>
        <button className={"studio-nav " + (activeTab === "3d" ? "selected" : "")} onClick={() => setActiveTab("3d")}><Cuboid size={17}/> 3D Studio <span className="studio-new">NEW</span></button>
        <button className={"studio-nav " + (activeTab === "suite" ? "selected" : "")} onClick={() => setActiveTab("suite")}><Layers3 size={17}/> Creative Suite <span className="studio-new">NEW</span></button>
        <button className={"studio-nav " + (activeTab === "filmEditor" ? "selected" : "")} onClick={() => setActiveTab("filmEditor")}><Scissors size={17}/> AI Film Editor <span className="studio-new">BETA</span></button>
        <button className={"studio-nav " + (activeTab === "challenges" ? "selected" : "")} onClick={() => setActiveTab("challenges")}><Flame size={17}/> Viral Challenge Studio <span className="studio-new">NEW</span></button>
        <div className="studio-rail-bottom"><span className="studio-live-dot"/> FREE-FIRST WORKSPACE</div>
      </aside>

      <section className="studio-main">
        <header className="studio-topbar">
          <div><Link href="/" className="studio-back"><ArrowLeft size={15}/> Back to chat</Link><span className="studio-breadcrumb"> / Creative Studio / AI Director</span></div>
          <span className="studio-top-status"><span/> XELVYQ CREATIVE</span>
        </header>
        <div className="studio-content">
          <div className="studio-heading">
            <div className="studio-kicker"><Sparkles size={13}/> YOUR CREATIVE WORKSPACE</div>
            <h1>Direct your next <em>creation.</em></h1>
            <p>Turn a single idea into a complete video blueprint — script, storyboard, shot prompts and sound direction.</p>
          </div>

          {activeTab === "video" ? <VideoStudio initialPrompt={videoPrompt} initialAspectRatio={videoRatio} /> : activeTab === "image" ? <ImageStudio /> : activeTab === "3d" ? <ThreeDStudio /> : activeTab === "suite" ? <CreativeSuite /> : activeTab === "director2" ? <AIDirectorMultishot /> : activeTab === "filmEditor" ? <AIFilmEditor /> : activeTab === "challenges" ? <ViralChallengeStudio /> : null}

          <div className="studio-workgrid" style={{ display: activeTab === "director" ? "grid" : "none" }}>
            <section className="studio-form-panel">
              <div className="studio-panel-title"><span><Clapperboard size={17}/></span><div><b>Project brief</b><small>Start with the idea. We'll shape the production.</small></div></div>
              <label className="studio-label" htmlFor="studio-idea">WHAT DO YOU WANT TO CREATE?</label>
              <textarea id="studio-idea" className="studio-idea" value={idea} onChange={e => setIdea(e.target.value)} placeholder="Example: A 30-second cinematic launch film for a new AI product. Show a bold future, human creativity and a powerful final reveal..." rows={6}/>
              <div className="studio-field-grid">
                <label><span className="studio-label">VISUAL DIRECTION</span><span className="studio-select-wrap"><select value={format} onChange={e => setFormat(e.target.value)}>{looks.map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></span></label>
                <label><span className="studio-label">ASPECT RATIO</span><span className="studio-select-wrap"><select value={ratio} onChange={e => setRatio(e.target.value)}>{ratios.map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></span></label>
                <label><span className="studio-label">VIDEO LENGTH</span><span className="studio-select-wrap"><select value={duration} onChange={e => setDuration(e.target.value)}>{durations.map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></span></label>
                <label><span className="studio-label">VOICE DIRECTION</span><span className="studio-select-wrap"><select value={voice} onChange={e => setVoice(e.target.value)}>{["Confident, cinematic","Warm, inspiring","Minimal, premium","Energetic, bold","No voiceover"].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></span></label>
              </div>
              <label className="studio-label" htmlFor="studio-audience">TARGET AUDIENCE <span className="studio-optional">OPTIONAL</span></label>
              <input id="studio-audience" className="studio-input" value={audience} onChange={e => setAudience(e.target.value)} placeholder="e.g. founders, creators, premium tech buyers"/>
              {error && <p className="studio-error" role="alert">{error}</p>}
              <button className="studio-generate" onClick={() => void createDirectorPack()} disabled={busy || activeTab !== "director"}>
                {busy ? <><LoaderCircle className="studio-spin" size={17}/> Building your production pack…</> : <><WandSparkles size={17}/> Create with AI Director <span>↗</span></>}
              </button>
              <div className="studio-free-note"><CheckCircle2 size={13}/> Uses your existing XELVYQ AI assistant connection. No separate video-rendering charge for this planning step.</div>
            </section>

            <section className="studio-output-panel">
              <div className="studio-output-head"><div><span className="studio-output-icon"><Layers3 size={17}/></span><div><b>Production workspace</b><small>{result ? "Your director pack" : "Your storyboard will appear here"}</small></div></div>{result && <><button className="studio-download" onClick={downloadPack}><Download size={14}/> Export .md</button><SaveProjectButton title={idea.trim().slice(0, 110) || "AI Director production pack"} kind="director" content={{ brief: idea, visualDirection: format, aspectRatio: ratio, duration, audience, voice, productionPack: result }}/></>}</div>
              {!result && !busy ? <div className="studio-empty"><div className="studio-empty-art"><div className="studio-frame"><Play size={24} fill="currentColor"/></div><span className="studio-orbit studio-orbit-a"/><span className="studio-orbit studio-orbit-b"/></div><b>Your idea. A complete production plan.</b><p>Write a brief and let AI Director develop the story, shot list, voiceover and generation prompts.</p><div className="studio-output-tags"><span><Clock3 size={12}/> Timecoded shots</span><span><MonitorPlay size={12}/> Camera direction</span><span><Sparkles size={12}/> Prompt pack</span></div></div> : <div className="studio-result" aria-live="polite">{busy && !result && <div className="studio-loading"><LoaderCircle className="studio-spin" size={18}/> Your director is shaping the concept…</div>}{result && <><div className="studio-result-banner"><CheckCircle2 size={14}/> DIRECTOR PACK {busy ? "IN PROGRESS" : "READY"} <span>{sections.length} sections</span></div><article className="studio-markdown">{result}</article></>}</div>}
            </section>
          </div>
          <div className="studio-bottom-note"><span>BUILT FOR ORIGINAL CREATORS</span><span>AI DIRECTOR LIVE · VIDEO STUDIO BETA</span></div>
        </div>
      </section>
    </main>
  );
}
