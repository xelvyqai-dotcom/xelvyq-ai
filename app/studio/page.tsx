"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Clapperboard, Film, Image as ImageIcon, LoaderCircle, Play, Sparkles, WandSparkles } from "lucide-react";

type VideoJob = { id: string; status: string; output?: string | string[]; error?: string };

const examples = [
  "A cinematic close-up of a glass perfume bottle on black marble, soft silver reflections, a slow camera orbit, purple light passing through a fine mist, premium luxury commercial.",
  "A lone explorer walks through a vast futuristic city at blue hour, rain-slick streets reflecting neon, slow tracking shot, atmospheric cinematic realism.",
  "A macro shot of a translucent flower opening in slow motion, delicate water droplets, warm natural backlight, shallow depth of field, poetic film look.",
];

export default function CreativeStudioPage() {
  const [prompt, setPrompt] = useState("");
  const [ratio, setRatio] = useState("9:16");
  const [duration, setDuration] = useState("5");
  const [job, setJob] = useState<VideoJob | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [featureReady, setFeatureReady] = useState<boolean | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/studio/video")
      .then((response) => response.json())
      .then((data) => setFeatureReady(Boolean(data.enabled)))
      .catch(() => setFeatureReady(false));
    return () => { if (pollRef.current) window.clearTimeout(pollRef.current); };
  }, []);

  async function poll(id: string, attempts = 0) {
    if (attempts > 180) {
      setNotice("This generation is taking longer than expected. Your job may still be processing; try refreshing this page later.");
      setBusy(false);
      return;
    }
    try {
      const response = await fetch("/api/studio/video?id=" + encodeURIComponent(id), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not check generation status.");
      setJob(data);
      if (data.status === "succeeded" && data.output) {
        setNotice("Your video is ready.");
        setBusy(false);
        return;
      }
      if (data.status === "failed" || data.status === "canceled") {
        setNotice(data.error || "The provider could not complete this generation.");
        setBusy(false);
        return;
      }
      pollRef.current = window.setTimeout(() => void poll(id, attempts + 1), 5000);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Status check failed.");
      setBusy(false);
    }
  }

  async function generate() {
    if (busy || prompt.trim().length < 12) return;
    setBusy(true);
    setNotice("Submitting your creative brief…");
    setJob(null);
    try {
      const response = await fetch("/api/studio/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), aspect_ratio: ratio, duration: Number(duration) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Video generation could not start.");
      setJob(data);
      setNotice("Generation started. This can take a few minutes.");
      void poll(data.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const videoUrl = Array.isArray(job?.output) ? job?.output[0] : job?.output;

  return (
    <main className="studio-page">
      <header className="studio-topbar">
        <Link href="/" className="studio-back"><ArrowLeft size={16} /> Back to XELVYQ AI</Link>
        <div className="studio-wordmark"><span className="studio-mark">X</span> XELVYQ <span>CREATIVE</span></div>
        <span className="studio-status"><i /> CREATIVE STUDIO</span>
      </header>

      <section className="studio-hero">
        <div className="studio-eyebrow"><Sparkles size={13} /> YOUR IDEAS, IN MOTION</div>
        <h1>Make something<br /><span>extraordinary.</span></h1>
        <p>Turn a visual idea into a cinematic video. Describe the scene, choose your format, and let the creative process begin.</p>
      </section>

      <section className="studio-workspace">
        <div className="studio-composer">
          <div className="studio-panel-heading"><div><Clapperboard size={17} /><span>VIDEO GENERATOR</span></div><span className="studio-model-tag">TEXT TO VIDEO</span></div>
          <label className="studio-field-label" htmlFor="studio-prompt">Describe your video</label>
          <textarea id="studio-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={1800} placeholder="A cinematic scene of… Describe the subject, setting, movement, lighting and visual style." />
          <div className="studio-prompt-footer"><span>Be specific about camera movement, lighting and mood.</span><span>{prompt.length}/1800</span></div>
          <div className="studio-examples"><span>TRY A STARTING POINT</span>{examples.map((example, index) => <button key={example} type="button" onClick={() => setPrompt(example)}>Idea 0{index + 1} <ArrowUpRight size={12} /></button>)}</div>
          <div className="studio-settings">
            <div><label className="studio-field-label" htmlFor="studio-ratio">Aspect ratio</label><select id="studio-ratio" value={ratio} onChange={(event) => setRatio(event.target.value)}><option value="9:16">Portrait · 9:16</option><option value="16:9">Landscape · 16:9</option><option value="1:1">Square · 1:1</option></select></div>
            <div><label className="studio-field-label" htmlFor="studio-duration">Duration</label><select id="studio-duration" value={duration} onChange={(event) => setDuration(event.target.value)}><option value="5">5 seconds</option><option value="8">8 seconds</option><option value="10">10 seconds</option></select></div>
          </div>
          <button className="studio-generate" type="button" disabled={busy || prompt.trim().length < 12 || featureReady === false} onClick={() => void generate()}>
            {busy ? <LoaderCircle className="studio-spin" size={17} /> : <WandSparkles size={17} />}
            {busy ? "Creating your video…" : "Generate video"}
            {!busy && <span>↗</span>}
          </button>
          {featureReady === false && <p className="studio-unavailable">Video generation is not connected yet. The workspace is ready; provider credentials and protected generation limits must be configured before live rendering can be enabled.</p>}
          {notice && <p className="studio-notice" role="status">{notice}</p>}
        </div>

        <div className="studio-preview">
          <div className="studio-preview-head"><span>YOUR CANVAS</span><span>{job ? job.status.toUpperCase() : "PREVIEW"}</span></div>
          <div className="studio-preview-stage">
            {videoUrl && job?.status === "succeeded" ? <video src={videoUrl} controls playsInline className="studio-video" /> : job && busy ? <div className="studio-progress"><div className="studio-orbit"><span /></div><strong>Bringing your idea to life</strong><span>Rendering can take a few minutes.</span><small>{job.status.toUpperCase()}</small></div> : <div className="studio-empty"><div className="studio-empty-icon"><Film size={28} /></div><strong>Your next scene starts here.</strong><span>Your generated video will appear in this space.</span><div className="studio-empty-meta"><span><Play size={12} /> VIDEO</span><span><ImageIcon size={12} /> VISUAL STORYTELLING</span></div></div>}
          </div>
          <div className="studio-preview-foot"><span>BUILT FOR CREATIVE EXPLORATION</span><span>9:16 · 16:9 · 1:1</span></div>
        </div>
      </section>

      <footer className="studio-footer"><span>XELVYQ AI · CREATIVE STUDIO</span><span>Independent creative tools. Your imagination leads.</span><Link href="/">Return to chat ↗</Link></footer>
    </main>
  );
}
