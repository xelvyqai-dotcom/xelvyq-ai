"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Clapperboard, Download, Film, Music2, Scissors, Trash2, Upload, WandSparkles } from "lucide-react";
import SaveProjectButton from "./save-project-button";
import "./ai-film-editor.css";

type Clip = { id: string; file: File; url: string; name: string; duration: number; start: number; end: number };
type Ratio = "16:9" | "9:16" | "1:1";
const makeId = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random());

export default function AIFilmEditor() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [title, setTitle] = useState("Your story starts here");
  const [subtitle, setSubtitle] = useState("");
  const [ratio, setRatio] = useState<Ratio>("16:9");
  const [musicUrl, setMusicUrl] = useState("");
  const [musicName, setMusicName] = useState("");
  const [fade, setFade] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Add video clips to begin your film.");
  const [exportUrl, setExportUrl] = useState("");
  const [exportName, setExportName] = useState("");
  const previewRef = useRef<HTMLVideoElement>(null);
  const selected = clips.find(c => c.id === selectedId);
  const total = useMemo(() => clips.reduce((sum, c) => sum + Math.max(0, c.end - c.start), 0), [clips]);

  useEffect(() => () => {
    clips.forEach(c => URL.revokeObjectURL(c.url));
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    if (exportUrl) URL.revokeObjectURL(exportUrl);
  // Release session-only object URLs when this editor unmounts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addFiles(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter(f => f.type.startsWith("video/"));
    const next = incoming.map(file => ({ id: makeId(), file, url: URL.createObjectURL(file), name: file.name, duration: 0, start: 0, end: 0 }));
    setClips(old => [...old, ...next]);
    if (!selectedId && next[0]) setSelectedId(next[0].id);
    setNotice(next.length ? `${next.length} clip(s) added. Load each clip to set its trim points.` : "Choose supported video files.");
  }

  function updateClip(id: string, patch: Partial<Clip>) {
    setClips(old => old.map(c => c.id === id ? { ...c, ...patch } : c));
  }

  function removeClip(id: string) {
    const clip = clips.find(c => c.id === id);
    if (clip) URL.revokeObjectURL(clip.url);
    const next = clips.filter(c => c.id !== id);
    setClips(next);
    if (selectedId === id) setSelectedId(next[0]?.id || "");
    setNotice("Clip removed from this edit.");
  }

  function moveClip(index: number, direction: -1 | 1) {
    setClips(old => {
      const target = index + direction;
      if (target < 0 || target >= old.length) return old;
      const next = [...old]; [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function chooseMusic(file?: File) {
    if (!file || !file.type.startsWith("audio/")) return;
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    setMusicName(file.name); setMusicUrl(URL.createObjectURL(file));
  }

  async function renderFilm() {
    if (!clips.length) { setNotice("Add at least one video clip first."); return; }
    if (!("MediaRecorder" in window) || !HTMLCanvasElement.prototype.captureStream) {
      setNotice("This browser cannot export a canvas video. Try an up-to-date desktop browser."); return;
    }
    setBusy(true); setNotice("Preparing your local film render…");
    let audioContext: AudioContext | null = null;
    let musicElement: HTMLAudioElement | null = null;
    let recorder: MediaRecorder | null = null;
    try {
      const dimensions = ratio === "9:16" ? [720, 1280] : ratio === "1:1" ? [900, 900] : [1280, 720];
      const canvas = document.createElement("canvas");
      canvas.width = dimensions[0]; canvas.height = dimensions[1];
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not create the render canvas.");
      const stream = canvas.captureStream(30);
      if (musicUrl) {
        audioContext = new AudioContext();
        await audioContext.resume();
        musicElement = new Audio(musicUrl);
        musicElement.loop = true;
        const source = audioContext.createMediaElementSource(musicElement);
        const gain = audioContext.createGain(); gain.gain.value = 0.75;
        source.connect(gain); gain.connect(audioContext.destination);
        const audioStream = audioContext.createMediaStreamDestination();
        gain.connect(audioStream);
        audioStream.stream.getAudioTracks().forEach(track => stream.addTrack(track));
      }
      const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const finished = new Promise<Blob>((resolve, reject) => {
        recorder!.onstop = () => resolve(new Blob(chunks, { type: recorder!.mimeType || "video/webm" }));
        recorder!.onerror = () => reject(new Error("The browser could not finish the video export."));
      });
      recorder.start(250);
      if (musicElement) await musicElement.play().catch(() => undefined);

      for (let index = 0; index < clips.length; index++) {
        const clip = clips[index];
        setNotice(`Rendering clip ${index + 1} of ${clips.length}: ${clip.name}`);
        const video = document.createElement("video");
        video.src = clip.url; video.muted = true; video.playsInline = true; video.preload = "auto";
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error(`Could not read ${clip.name}.`));
          video.load();
        });
        const start = Math.max(0, clip.start);
        const end = Math.min(video.duration || clip.end, clip.end > start ? clip.end : video.duration);
        if (start > 0.02) {
          await new Promise<void>((resolve, reject) => {
            video.onseeked = () => resolve();
            video.onerror = () => reject(new Error(`Could not seek within ${clip.name}.`));
            video.currentTime = start;
          });
        }
        await video.play();
        await new Promise<void>((resolve, reject) => {
          let raf = 0;
          const draw = () => {
            if (video.ended || video.currentTime >= end || video.paused) { cancelAnimationFrame(raf); video.pause(); resolve(); return; }
            const w = canvas.width, h = canvas.height;
            ctx.fillStyle = "#050509"; ctx.fillRect(0, 0, w, h);
            const scale = Math.max(w / video.videoWidth, h / video.videoHeight);
            const dw = video.videoWidth * scale, dh = video.videoHeight * scale;
            ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
            const elapsed = video.currentTime - start;
            const remaining = end - video.currentTime;
            const alpha = fade ? Math.min(1, elapsed / 0.45, remaining / 0.45) : 1;
            ctx.save(); ctx.globalAlpha = Math.max(0, alpha);
            if (title.trim()) {
              ctx.textAlign = "center"; ctx.textBaseline = "bottom";
              ctx.font = `700 ${Math.round(w * 0.045)}px Arial`;
              ctx.shadowColor = "#000"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2;
              ctx.fillStyle = "#fff"; ctx.fillText(title.slice(0, 90), w / 2, h * 0.84, w * 0.86);
            }
            if (subtitle.trim()) {
              ctx.textAlign = "center"; ctx.textBaseline = "top";
              ctx.font = `500 ${Math.round(w * 0.025)}px Arial`;
              ctx.shadowColor = "#000"; ctx.shadowBlur = 8;
              ctx.fillStyle = "#fff"; ctx.fillText(subtitle.slice(0, 140), w / 2, h * 0.87, w * 0.86);
            }
            ctx.restore();
            raf = requestAnimationFrame(draw);
          };
          video.onended = () => resolve();
          video.onerror = () => reject(new Error(`Playback failed for ${clip.name}.`));
          draw();
        });
        video.pause(); video.removeAttribute("src"); video.load();
      }
      recorder.stop();
      const blob = await finished;
      const url = URL.createObjectURL(blob);
      setExportUrl(old => { if (old) URL.revokeObjectURL(old); return url; });
      setExportName(`xelvyq-film-${Date.now()}.webm`);
      setNotice("Film export is ready. Preview it and download your WebM file.");
      stream.getTracks().forEach(track => track.stop());
    } catch (error) {
      if (recorder && recorder.state !== "inactive") recorder.stop();
      setNotice(error instanceof Error ? error.message : "Film export failed. Try fewer or shorter clips.");
    } finally {
      if (musicElement) { musicElement.pause(); musicElement.src = ""; }
      if (audioContext) await audioContext.close().catch(() => undefined);
      setBusy(false);
    }
  }

  const project = { version: 1, ratio, title, subtitle, fade, clips: clips.map(c => ({ name: c.name, duration: c.duration, start: c.start, end: c.end })), musicTrack: musicName || null, note: "Project settings only. Original media files remain on your device and must be kept with this project." };

  return <section className="film-editor">
    <header className="fe-intro"><span><Clapperboard size={14}/> XELVYQ CREATIVE STUDIO</span><h2>AI Film <em>Editor</em></h2><p>Assemble your clips, shape the story and export a film from your browser.</p></header>
    <div className="fe-toolbar">
      <label className="fe-upload"><Upload size={15}/> Add video clips<input type="file" accept="video/*" multiple onChange={e => addFiles(e.target.files)}/></label>
      <label className="fe-select">FORMAT <select value={ratio} onChange={e => setRatio(e.target.value as Ratio)}><option>16:9</option><option>9:16</option><option>1:1</option></select></label>
      <span className="fe-runtime"><Film size={14}/> {total.toFixed(1)}s timeline</span>
    </div>
    <div className="fe-layout">
      <section className="fe-panel">
        <div className="fe-panel-head"><div><b><Scissors size={15}/> Timeline</b><small>Reorder clips and set trim points</small></div><span>{clips.length} clips</span></div>
        {!clips.length ? <div className="fe-empty"><Film size={27}/><b>Your timeline is empty</b><p>Upload two or more clips to start building a sequence.</p></div> :
          <div className="fe-clip-list">{clips.map((clip, index) => <article className={clip.id === selectedId ? "fe-clip active" : "fe-clip"} key={clip.id}>
            <button className="fe-clip-main" onClick={() => { setSelectedId(clip.id); if (previewRef.current) previewRef.current.src = clip.url; }}><span className="fe-clip-index">{String(index + 1).padStart(2,"0")}</span><span><b>{clip.name}</b><small>{clip.duration ? `${Math.max(0,clip.end-clip.start).toFixed(1)}s selected` : "Loading clip details…"}</small></span></button>
            <div className="fe-clip-actions"><button aria-label="Move clip up" disabled={index===0} onClick={()=>moveClip(index,-1)}><ArrowUp size={13}/></button><button aria-label="Move clip down" disabled={index===clips.length-1} onClick={()=>moveClip(index,1)}><ArrowDown size={13}/></button><button aria-label="Remove clip" onClick={()=>removeClip(clip.id)}><Trash2 size={13}/></button></div>
            <video className="fe-metadata" src={clip.url} preload="metadata" onLoadedMetadata={e=>{const duration=e.currentTarget.duration; updateClip(clip.id,{duration,end:clip.end || duration});}}/>
            {clip.id === selectedId && clip.duration > 0 && <div className="fe-trim"><label>IN <b>{clip.start.toFixed(1)}s</b><input type="range" min="0" max={Math.max(.1,clip.duration-.1)} step=".1" value={clip.start} onChange={e=>updateClip(clip.id,{start:Math.min(Number(e.target.value),clip.end-.1)})}/></label><label>OUT <b>{clip.end.toFixed(1)}s</b><input type="range" min={Math.max(.1,clip.start+.1)} max={clip.duration} step=".1" value={clip.end} onChange={e=>updateClip(clip.id,{end:Math.max(Number(e.target.value),clip.start+.1)})}/></label></div>}
          </article>)}</div>}
      </section>
      <section className="fe-panel">
        <div className="fe-panel-head"><div><b><WandSparkles size={15}/> Film preview</b><small>Brand text and subtitle overlays</small></div></div>
        <div className="fe-preview">{selected ? <video ref={previewRef} src={selected.url} controls playsInline /> : <div className="fe-empty"><Film size={26}/><b>Preview appears here</b><p>Select a clip from your timeline.</p></div>}</div>
        <label className="fe-field">TITLE OVERLAY<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={90}/></label>
        <label className="fe-field">SUBTITLE / CAPTION<input value={subtitle} onChange={e=>setSubtitle(e.target.value)} maxLength={140} placeholder="Add a short caption for your film"/></label>
        <label className="fe-check"><input type="checkbox" checked={fade} onChange={e=>setFade(e.target.checked)}/> Fade at the beginning and end of each clip</label>
        <label className="fe-upload fe-audio"><Music2 size={14}/> {musicName ? "Replace music" : "Add background music"}<input type="file" accept="audio/*" onChange={e=>chooseMusic(e.target.files?.[0])}/></label>
        {musicUrl && <div className="fe-music"><span>{musicName}</span><audio controls src={musicUrl}/><button onClick={()=>{URL.revokeObjectURL(musicUrl);setMusicUrl("");setMusicName("");}}>Remove</button></div>}
      </section>
    </div>
    <div className="fe-export">
      <div><b>Export your film</b><p>Local browser render · 30 fps · {ratio} · WebM where supported. Keep this tab open while rendering.</p></div>
      <button className="fe-export-button" disabled={busy || !clips.length} onClick={()=>void renderFilm()}>{busy ? "Rendering…" : "Render film"} <Download size={15}/></button>
    </div>
    {exportUrl && <div className="fe-export-result"><div><b>Your film is ready</b><small>{exportName}</small></div><video controls playsInline src={exportUrl}/><a href={exportUrl} download={exportName}>Download finished film <Download size={14}/></a></div>}
    <p className="fe-notice" role="status">{notice}</p>
    <div className="fe-save"><div><b>Save your edit settings</b><small>Cloud project stores edit settings, not your original media files.</small></div><SaveProjectButton title="AI Film Editor project" kind="film-edit" content={project}/></div>
    <p className="fe-disclaimer">Your clips and music stay in this browser session. Export is device- and codec-dependent; this is not yet a cloud 4K render service. Use media you own or are licensed to use.</p>
  </section>;
}
