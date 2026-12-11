"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines, Clapperboard, Download, Film, FolderOpen, ImagePlus, Mic2, Pause, Play, Plus, Scissors, Sparkles, Trash2, Upload, Users, WandSparkles } from "lucide-react";
import "./creative-suite.css";

type Asset = { id: string; name: string; url: string; duration: number };
type Reference = { id: string; name: string; url: string; notes: string };

const uid = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random());
const saveBlob = (name: string, data: string, type = "application/json") => {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
};

export default function CreativeSuite() {
  const [mode, setMode] = useState("editor");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selected, setSelected] = useState("");
  const [inPoint, setInPoint] = useState(0);
  const [outPoint, setOutPoint] = useState(10);
  const [overlay, setOverlay] = useState("Your story starts here");
  const [caption, setCaption] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [audioName, setAudioName] = useState("");
  const [refs, setRefs] = useState<Reference[]>([]);
  const [refName, setRefName] = useState("");
  const [refNotes, setRefNotes] = useState("");
  const [product, setProduct] = useState("");
  const [audience, setAudience] = useState("Creators and modern brands");
  const [platform, setPlatform] = useState("Instagram Reels");
  const [campaignTone, setCampaignTone] = useState("Premium and cinematic");
  const [adResult, setAdResult] = useState("");
  const [voiceText, setVoiceText] = useState("Welcome to a new way to create. Your vision, brought to life with XELVYQ AI.");
  const [voiceRate, setVoiceRate] = useState(1);
  const [notice, setNotice] = useState("Add video clips to start assembling your edit.");
  const [rendering, setRendering] = useState(false);
  const [renderedUrl, setRenderedUrl] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const selectedAsset = assets.find((a) => a.id === selected);

  useEffect(() => () => {
    assets.forEach((a) => URL.revokeObjectURL(a.url));
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    refs.forEach((r) => URL.revokeObjectURL(r.url));
  // Object URLs are intentionally released when this workspace unmounts.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addVideos(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter((f) => f.type.startsWith("video/"));
    const next = incoming.map((file) => ({ id: uid(), name: file.name, url: URL.createObjectURL(file), duration: 0 }));
    setAssets((old) => [...old, ...next]);
    if (!selected && next[0]) setSelected(next[0].id);
    setNotice(next.length ? `${next.length} clip(s) added. Select a clip to adjust its trim range.` : "Choose video files to add to the timeline.");
  }

  function updateDuration(id: string, duration: number) {
    setAssets((old) => old.map((a) => a.id === id ? { ...a, duration: Number.isFinite(duration) ? duration : 0 } : a));
    if (id === selected) setOutPoint(Math.max(1, Math.floor(duration || 10)));
  }

  function removeAsset(id: string) {
    const item = assets.find((a) => a.id === id);
    if (item) URL.revokeObjectURL(item.url);
    const remaining = assets.filter((a) => a.id !== id);
    setAssets(remaining);
    if (selected === id) setSelected(remaining[0]?.id || "");
    setNotice("Clip removed from this edit.");
  }

  function addReference(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const ref = { id: uid(), name: refName.trim() || file.name, url: URL.createObjectURL(file), notes: refNotes.trim() };
    setRefs((old) => [...old, ref]); setRefName(""); setRefNotes(""); setNotice("Reference added to this browser session.");
  }

  function createAd() {
    if (!product.trim()) { setAdResult("Add a product or service description first."); return; }
    const hooks = [
      `Meet ${product.trim()} — designed to make your next move matter.`,
      `What if ${product.trim()} changed the way you work, create, or live?`,
      `A closer look at ${product.trim()}. Made for people who expect more.`
    ];
    const cta = platform.includes("TikTok") ? "Discover it now." : platform.includes("YouTube") ? "Watch, explore, and learn more." : "Discover more today.";
    setAdResult(`CAMPAIGN CONCEPT\n${product.trim()} | ${platform}\n\nCREATIVE DIRECTION\n${campaignTone}. Audience: ${audience}. Use a strong opening visual, one clear product benefit, proof or demonstration, then a simple brand reveal.\n\nHOOK OPTIONS\n1. ${hooks[0]}\n2. ${hooks[1]}\n3. ${hooks[2]}\n\n15-SECOND SCRIPT\n0–3s: Pattern-breaking close-up and hook: “${hooks[0]}”\n3–8s: Show the product in use. Communicate one tangible benefit.\n8–12s: Show the detail that makes it distinctive.\n12–15s: Clean brand end card and CTA: “${cta}”\n\nCAPTION\nA better way to experience ${product.trim()}. Created for ${audience.toLowerCase()}. ${cta}\n\nPRODUCTION NOTES\nFormat: ${platform}. Keep on-screen text concise, use licensed/original music, add readable captions, and verify every product claim before publishing.`);
  }

  function speak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { setNotice("Speech preview is not supported in this browser."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(voiceText);
    utterance.rate = voiceRate; utterance.onstart = () => setNotice("Playing browser voice preview…"); utterance.onend = () => setNotice("Voice preview finished.");
    window.speechSynthesis.speak(utterance);
  }

  function exportEdit() {
    const payload = {
      app: "XELVYQ AI", type: "creative-edit-project", version: 1,
      clips: assets.map(({ id, name, duration }) => ({ id, name, duration, trimIn: id === selected ? inPoint : 0, trimOut: id === selected ? outPoint : duration })),
      selectedClipId: selected, textOverlay: overlay, subtitleText: caption,
      audioTrack: audioName || null,
      notes: "Project manifest only; source media is not embedded. Rendered exports are created locally in the browser and depend on browser codec support."
    };
    saveBlob("xelvyq-edit-project.json", JSON.stringify(payload, null, 2));
    setNotice("Edit manifest exported. Keep your original media files with this project.");
  }


  async function renderVideo() {
    if (!assets.length || !("MediaRecorder" in window) || !HTMLCanvasElement.prototype.captureStream) {
      setNotice("This browser cannot render video locally. Try a current desktop browser."); return;
    }
    setRendering(true); setNotice("Preparing a 720p browser render…");
    try {
      const canvas = document.createElement("canvas"); canvas.width = 1280; canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not create the video render canvas.");
      const stream = canvas.captureStream(30);
      let audioContext: AudioContext | null = null;
      let audioElement: HTMLAudioElement | null = null;
      if (audioUrl) {
        audioContext = new AudioContext();
        await audioContext.resume();
        audioElement = new Audio(audioUrl);
        audioElement.loop = true;
        const source = audioContext.createMediaElementSource(audioElement);
        const destination = audioContext.createMediaStreamDestination();
        source.connect(destination); source.connect(audioContext.destination);
        destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
      }
      const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((type) => MediaRecorder.isTypeSupported(type));
      if (!mime) throw new Error("This browser does not support a compatible local video export format.");
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      const finished = new Promise<Blob>((resolve, reject) => {
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => reject(new Error("The browser video recorder stopped unexpectedly."));
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
      });
      recorder.start(1000);
      if (audioElement) await audioElement.play().catch(() => undefined);
      for (const clip of assets) {
        const video = document.createElement("video");
        video.src = clip.url; video.preload = "auto"; video.muted = true; video.playsInline = true;
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve();
          video.onerror = () => reject(new Error("Could not load " + clip.name));
        });
        const startAt = clip.id === selected ? Math.min(inPoint, Math.max(0, video.duration - 0.1)) : 0;
        const endAt = clip.id === selected ? Math.min(Math.max(outPoint, startAt + 0.1), video.duration) : video.duration;
        await new Promise<void>((resolve) => { if (Math.abs(video.currentTime - startAt) < 0.01) resolve(); else { video.onseeked = () => resolve(); video.currentTime = startAt; } });
        await video.play();
        await new Promise<void>((resolve) => {
          const drawFrame = () => {
            ctx.fillStyle = "#050509"; ctx.fillRect(0, 0, canvas.width, canvas.height);
            const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
            const w = video.videoWidth * scale, h = video.videoHeight * scale;
            ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
            if (overlay.trim()) {
              ctx.font = "bold 42px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
              ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.85)";
              ctx.strokeText(overlay.slice(0, 90), canvas.width / 2, canvas.height - 78, canvas.width - 100);
              ctx.fillStyle = "#fff"; ctx.fillText(overlay.slice(0, 90), canvas.width / 2, canvas.height - 78, canvas.width - 100);
            }
            if (caption.trim()) {
              ctx.font = "26px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
              ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.9)";
              ctx.strokeText(caption.split(/\\r?\\n/)[0].slice(0, 120), canvas.width / 2, canvas.height - 25, canvas.width - 100);
              ctx.fillStyle = "#fff"; ctx.fillText(caption.split("\\n")[0].slice(0, 120), canvas.width / 2, canvas.height - 25, canvas.width - 100);
            }
            if (video.ended || video.currentTime >= endAt) { video.pause(); resolve(); }
            else requestAnimationFrame(drawFrame);
          };
          requestAnimationFrame(drawFrame);
        });
        video.removeAttribute("src"); video.load();
      }
      if (audioElement) { audioElement.pause(); audioElement.removeAttribute("src"); }
      recorder.stop();
      const blob = await finished;
      if (!blob.size) throw new Error("The browser returned an empty video file.");
      if (renderedUrl) URL.revokeObjectURL(renderedUrl);
      const url = URL.createObjectURL(blob); setRenderedUrl(url);
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const a = document.createElement("a"); a.href = url; a.download = "xelvyq-edited-video." + ext; a.click();
      setNotice("Your browser-rendered video is ready. Check the downloaded " + ext.toUpperCase() + " file.");
      audioContext?.close();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Local video export failed.");
    } finally { setRendering(false); }
  }

  const tabs = [
    { id: "editor", label: "Video editor", icon: Film },
    { id: "references", label: "Characters & styles", icon: Users },
    { id: "ads", label: "Ad maker", icon: Clapperboard },
    { id: "audio", label: "Voice & audio", icon: AudioLines },
    { id: "workspace", label: "Workspace", icon: FolderOpen },
  ];

  return <section className="xs-suite">
    <div className="xs-intro"><div className="xs-eyebrow"><Sparkles size={13}/> CREATIVE STUDIO EXPANSION</div><h2>Make the whole thing <em>here.</em></h2><p>Assemble clips, keep visual references, plan campaigns and preview voiceovers in one workspace.</p></div>
    <nav className="xs-tabs" aria-label="Creative tools">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={mode === id ? "active" : ""} onClick={() => setMode(id)}><Icon size={15}/><span>{label}</span></button>)}</nav>

    {mode === "editor" && <div className="xs-grid">
      <section className="xs-panel xs-editor-panel">
        <div className="xs-panel-head"><div><b><Scissors size={15}/> Video timeline</b><small>Local, browser-based rough cut</small></div><label className="xs-upload"><Upload size={14}/> Add clips<input type="file" accept="video/*" multiple onChange={(e) => addVideos(e.target.files)}/></label></div>
        {selectedAsset ? <><div className="xs-preview"><video ref={videoRef} src={selectedAsset.url} controls playsInline onLoadedMetadata={(e) => updateDuration(selectedAsset.id, e.currentTarget.duration)}/><div className="xs-overlay-preview">{overlay}</div></div><div className="xs-clip-name">{selectedAsset.name}</div><div className="xs-trim"><label>Trim in <b>{inPoint.toFixed(1)}s</b><input type="range" min="0" max={Math.max(1, selectedAsset.duration || 60)} step=".1" value={Math.min(inPoint, Math.max(0, (selectedAsset.duration || 60) - .1))} onChange={(e) => setInPoint(Number(e.target.value))}/></label><label>Trim out <b>{outPoint.toFixed(1)}s</b><input type="range" min={Math.max(.1, inPoint + .1)} max={Math.max(1, selectedAsset.duration || 60)} step=".1" value={Math.min(outPoint, Math.max(inPoint + .1, selectedAsset.duration || 60))} onChange={(e) => setOutPoint(Number(e.target.value))}/></label></div></> : <div className="xs-empty"><Film size={28}/><b>Your edit starts with a clip</b><span>Upload video files to preview and trim a selected clip.</span></div>}
        <div className="xs-timeline"><div className="xs-timeline-label">VIDEO TRACK</div>{assets.length ? assets.map((a) => <div key={a.id} className={"xs-track " + (selected === a.id ? "chosen" : "")}><button onClick={() => { setSelected(a.id); setInPoint(0); setOutPoint(a.duration || 10); }}>{a.name}<small>{a.duration ? `${a.duration.toFixed(1)}s` : "Loading duration"}</small></button><button className="xs-icon-btn" aria-label={"Remove " + a.name} onClick={() => removeAsset(a.id)}><Trash2 size={13}/></button></div>) : <span className="xs-muted">No clips yet</span>}</div>
      </section>
      <section className="xs-panel">
        <div className="xs-panel-head"><div><b><WandSparkles size={15}/> Titles & captions</b><small>Preview overlays and prepare subtitle text</small></div></div>
        <label className="xs-label">ON-SCREEN TITLE<input value={overlay} onChange={(e) => setOverlay(e.target.value)} placeholder="Add a title overlay"/></label>
        <label className="xs-label">SUBTITLE / CAPTION TEXT<textarea rows={5} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Paste your subtitle lines here. Use line breaks to separate captions."/></label>
        <div className="xs-notice">{notice}</div>
        <div className="xs-render-actions"><button className="xs-primary" onClick={() => void renderVideo()} disabled={!assets.length || rendering}><Film size={15}/> {rendering ? "Rendering video…" : "Render & download video"}</button><button className="xs-secondary" onClick={exportEdit} disabled={!assets.length}><Download size={14}/> Export project JSON</button></div>
        {renderedUrl && <div className="xs-render-preview"><b>Last local render</b><video src={renderedUrl} controls playsInline/></div>}
        <p className="xs-footnote">Local export records a browser-rendered 720p video (WebM where supported) with your title, first caption line and optional audio track. Keep clips short; browser memory and codec support vary.</p>
      </section>
    </div>}

    {mode === "references" && <div className="xs-panel">
      <div className="xs-panel-head"><div><b><Users size={15}/> Character & style library</b><small>Keep approved visual references together for future prompts</small></div><label className="xs-upload"><Plus size={14}/> Add reference<input type="file" accept="image/*" onChange={(e) => addReference(e.target.files?.[0])}/></label></div>
      <div className="xs-ref-form"><label className="xs-label">REFERENCE NAME<input value={refName} onChange={(e) => setRefName(e.target.value)} placeholder="e.g. Main character — red jacket"/></label><label className="xs-label">CONTINUITY NOTES<input value={refNotes} onChange={(e) => setRefNotes(e.target.value)} placeholder="Keep hairstyle, outfit, palette and proportions consistent"/></label></div>
      {refs.length ? <div className="xs-ref-grid">{refs.map((r) => <article className="xs-ref-card" key={r.id}><img src={r.url} alt={r.name}/><div><b>{r.name}</b><p>{r.notes || "No continuity notes added."}</p><button onClick={() => { URL.revokeObjectURL(r.url); setRefs((old) => old.filter((x) => x.id !== r.id)); }}>Remove</button></div></article>)}</div> : <div className="xs-empty"><ImagePlus size={28}/><b>No visual references saved in this session</b><span>Add a character, product, costume or style reference image.</span></div>}
      <p className="xs-footnote">References currently stay in this browser session. They are not uploaded to cloud storage or automatically injected into generation requests.</p>
    </div>}

    {mode === "ads" && <div className="xs-grid">
      <section className="xs-panel"><div className="xs-panel-head"><div><b><Clapperboard size={15}/> Campaign brief</b><small>Create a practical ad concept and short script</small></div></div>
        <label className="xs-label">PRODUCT OR SERVICE<input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="What are you advertising?"/></label>
        <label className="xs-label">TARGET AUDIENCE<input value={audience} onChange={(e) => setAudience(e.target.value)}/></label>
        <label className="xs-label">PLATFORM<select value={platform} onChange={(e) => setPlatform(e.target.value)}><option>Instagram Reels</option><option>TikTok</option><option>YouTube Shorts</option><option>YouTube</option><option>Facebook</option><option>LinkedIn</option></select></label>
        <label className="xs-label">CREATIVE TONE<select value={campaignTone} onChange={(e) => setCampaignTone(e.target.value)}><option>Premium and cinematic</option><option>Bold and energetic</option><option>Warm and human</option><option>Minimal and elegant</option><option>Playful and modern</option></select></label>
        <button className="xs-primary" onClick={createAd}><WandSparkles size={15}/> Build ad concept</button>
      </section>
      <section className="xs-panel"><div className="xs-panel-head"><div><b>Campaign output</b><small>Hooks, 15-second structure, caption and production notes</small></div></div>{adResult ? <><pre className="xs-output">{adResult}</pre><button className="xs-secondary" onClick={() => saveBlob("xelvyq-ad-campaign.txt", adResult, "text/plain")}><Download size={14}/> Download campaign</button></> : <div className="xs-empty"><Sparkles size={28}/><b>Your campaign brief will appear here</b><span>Fill in the campaign details and build a first creative direction.</span></div>}</section>
    </div>}

    {mode === "audio" && <div className="xs-grid">
      <section className="xs-panel"><div className="xs-panel-head"><div><b><Mic2 size={15}/> Voiceover preview</b><small>Uses speech voices available in your browser/device</small></div></div>
        <label className="xs-label">SCRIPT<textarea rows={7} value={voiceText} onChange={(e) => setVoiceText(e.target.value)}/></label>
        <label className="xs-label">SPEAKING RATE <b>{voiceRate.toFixed(1)}×</b><input type="range" min=".7" max="1.3" step=".1" value={voiceRate} onChange={(e) => setVoiceRate(Number(e.target.value))}/></label>
        <div className="xs-button-row"><button className="xs-primary" onClick={speak}><Play size={14}/> Preview voice</button><button className="xs-secondary" onClick={() => { window.speechSynthesis?.cancel(); setNotice("Voice preview stopped."); }}><Pause size={14}/> Stop</button></div>
        <p className="xs-footnote">This is device speech synthesis for preview only. It does not create a downloadable studio-quality voice file.</p>
      </section>
      <section className="xs-panel"><div className="xs-panel-head"><div><b><AudioLines size={15}/> Music & sound track</b><small>Preview a licensed or original audio file you provide</small></div></div>
        <label className="xs-upload xs-audio-upload"><Upload size={14}/> Add audio file<input type="file" accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (audioUrl) URL.revokeObjectURL(audioUrl); setAudioUrl(URL.createObjectURL(f)); setAudioName(f.name); }}/></label>
        {audioUrl ? <><p className="xs-file-name">{audioName}</p><audio controls src={audioUrl}/><button className="xs-secondary" onClick={() => { URL.revokeObjectURL(audioUrl); setAudioUrl(""); setAudioName(""); }}>Remove audio</button></> : <div className="xs-empty"><AudioLines size={28}/><b>No audio track selected</b><span>Upload an audio file to preview it alongside your edit workflow.</span></div>}
        <p className="xs-footnote">Use music and effects that you own or are licensed to use. Audio can be mixed into a local browser render when the browser supports it.</p>
      </section>
    </div>}

    {mode === "workspace" && <div className="xs-panel"><div className="xs-panel-head"><div><b><FolderOpen size={15}/> Your creative workspace</b><small>Continue projects in your cloud library</small></div></div><div className="xs-workspace-card"><FolderOpen size={28}/><div><b>Project Library</b><p>Save AI Director packs and generated assets with your account, then return to your project collection.</p><a href="/projects">Open my projects ↗</a></div></div><div className="xs-workspace-card"><Film size={28}/><div><b>Current editor session</b><p>{assets.length} video clip(s), {refs.length} visual reference(s), {audioName ? "1 audio track" : "no audio track"} loaded in this browser session.</p><button onClick={() => { setMode("editor"); setNotice("Your current editor session is still loaded."); }}>Return to editor</button></div></div></div>}
  </section>;
}
