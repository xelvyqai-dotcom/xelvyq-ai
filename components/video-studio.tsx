"use client";

import { useState } from "react";
import SaveProjectButton from "./save-project-button";
import { CheckCircle2, ChevronDown, Clock3, Download, ExternalLink, Film, LoaderCircle, MonitorPlay, Sparkles, Video, WandSparkles } from "lucide-react";

type RenderState = "idle" | "IN_QUEUE" | "IN_PROGRESS" | "COMPLETED" | "FAILED";

export default function VideoStudio({ initialPrompt = "", initialAspectRatio = "16:9" }: { initialPrompt?: string; initialAspectRatio?: string }) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [aspectRatio, setAspectRatio] = useState(["16:9", "9:16", "1:1"].includes(initialAspectRatio) ? initialAspectRatio : "16:9");
  const [duration, setDuration] = useState("5");
  const [resolution, setResolution] = useState("720p");
  const [status, setStatus] = useState<RenderState>("idle");
  const [requestId, setRequestId] = useState("");
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [error, setError] = useState("");

  async function readStatus(id: string) {
    const response = await fetch("/api/video/status?requestId=" + encodeURIComponent(id), { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Could not check render progress.");
    setStatus(data.status === "COMPLETED" ? "COMPLETED" : data.status === "IN_QUEUE" ? "IN_QUEUE" : data.status === "FAILED" ? "FAILED" : "IN_PROGRESS");
    setQueuePosition(typeof data.queuePosition === "number" ? data.queuePosition : null);
    if (data.status === "COMPLETED" && data.video?.url) setVideoUrl(data.video.url);
    if (data.status === "FAILED") throw new Error(data.error || "The provider could not complete this render.");
    return data.status === "COMPLETED" && Boolean(data.video?.url);
  }

  async function generate() {
    if (prompt.trim().length < 10) {
      setError("Write a video prompt with at least 10 characters.");
      return;
    }
    setError(""); setVideoUrl(""); setRequestId(""); setQueuePosition(null); setStatus("IN_QUEUE");
    try {
      const response = await fetch("/api/video/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), aspectRatio, duration: Number(duration), resolution }),
      });
      const submitted = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(submitted.error || "The render could not be started.");
      if (!submitted.requestId) throw new Error("The provider did not return a render ID.");
      setRequestId(submitted.requestId);
      setQueuePosition(typeof submitted.queuePosition === "number" ? submitted.queuePosition : null);

      for (let attempt = 0; attempt < 90; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 5000));
        if (await readStatus(submitted.requestId)) return;
      }
      setError("This render is still processing. Your job ID is shown below; use Check status to refresh.");
    } catch (reason) {
      setStatus("FAILED");
      setError(reason instanceof Error ? reason.message : "Video rendering failed. Please try again.");
    }
  }

  async function checkAgain() {
    if (!requestId) return;
    setError("");
    try { await readStatus(requestId); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not check render progress."); }
  }

  const working = status === "IN_QUEUE" || status === "IN_PROGRESS";

  return (
    <div className="studio-video-grid">
      <section className="studio-form-panel">
        <div className="studio-panel-title"><span><Video size={17}/></span><div><b>Video generation</b><small>Text-to-video · Wan 2.7 · fal.ai</small></div></div>
        <label className="studio-label" htmlFor="video-prompt">DESCRIBE YOUR VIDEO</label>
        <textarea id="video-prompt" className="studio-idea" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="A cinematic tracking shot of a futuristic electric car moving through a rain-soaked neon city at night, reflections on the road, realistic motion, premium commercial lighting..." rows={7}/>
        <div className="studio-field-grid">
          <label><span className="studio-label">ASPECT RATIO</span><span className="studio-select-wrap"><select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)}><option value="16:9">16:9 Landscape</option><option value="9:16">9:16 Vertical</option><option value="1:1">1:1 Square</option></select><ChevronDown size={14}/></span></label>
          <label><span className="studio-label">CLIP LENGTH</span><span className="studio-select-wrap"><select value={duration} onChange={e => setDuration(e.target.value)}>{[5,8,10,12,15].map(x => <option key={x} value={x}>{x} seconds</option>)}</select><ChevronDown size={14}/></span></label>
          <label><span className="studio-label">RESOLUTION</span><span className="studio-select-wrap"><select value={resolution} onChange={e => setResolution(e.target.value)}><option value="720p">720p · Lower cost</option><option value="1080p">1080p · Higher detail</option></select><ChevronDown size={14}/></span></label>
        </div>
        {error && <p className="studio-error" role="alert">{error}</p>}
        <button className="studio-generate" onClick={() => void generate()} disabled={working}>
          {working ? <><LoaderCircle className="studio-spin" size={17}/> Rendering in queue…</> : <><WandSparkles size={17}/> Generate video <span>↗</span></>}
        </button>
        <div className="studio-free-note"><CheckCircle2 size={13}/> Pay-per-use video generation. Protected by a limit of 3 renders per IP per day. Confirm provider credits and pricing before starting a render.</div>
        {requestId && <div className="studio-job-meta"><span>JOB {requestId.slice(0, 8)}…</span>{queuePosition !== null && <span>QUEUE POSITION {queuePosition}</span>}{!videoUrl && <button onClick={() => void checkAgain()}>Check status</button>}</div>}
      </section>

      <section className="studio-output-panel studio-video-output">
        <div className="studio-output-head"><div><span className="studio-output-icon"><Film size={17}/></span><div><b>Render preview</b><small>{videoUrl ? "Your video is ready" : working ? "Provider is processing your clip" : "Your generated video appears here"}</small></div></div>{videoUrl && <a className="studio-download" href={videoUrl} target="_blank" rel="noreferrer"><Download size={14}/> Open video</a>}</div>
        {videoUrl ? <div className="studio-video-preview"><video src={videoUrl} controls playsInline preload="metadata"/><div className="studio-result-banner"><CheckCircle2 size={14}/> VIDEO RENDERED <span>Wan 2.7</span></div><a className="studio-video-link" href={videoUrl} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Open MP4 in a new tab</a><div style={{ padding: "0 20px 18px" }}><SaveProjectButton title={prompt.trim().slice(0, 110) || "Generated video"} kind="video" content={{ prompt, aspectRatio, duration, resolution, videoUrl, provider: "fal.ai Wan 2.7" }}/></div></div> : <div className="studio-empty"><div className="studio-empty-art"><div className="studio-frame"><Film size={24}/></div><span className="studio-orbit studio-orbit-a"/><span className="studio-orbit studio-orbit-b"/></div><b>{working ? "Your clip is being created." : "From prompt to moving video."}</b><p>{working ? "The provider queue can take a few minutes. Keep this tab open while the render is checked." : "Generate a 2–15 second clip with realistic motion, camera movement and generated audio."}</p><div className="studio-output-tags"><span><Clock3 size={12}/> 2–15 sec clips</span><span><MonitorPlay size={12}/> 720p / 1080p</span><span><Sparkles size={12}/> Text to video</span></div></div>}
      </section>
    </div>
  );
}
