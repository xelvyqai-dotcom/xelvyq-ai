"use client";

import { useEffect, useState } from "react";
import { Clapperboard, Download, Copy, LoaderCircle, Plus, Trash2, LockKeyhole, Film, Sparkles, CheckCircle2 } from "lucide-react";
import SaveProjectButton from "./save-project-button";

type Shot = { title: string; timecode: string; duration: string; action: string; camera: string; lighting: string; audio: string; prompt: string; negativePrompt: string };
type FilmPlan = { title: string; logline: string; continuityBible: string; shots: Shot[]; editNotes: string[] };
const looks = ["Cinematic realism", "Luxury commercial", "Sci-fi realism", "Documentary", "Anime-inspired"];
const ratios = ["16:9", "9:16", "1:1"];

export type SavedDirectorProject = { brief?: string; style?: string; ratio?: string; seconds?: string; continuity?: string; references?: string; plan?: FilmPlan };\n\nexport default function AIDirectorMultishot({ initialProject = null }: { initialProject?: SavedDirectorProject | null }) {
  const [brief, setBrief] = useState("");
  const [style, setStyle] = useState(looks[0]);
  const [ratio, setRatio] = useState("16:9");
  const [seconds, setSeconds] = useState("30");
  const [shotCount, setShotCount] = useState("6");
  const [continuity, setContinuity] = useState("Keep the same lead character, face, hairstyle, outfit, age, props and color palette in every shot. Do not redesign the character between shots.");
  const [references, setReferences] = useState("");
  const [plan, setPlan] = useState<FilmPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!initialProject) return;
    setBrief(typeof initialProject.brief === "string" ? initialProject.brief : "");
    if (typeof initialProject.style === "string" && looks.includes(initialProject.style)) setStyle(initialProject.style);
    if (typeof initialProject.ratio === "string" && ratios.includes(initialProject.ratio)) setRatio(initialProject.ratio);
    if (typeof initialProject.seconds === "string" && ["15", "30", "45", "60", "90"].includes(initialProject.seconds)) setSeconds(initialProject.seconds);
    if (typeof initialProject.continuity === "string") setContinuity(initialProject.continuity);
    if (typeof initialProject.references === "string") setReferences(initialProject.references);
    if (initialProject.plan && Array.isArray(initialProject.plan.shots)) setPlan(initialProject.plan);
  }, [initialProject]);

  const totalSeconds = Number(seconds);

  async function generate() {
    if (!brief.trim()) { setError("Describe the film or story first."); return; }
    setBusy(true); setError(""); setNotice(""); setPlan(null);
    const prompt = `You are XELVYQ AI Director 2.0, an expert film director and AI video-production planner. Return ONLY valid JSON, no markdown fences, matching this schema exactly:
{"title":"string","logline":"string","continuityBible":"string","shots":[{"title":"string","timecode":"00:00-00:05","duration":"5s","action":"specific visible action and environment","camera":"shot size, lens feel, camera movement and framing","lighting":"motivated lighting and color","audio":"dialogue, voiceover, ambience, music and SFX cues","prompt":"a complete standalone text-to-video prompt, include subject, action, setting, camera, lighting, style, aspect ratio and continuity details","negativePrompt":"concise exclusions"}],"editNotes":["string"]}
Create exactly ${shotCount} sequential shots whose durations add up to ${totalSeconds} seconds. Timecodes must cover the full runtime without gaps or overlaps. Give each shot a distinct visual purpose and a standalone generation prompt. Preserve continuity using the continuity bible. Avoid copyrighted characters, celebrity likenesses, and unverified factual claims. Do not claim that video files have been rendered.
BRIEF: ${brief.trim()}
VISUAL STYLE: ${style}
ASPECT RATIO: ${ratio}
TOTAL RUNTIME: ${totalSeconds} seconds
CHARACTER / STYLE CONTINUITY RULE: ${continuity}
REFERENCE NOTES (text only): ${references || "No references supplied."}
Return practical, production-ready detail.`;
    try {
      const body = new FormData();
      body.append("messages", JSON.stringify([{ role: "user", content: prompt }]));
      body.append("research", "false"); body.append("responseStyle", "Detailed"); body.append("language", "English");
      const response = await fetch("/api/chat", { method: "POST", body });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "AI Director could not create the shot plan."); }
      if (!response.body) throw new Error("Streaming is not supported in this browser.");
      const reader = response.body.getReader(); const decoder = new TextDecoder();
      let buffer = ""; let output = "";
      const consume = (event: string) => {
        const raw = event.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).join("\n");
        if (!raw || raw === "[DONE]") return;
        try { const chunk = JSON.parse(raw); output += chunk?.candidates?.[0]?.content?.parts?.map((part: {text?: string}) => part.text || "").join("") || ""; }
        catch { /* wait for complete SSE frame */ }
      };
      while (true) { const { value, done } = await reader.read(); if (done) break; buffer += decoder.decode(value, {stream:true}).replace(/\r\n/g,"\n").replace(/\r/g,"\n"); const events = buffer.split("\n\n"); buffer = events.pop() || ""; events.forEach(consume); }
      buffer += decoder.decode(); if (buffer.trim()) consume(buffer);
      const clean = output.trim().replace(/^\`\`\`(?:json)?\s*/i,"").replace(/\s*\`\`\`$/,"");
      const parsed = JSON.parse(clean) as FilmPlan;
      if (!parsed.title || !Array.isArray(parsed.shots) || !parsed.shots.length) throw new Error("The response did not contain a valid shot list. Try a shorter brief.");
      setPlan(parsed);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong while planning the film."); }
    finally { setBusy(false); }
  }

  function updateShot(index: number, key: keyof Shot, value: string) {
    setPlan(old => old ? ({ ...old, shots: old.shots.map((shot, i) => i === index ? { ...shot, [key]: value } : shot) }) : old);
  }
  function addShot() {
    setPlan(old => old ? ({ ...old, shots: [...old.shots, { title: "New shot", timecode: "", duration: "", action: "", camera: "", lighting: "", audio: "", prompt: "", negativePrompt: "" }] }) : old);
  }
  function removeShot(index: number) { setPlan(old => old ? ({ ...old, shots: old.shots.filter((_, i) => i !== index) }) : old); }
  function copy(text: string) { void navigator.clipboard?.writeText(text).then(() => setNotice("Copied to clipboard.")).catch(() => setNotice("Clipboard access is unavailable in this browser.")); }
  function exportPlan() {
    if (!plan) return;
    const blob = new Blob([JSON.stringify({ product: "XELVYQ AI Director 2.0", brief, style, ratio, runtimeSeconds: totalSeconds, continuity, references, ...plan }, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "xelvyq-ai-multishot-film-plan.json"; a.click(); URL.revokeObjectURL(url);
  }

  return <section className="studio-workgrid" style={{display:"grid", marginBottom:22}}>
    <section className="studio-form-panel">
      <div className="studio-panel-title"><span><Clapperboard size={17}/></span><div><b>AI Director 2.0</b><small>Build a complete multi-shot production plan.</small></div></div>
      <label className="studio-label" htmlFor="director2-brief">FILM IDEA / CREATIVE BRIEF</label>
      <textarea id="director2-brief" className="studio-idea" value={brief} onChange={e=>setBrief(e.target.value)} placeholder="Example: A premium launch film introducing a next-generation creative AI platform. Follow one creator from a blank screen to a cinematic world..." rows={6}/>
      <div className="studio-field-grid">
        <label><span className="studio-label">VISUAL STYLE</span><span className="studio-select-wrap"><select value={style} onChange={e=>setStyle(e.target.value)}>{looks.map(x=><option key={x}>{x}</option>)}</select></span></label>
        <label><span className="studio-label">ASPECT RATIO</span><span className="studio-select-wrap"><select value={ratio} onChange={e=>setRatio(e.target.value)}>{ratios.map(x=><option key={x}>{x}</option>)}</select></span></label>
        <label><span className="studio-label">RUNTIME</span><span className="studio-select-wrap"><select value={seconds} onChange={e=>setSeconds(e.target.value)}>{["15","30","45","60","90"].map(x=><option key={x} value={x}>{x} seconds</option>)}</select></span></label>
        <label><span className="studio-label">NUMBER OF SHOTS</span><span className="studio-select-wrap"><select value={shotCount} onChange={e=>setShotCount(e.target.value)}>{["4","5","6","8","10","12"].map(x=><option key={x} value={x}>{x} shots</option>)}</select></span></label>
      </div>
      <label className="studio-label" htmlFor="director2-continuity">CHARACTER / STYLE LOCK</label>
      <textarea id="director2-continuity" className="studio-idea" rows={3} value={continuity} onChange={e=>setContinuity(e.target.value)}/>
      <label className="studio-label" htmlFor="director2-references">REFERENCE NOTES <span className="studio-optional">OPTIONAL</span></label>
      <input id="director2-references" className="studio-input" value={references} onChange={e=>setReferences(e.target.value)} placeholder="Describe approved character, wardrobe, product or location references"/>
      {error && <p className="studio-error" role="alert">{error}</p>}
      <button className="studio-generate" onClick={()=>void generate()} disabled={busy}>{busy ? <><LoaderCircle className="studio-spin" size={17}/> Directing your film…</> : <><Sparkles size={17}/> Generate multi-shot film plan <span>↗</span></>}</button>
      <div className="studio-free-note"><CheckCircle2 size={13}/> Planning uses your existing XELVYQ AI assistant. No paid video render is started.</div>
    </section>
    <section className="studio-output-panel">
      <div className="studio-output-head"><div><span className="studio-output-icon"><Film size={17}/></span><div><b>Shot-by-shot director board</b><small>{plan ? plan.shots.length + " editable shots" : "Your production plan appears here"}</small></div></div>{plan && <><button className="studio-download" onClick={exportPlan}><Download size={14}/> Export JSON</button><SaveProjectButton title={plan.title} kind="director" content={{brief,style,ratio,seconds,continuity,references,plan}}/></>}</div>
      {!plan && <div className="studio-empty"><div className="studio-empty-art"><div className="studio-frame"><Clapperboard size={24}/></div></div><b>One idea. Every shot directed.</b><p>Generate a structured film plan with timecodes, camera direction, continuity rules, audio cues and standalone generation prompts.</p></div>}
      {plan && <div className="studio-result">
        <div className="studio-result-banner"><CheckCircle2 size={14}/> DIRECTOR BOARD READY <span>{plan.shots.length} shots</span></div>
        <h2 style={{color:"#f4efff",fontSize:20,margin:"16px 0 6px"}}>{plan.title}</h2><p style={{color:"#a6a0b6",fontSize:12}}>{plan.logline}</p>
        <div style={{border:"1px solid #393047",background:"#171321",padding:12,borderRadius:9,margin:"14px 0"}}><b style={{fontSize:11,color:"#d8c9ff"}}><LockKeyhole size={13} style={{display:"inline",verticalAlign:"middle"}}/> CONTINUITY BIBLE</b><p style={{fontSize:11,lineHeight:1.6,color:"#c4bfd0"}}>{plan.continuityBible}</p></div>
        {plan.shots.map((shot,i)=><article key={i} style={{border:"1px solid #303541",background:"#10121a",borderRadius:10,padding:12,margin:"10px 0"}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",marginBottom:10}}><b style={{fontSize:12,color:"#eee8fa"}}>SHOT {String(i+1).padStart(2,"0")} · {shot.timecode}</b><div style={{display:"flex",gap:7,flexWrap:"wrap"}}><button className="studio-download" onClick={()=>copy(shot.prompt)}><Copy size={12}/> Copy prompt</button><button className="studio-download" onClick={()=>window.location.assign("/studio?tab=video&ratio="+encodeURIComponent(ratio)+"&prompt="+encodeURIComponent(shot.prompt))}><Film size={12}/> Generate this shot</button></div></div>
          <input aria-label={"Shot "+(i+1)+" title"} className="studio-input" value={shot.title} onChange={e=>updateShot(i,"title",e.target.value)}/>
          <p style={{fontSize:11,color:"#c4bdd2",lineHeight:1.5}}>{shot.duration} · {shot.action}</p>
          <details style={{fontSize:11,color:"#aaa3b8"}}><summary style={{cursor:"pointer",padding:"7px 0"}}>Camera, lighting & audio direction</summary><p><b>Camera:</b> {shot.camera}</p><p><b>Lighting:</b> {shot.lighting}</p><p><b>Audio:</b> {shot.audio}</p></details>
          <label className="studio-label">GENERATION PROMPT</label><textarea className="studio-idea" rows={5} value={shot.prompt} onChange={e=>updateShot(i,"prompt",e.target.value)}/>
          <label className="studio-label">NEGATIVE PROMPT</label><input className="studio-input" value={shot.negativePrompt} onChange={e=>updateShot(i,"negativePrompt",e.target.value)}/>
          <button className="studio-download" style={{marginTop:8}} onClick={()=>removeShot(i)}><Trash2 size={12}/> Remove shot</button>
        </article>)}
        <button className="studio-download" onClick={addShot}><Plus size={13}/> Add shot</button>
        <h3 style={{fontSize:12,color:"#d8c9ff",marginTop:16}}>EDITING NOTES</h3>{plan.editNotes.map((note,i)=><p key={i} style={{fontSize:11,color:"#aaa3b8"}}>• {note}</p>)}
      </div>}
      {notice && <p className="studio-free-note" role="status">{notice}</p>}
    </section>
  </section>;
}
