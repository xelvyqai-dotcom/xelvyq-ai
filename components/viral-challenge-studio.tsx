"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Download, ImagePlus, Link2, RefreshCw, Share2, Sparkles, WandSparkles } from "lucide-react";
import "./viral-challenge-studio.css";

type Challenge = { id: string; name: string; category: string; hook: string; direction: string; prompt: string; caption: string; tags: string[]; accent: string };
const challenges: Challenge[] = [
  { id: "future-self", name: "Meet Your Future Self", category: "Transformation", hook: "What does your next chapter look like?", direction: "Create a cinematic split-screen reveal: present-day you on one side, an aspirational future version on the other. Keep facial identity recognizable and the result respectful and believable.", prompt: "Create a photorealistic cinematic transformation of the person in the reference image into an aspirational future version. Preserve recognizable facial identity, natural proportions and realistic skin texture. Show a tasteful before-and-after reveal, premium lighting, subtle camera movement, elegant color grade, vertical 9:16 composition. Avoid changing age dramatically, facial distortion, extra fingers, text artifacts or unrealistic anatomy.", caption: "I met the version of me I'm working towards. Your turn — show us your future self. ✨", tags: ["FutureSelf", "MyNextChapter", "XELVYQAI"], accent: "violet" },
  { id: "cinema-trailer", name: "Your Life as a Movie", category: "Cinematic", hook: "If your life had a movie trailer…", direction: "Turn an everyday moment into a dramatic movie-trailer sequence with an establishing shot, a close-up and a final hero frame.", prompt: "Turn the subject and setting in the reference into a premium cinematic movie-trailer moment. Preserve the subject's identity and the scene's core details. Add dramatic but natural lighting, atmospheric depth, a slow push-in camera move, filmic contrast and subtle motion. Compose for vertical 9:16 social video. No fake logos, no unreadable text, no identity changes, no visual glitches.", caption: "My life, directed like a movie. 🎬 Now make your trailer and tag someone who should be in the cast.", tags: ["LifeAsAMovie", "CinematicAI", "XELVYQAI"], accent: "blue" },
  { id: "dream-world", name: "Step Into a Dream World", category: "Fantasy", hook: "Choose a world you wish existed.", direction: "Place the subject inside a beautiful imaginative world while keeping the person recognizable and the scene coherent.", prompt: "Place the person from the reference image into an original, breathtaking dream world of the user's choosing. Maintain recognizable identity, natural anatomy and believable interaction with the environment. Rich cinematic atmosphere, detailed world design, physically plausible lighting and gentle camera movement. Vertical 9:16 framing. Avoid copyrighted characters, logos, distorted faces, extra limbs and text artifacts.", caption: "I escaped into a different world for a moment. 🌌 Which world would you choose?", tags: ["DreamWorld", "AIImagination", "XELVYQAI"], accent: "pink" },
  { id: "style-shift", name: "One Photo, Three Styles", category: "Style", hook: "Same you. Three completely different vibes.", direction: "Create three consistent variations of the same portrait: editorial, streetwear and futuristic minimal.", prompt: "Create a polished three-look visual transformation using the reference person. Keep their face and identity consistent in every look. Show three distinct original styling directions: high-fashion editorial, contemporary streetwear and futuristic minimal. Premium studio photography, realistic fabric and lighting, clean transitions, vertical 9:16 layout. No brand logos, face swaps, anatomy errors or unreadable text.", caption: "One photo. Three different energies. Which look wins — 1, 2 or 3? 👀", tags: ["StyleShift", "ThreeLooks", "XELVYQAI"], accent: "gold" },
  { id: "mini-world", name: "Tiny World, Big Story", category: "Creative", hook: "Make an ordinary object feel extraordinary.", direction: "Turn a personal object, pet or everyday scene into a miniature cinematic world with scale and detail.", prompt: "Transform the supplied subject or everyday object into the centerpiece of an imaginative miniature world. Preserve the subject's defining features. Use macro cinematography, convincing scale, tactile textures, miniature environmental details, soft directional lighting and a playful but premium visual story. Vertical 9:16 composition. Avoid warped geometry, clutter, logos and text artifacts.", caption: "A tiny world hiding in an ordinary moment. 🌍 What should I transform next?", tags: ["TinyWorld", "CreativeAI", "XELVYQAI"], accent: "green" },
  { id: "glow-up", name: "The Cinematic Glow-Up", category: "Transformation", hook: "A glow-up, but make it cinematic.", direction: "Build a confident, polished transformation with a tasteful reveal, natural movement and editorial lighting.", prompt: "Create a tasteful cinematic glow-up of the person in the reference photo. Preserve their recognizable identity and natural features. Use premium editorial lighting, confident styling, subtle camera movement and a satisfying before-and-after reveal. Keep the result realistic, positive and respectful. Vertical 9:16 social-video composition. No extreme body changes, skin-lightening, identity alteration, distortion or text artifacts.", caption: "A little cinematic energy changes everything. ✨ Your turn — make your glow-up.", tags: ["CinematicGlowUp", "GlowUpChallenge", "XELVYQAI"], accent: "orange" }
];

export default function ViralChallengeStudio() {
  const [selectedId, setSelectedId] = useState("future-self");
  const [idea, setIdea] = useState("");
  const [preview, setPreview] = useState("");
  const [copied, setCopied] = useState("");
  const selected = challenges.find(item => item.id === selectedId) || challenges[0];
  const prompt = useMemo(() => selected.prompt + (idea.trim() ? " Personal twist: " + idea.trim() + "." : ""), [selected, idea]);
  const challengeUrl = typeof window !== "undefined" ? window.location.origin + "/studio?challenge=" + selected.id : "";

  useEffect(() => {
    const incoming = new URLSearchParams(window.location.search).get("challenge");
    if (incoming && challenges.some(item => item.id === incoming)) setSelectedId(incoming);
  }, []);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function setImage(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopied(label); window.setTimeout(() => setCopied(""), 1800); }
    catch { setCopied("Clipboard unavailable"); }
  }

  async function share() {
    const text = selected.caption + "\n\nJoin this XELVYQ AI challenge: " + challengeUrl;
    if (navigator.share) {
      try { await navigator.share({ title: "XELVYQ AI — " + selected.name, text, url: challengeUrl }); }
      catch { /* User cancelled the native share sheet. */ }
    } else await copy(text, "Share text copied");
  }

  function downloadPrompt() {
    const blob = new Blob([selected.name + "\n\n" + selected.direction + "\n\nAI PROMPT\n" + prompt + "\n\nCAPTION\n" + selected.caption + "\n\nHASHTAGS\n" + selected.tags.map(tag => "#" + tag).join(" ")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "xelvyq-ai-" + selected.id + "-challenge.txt"; a.click(); URL.revokeObjectURL(url);
  }

  return <section className="vc-studio">
    <div className="vc-hero"><span><Sparkles size={14}/> XELVYQ CREATOR CHALLENGES</span><h2>Make it. <em>Remix it.</em> Share it.</h2><p>Pick a creative challenge, add your twist and share the prompt with your friends.</p></div>
    <div className="vc-layout">
      <div className="vc-library">
        <div className="vc-section-title"><div><b>Choose your challenge</b><small>Six ready-to-create concepts</small></div><span>FEATURED</span></div>
        <div className="vc-grid">{challenges.map(item => <button key={item.id} className={"vc-card " + (selectedId === item.id ? "active " : "") + item.accent} onClick={() => setSelectedId(item.id)}>
          <span className="vc-card-icon"><Sparkles size={19}/></span><small>{item.category}</small><b>{item.name}</b><span className="vc-hook">{item.hook}</span><span className="vc-card-action">{selectedId === item.id ? "Selected" : "Use challenge"} ↗</span>
        </button>)}</div>
      </div>
      <div className="vc-builder">
        <div className="vc-section-title"><div><b>Your challenge</b><small>Customize the idea before sharing</small></div><span>01 / CREATE</span></div>
        <div className="vc-selected"><div className="vc-selected-art"><div className="vc-orbit"/><Sparkles size={34}/><span>AI CHALLENGE</span></div><div><small>{selected.category.toUpperCase()}</small><h3>{selected.name}</h3><p>{selected.direction}</p></div></div>
        <label className="vc-label">ADD YOUR PERSONAL TWIST <span>OPTIONAL</span><textarea value={idea} onChange={e => setIdea(e.target.value)} placeholder="Example: Make it look like a luxury fashion campaign at sunset…" rows={3}/></label>
        <label className="vc-upload">{preview ? <img src={preview} alt="Your selected reference" /> : <ImagePlus size={19}/>}<span><b>{preview ? "Reference image added" : "Add a reference photo"}</b><small>Optional · preview stays on this device</small></span><input type="file" accept="image/*" onChange={e => setImage(e.target.files?.[0])}/></label>
        <div className="vc-prompt"><div><b><WandSparkles size={15}/> Ready-to-use AI prompt</b><button onClick={() => void copy(prompt, "Prompt copied")}><Copy size={13}/> {copied === "Prompt copied" ? "Copied" : "Copy"}</button></div><p>{prompt}</p></div>
        <div className="vc-caption"><b>Share caption</b><p>{selected.caption}</p><div>{selected.tags.map(tag => <span key={tag}>#{tag}</span>)}</div><button onClick={() => void copy(selected.caption + "\n\n" + selected.tags.map(tag => "#" + tag).join(" "), "Caption copied")}><Copy size={13}/> {copied === "Caption copied" ? "Copied" : "Copy caption"}</button></div>
        <div className="vc-actions"><button className="vc-primary" onClick={() => void share()}><Share2 size={15}/> Share challenge</button><button onClick={downloadPrompt}><Download size={15}/> Save prompt</button><button onClick={() => { setIdea(""); setPreview(old => { if (old) URL.revokeObjectURL(old); return ""; }); setSelectedId("future-self"); }}><RefreshCw size={14}/> Reset</button></div>
        <div className="vc-remix"><Link2 size={16}/><div><b>Invite friends to remix</b><p>Share a link that opens this challenge inside XELVYQ AI. Friends can add their own twist and create their version.</p></div><button onClick={() => void copy(challengeUrl, "Challenge link copied")}>{copied === "Challenge link copied" ? "Copied" : "Copy link"}</button></div>
        <p className="vc-note">This first version creates prompts, captions and share links. It does not render the finished AI video or upload your reference photo. Connect a supported generation provider to add one-tap rendering later.</p>
      </div>
    </div>
  </section>;
}
