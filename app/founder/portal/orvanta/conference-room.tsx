"use client";

import { useEffect, useState } from "react";
import { CalendarDays, MessageSquareText, Mic2, Plus, Save, Users, X } from "lucide-react";

type Executive = { id: string; name: string; scope: string; voice: "female" | "male" };
type Entry = { id: string; kind: "discussion" | "note" | "decision" | "action"; text: string; author: string; createdAt: string };
type Meeting = { id: string; title: string; topic: string; date: string; attendees: string[]; agenda: string; entries: Entry[] };
const executives: Executive[] = [
  {id:"ceo",name:"Founder / CEO",scope:"Chair · final decisions",voice:"male"},
  {id:"cto",name:"AI CTO",scope:"Technology & product",voice:"male"},
  {id:"cmo",name:"AI CMO",scope:"Marketing & growth",voice:"female"},
  {id:"cfo",name:"AI CFO",scope:"Finance & commercial",voice:"male"},
  {id:"coo",name:"AI COO",scope:"Operations & delivery",voice:"female"},
  {id:"research",name:"AI Research Lead",scope:"Research & strategy",voice:"female"},
  {id:"customer",name:"Customer Success Lead",scope:"Sales & customers",voice:"female"},
  {id:"security",name:"Security & Governance Lead",scope:"Security & risk",voice:"male"},
  {id:"hr",name:"HR Executive",scope:"People strategy: hiring plans, role design, workforce capacity, onboarding, performance management, culture, retention, and people-policy risks",voice:"female"},
];
const panel: React.CSSProperties = {background:"rgba(255,255,255,.035)",border:"1px solid rgba(255,255,255,.1)",borderRadius:16,padding:18};
const muted: React.CSSProperties = {color:"#a6abc0"};
function speakExecutiveTurn(text: string, executiveId: string) {
  return new Promise<void>((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) { resolve(); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = executiveId === "cto" ? 0.96 : executiveId === "cfo" ? 0.92 : executiveId === "cmo" ? 1.02 : 0.98;
    utterance.pitch = executiveId === "cto" ? 0.88 : executiveId === "cfo" ? 0.82 : executiveId === "cmo" ? 1.12 : executiveId === "coo" ? 0.94 : 1;
    const voices = window.speechSynthesis.getVoices();
    const role = executives.find(item => item.id === executiveId);
    const genderVoice = role?.voice === "female" ? voices.find(voice => /female|woman|samantha|victoria|karen|zira|ava|jenny|aria/i.test(voice.name) && voice.lang.toLowerCase().startsWith("en")) : voices.find(voice => /male|man|daniel|david|alex|fred|guy/i.test(voice.name) && voice.lang.toLowerCase().startsWith("en"));
    const englishVoice = genderVoice || voices.find(voice => voice.lang.toLowerCase().startsWith("en-us")) || voices.find(voice => voice.lang.toLowerCase().startsWith("en"));
    if (englishVoice) utterance.voice = englishVoice;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}
async function askRoundtable(prompt: string) {
  const body = new FormData();
  body.append("messages",JSON.stringify([{role:"user",content:prompt}]));
  body.append("research","false"); body.append("responseStyle","Detailed"); body.append("language","English");
  const response = await fetch("/api/chat",{method:"POST",body});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||"The executive discussion could not be generated.");}
  if(!response.body)throw new Error("Streaming is unavailable.");
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer="",output="";
  while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true}).replace(/\r\n/g,"\n");const events=buffer.split("\n\n");buffer=events.pop()||"";for(const event of events){const line=event.split("\n").find(x=>x.startsWith("data:"));if(!line)continue;const raw=line.slice(5).trim();if(!raw||raw==="[DONE]")continue;try{const chunk=JSON.parse(raw);output+=chunk?.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text||"").join("")||"";}catch{}}}
  return output.trim();
}
export default function OrvantaConferenceRoom(){
  const [meetings,setMeetings]=useState<Meeting[]>([]);
  const [activeId,setActiveId]=useState("");
  const [title,setTitle]=useState("");
  const [topic,setTopic]=useState("");
  const [agenda,setAgenda]=useState("");
  const [date,setDate]=useState(new Date().toISOString().slice(0,16));
  const [attendees,setAttendees]=useState<string[]>(["ceo","cto","coo","hr"]);
  const [entryText,setEntryText]=useState("");
  const [founderReply,setFounderReply]=useState("");
  const [voiceInputStatus,setVoiceInputStatus]=useState("");
  const [replyBusy,setReplyBusy]=useState(false);
  const [entryKind,setEntryKind]=useState<Entry["kind"]>("note");
  const [busy,setBusy]=useState(false);
  const [currentSpeaker,setCurrentSpeaker]=useState("");
  const [voiceEnabled,setVoiceEnabled]=useState(true);
  const [audioUnlocked,setAudioUnlocked]=useState(false);
  const [voiceStatus,setVoiceStatus]=useState("");
  const [error,setError]=useState("");
  const [ready,setReady]=useState(false);
  useEffect(()=>{try{const raw=localStorage.getItem("xelvyq-orvanta-conference-v1");if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed.meetings)){setMeetings(parsed.meetings);setActiveId(parsed.meetings[0]?.id||"");}}}catch{}setReady(true);},[]);
  useEffect(()=>{if(ready)localStorage.setItem("xelvyq-orvanta-conference-v1",JSON.stringify({meetings}));},[meetings,ready]);
  const active=meetings.find(m=>m.id===activeId)||null;
  function createMeeting(e:React.FormEvent){e.preventDefault();if(!title.trim()||!topic.trim()||!attendees.length)return;const meeting:Meeting={id:crypto.randomUUID(),title:title.trim(),topic:topic.trim(),date,attendees,agenda:agenda.trim(),entries:[]};setMeetings(cur=>[meeting,...cur]);setActiveId(meeting.id);setTitle("");setTopic("");setAgenda("");setError("");}
  function addEntry(){if(!active||!entryText.trim())return;const entry:Entry={id:crypto.randomUUID(),kind:entryKind,text:entryText.trim(),author:"Founder / CEO",createdAt:new Date().toISOString()};setMeetings(cur=>cur.map(m=>m.id===active.id?{...m,entries:[...m.entries,entry]}:m));setEntryText("");}
  function startVoiceReply(){
    if(typeof window==="undefined"){return;}
    const SpeechRecognitionCtor=(window as unknown as {SpeechRecognition?:new()=>{lang:string;continuous:boolean;interimResults:boolean;onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void}}).SpeechRecognition || (window as unknown as {webkitSpeechRecognition?:new()=>{lang:string;continuous:boolean;interimResults:boolean;onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void}}).webkitSpeechRecognition;
    if(!SpeechRecognitionCtor){setVoiceInputStatus("Voice typing is not supported in this browser. Please type your reply.");return;}
    const recognition=new SpeechRecognitionCtor();recognition.lang="en-IN";recognition.continuous=false;recognition.interimResults=true;
    recognition.onresult=(event)=>{let text="";for(let i=0;i<event.results.length;i++)text+=event.results[i][0]?.transcript||"";setFounderReply(text);};
    recognition.onerror=(event)=>setVoiceInputStatus("Microphone issue: "+event.error+". You can type your reply instead.");
    recognition.onend=()=>setVoiceInputStatus("Voice capture finished. Review your words, then send your reply.");
    setVoiceInputStatus("Listening… speak your reply now.");try{recognition.start();}catch{setVoiceInputStatus("Could not start microphone. Check browser microphone permission.");}
  }
  async function sendFounderReply(){
    if(!active||!founderReply.trim()||replyBusy)return;
    const meetingId=active.id;const message=founderReply.trim();setFounderReply("");setReplyBusy(true);setError("");
    const founderEntry:Entry={id:crypto.randomUUID(),kind:"discussion",text:message,author:"Founder / CEO · Your reply",createdAt:new Date().toISOString()};
    setMeetings(cur=>cur.map(m=>m.id===meetingId?{...m,entries:[...m.entries,founderEntry]}:m));
    const selected=active.attendees.map(id=>executives.find(x=>x.id===id)).filter((x):x is Executive=>x!==undefined&&x.id!=="ceo");
    const prior=active.entries.filter(e=>e.kind==="discussion").slice(-8).map(e=>e.author+": "+e.text).join("\n\n");
    try{
      for(const person of selected){
        setCurrentSpeaker(person.name+" is responding to you…");
        const prompt=`You are ${person.name} (${person.scope}), one member of a simulated XELVYQ AI executive boardroom. The Founder / CEO has just replied: ${message}. Respond directly to the founder, and where relevant challenge or build on another executive's position. Previous discussion:\n${prior}\n\nGive a concise, natural spoken reply of 45-75 words. Be respectful but candid. Ask one useful follow-up only if needed. Do not claim to be a real employee or to have performed real-world actions.`;
        const speech=await askRoundtable(prompt);if(!speech)continue;
        const entry:Entry={id:crypto.randomUUID(),kind:"discussion",text:speech,author:person.name+" · response to Founder",createdAt:new Date().toISOString()};
        setMeetings(cur=>cur.map(m=>m.id===meetingId?{...m,entries:[...m.entries,entry]}:m));
        if(voiceEnabled&&audioUnlocked){setVoiceStatus(person.name+" replying aloud…");await speakExecutiveTurn(speech,person.id);}
      }
    }catch(e){setError(e instanceof Error?e.message:"The executive replies could not be completed.");}
    finally{setReplyBusy(false);setCurrentSpeaker("");setVoiceStatus("");}
  }
  async function runRoundtable(){
    if(!active||busy)return;
    if(voiceEnabled&&!audioUnlocked){setError("On iPhone, tap Enable audio before starting the roundtable. This allows the browser to play the executives’ voices.");return;}
    setBusy(true);setError("");setCurrentSpeaker("Opening the meeting…");
    const meetingId=active.id;
    const selected=active.attendees.map(id=>executives.find(x=>x.id===id)).filter((x):x is Executive=>x!==undefined&&x.id!=="ceo");
    if(!selected.length){setError("Invite at least one AI executive perspective besides the chairperson.");setBusy(false);setCurrentSpeaker("");return;}
    const opening:Entry={id:crypto.randomUUID(),kind:"discussion",text:"The Founder / CEO has opened the meeting. The AI executive participants will now take turns, respond to the agenda and build on earlier contributions.",author:"Founder / CEO · Chair",createdAt:new Date().toISOString()};
    setMeetings(cur=>cur.map(m=>m.id===meetingId?{...m,entries:[...m.entries,opening]}:m));
    const transcript:string[]=[];
    try{
      for(let index=0;index<selected.length;index++){
        const person=selected[index];
        setCurrentSpeaker(person.name+" is speaking…");
        const priorDiscussion=transcript.join("\n\n").slice(-4800);
        const prompt="You are participating in a simulated executive boardroom for XELVYQ AI. Speak ONLY as "+person.name+" ("+person.scope+"). This is one turn in a turn-by-turn AI meeting, not a report.\nMeeting: "+active.title+"\nMain topic: "+active.topic+"\nAgenda: "+(active.agenda||"No agenda supplied.")+"\nOther invited perspectives: "+selected.filter(x=>x.id!==person.id).map(x=>x.name).join(", ")+"\n\nPrevious meeting contributions:\n"+(priorDiscussion||"You are the first executive to speak.")+"\n\nGive a natural spoken contribution of about 70-100 words. State your position, explain the reasoning, identify one risk or question, and where useful respond directly to an earlier executive. Be candid and constructive. Do not pretend to be a real employee or claim access to company data. Clearly label assumptions. End with one concise recommendation or question for the Founder / CEO.";
        const speech=await askRoundtable(prompt);
        if(!speech)throw new Error(person.name+" returned an empty contribution.");
        transcript.push(person.name+": "+speech);
        const entry:Entry={id:crypto.randomUUID(),kind:"discussion",text:speech,author:person.name+" · AI executive perspective",createdAt:new Date().toISOString()};
        setMeetings(cur=>cur.map(m=>m.id===meetingId?{...m,entries:[...m.entries,entry]}:m));
        if (voiceEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
          setVoiceStatus(person.name + " speaking aloud…");
          await speakExecutiveTurn(speech, person.id);
          setVoiceStatus("");
        }
      }
      setCurrentSpeaker("Meeting secretary is preparing the minutes…");
      const closingPrompt="You are the neutral meeting secretary for a simulated XELVYQ AI executive roundtable. Based only on the transcript below, write concise formal minutes with: key points of agreement, disagreements, proposed decision (clearly marked as proposed for Founder / CEO approval), action items with suggested role owners, and unresolved questions. Do not claim a decision was approved or an action was executed.\n\n"+transcript.join("\n\n").slice(-6500);
      const minutes=await askRoundtable(closingPrompt);
      if(minutes){const entry:Entry={id:crypto.randomUUID(),kind:"note",text:minutes,author:"AI Meeting Secretary · Draft minutes",createdAt:new Date().toISOString()};setMeetings(cur=>cur.map(m=>m.id===meetingId?{...m,entries:[...m.entries,entry]}:m));}
    }catch(e){setError((e instanceof Error?e.message:"The meeting was interrupted.")+" Completed contributions have been saved; press Start again to run a fresh session.");}
    finally{setBusy(false);setCurrentSpeaker("");setVoiceStatus("");}
  }
  return <section style={{...panel,marginTop:16}} id="orvanta-conference-room">
    <div style={{display:"flex",alignItems:"center",gap:9,color:"#c5a5ff",fontSize:10,letterSpacing:2,fontWeight:800}}><Users size={16}/> 02 / EXECUTIVE CONFERENCE ROOM</div>
    <h2 style={{fontSize:24,margin:"9px 0 5px"}}>ORVANTA Conference Room</h2>
    <p style={{...muted,fontSize:13,lineHeight:1.65,marginTop:0}}>Create leadership meetings, set an agenda, bring executive perspectives into the discussion, record decisions and track follow-ups.</p>
    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(250px,.85fr)",gap:14,alignItems:"start"}}>
      <form onSubmit={createMeeting} style={{...panel,padding:15}}>
        <div style={{fontSize:11,color:"#c5a5ff",fontWeight:800,letterSpacing:1}}>SCHEDULE / CREATE MEETING</div>
        <label style={{display:"block",fontSize:12,marginTop:13}}>Meeting title<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. XELVYQ AI weekly leadership review" style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label>
        <label style={{display:"block",fontSize:12,marginTop:11}}>Main topic<textarea required maxLength={700} rows={2} value={topic} onChange={e=>setTopic(e.target.value)} placeholder="What needs to be discussed or decided?" style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label>
        <label style={{display:"block",fontSize:12,marginTop:11}}>Date & time<input type="datetime-local" value={date} onChange={e=>setDate(e.target.value)} style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label>
        <label style={{display:"block",fontSize:12,marginTop:11}}>Agenda<textarea rows={3} maxLength={1800} value={agenda} onChange={e=>setAgenda(e.target.value)} placeholder="1. Progress\n2. Key blockers\n3. Decisions required" style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label>
        <div style={{fontSize:12,marginTop:12,marginBottom:7}}>Invite executive perspectives</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:7}}>{executives.map(person=><label key={person.id} style={{display:"flex",gap:7,alignItems:"flex-start",padding:8,border:"1px solid #343247",borderRadius:8,fontSize:11,color:"#e7e6f1"}}><input type="checkbox" checked={attendees.includes(person.id)} onChange={e=>setAttendees(cur=>e.target.checked?[...cur,person.id]:cur.filter(x=>x!==person.id))}/><span><b>{person.name}</b><span style={{display:"block",...muted,marginTop:3}}>{person.scope}</span></span></label>)}</div>
        <button type="submit" disabled={!attendees.length} style={{width:"100%",marginTop:14,padding:11,border:0,borderRadius:9,background:"#bba4ff",color:"#140d26",fontWeight:800,cursor:"pointer"}}><Plus size={14} style={{verticalAlign:"middle",marginRight:6}}/>Create conference</button>
      </form>
      <div style={{display:"grid",gap:12}}>
        <div style={{...panel,padding:15}}>
          <div style={{fontSize:11,color:"#c5a5ff",fontWeight:800,letterSpacing:1}}>MEETING ROOM DIRECTORY</div>
          {meetings.length===0?<p style={{...muted,fontSize:12,lineHeight:1.6}}>Your meeting room is ready. Create the first conference to begin.</p>:<div style={{display:"grid",gap:7,marginTop:10}}>{meetings.map(m=><button key={m.id} onClick={()=>{setActiveId(m.id);setError("");}} style={{textAlign:"left",padding:10,borderRadius:9,border:"1px solid "+(activeId===m.id?"#9b7be7":"#343247"),background:activeId===m.id?"rgba(151,116,255,.14)":"#0b1020",color:"white",cursor:"pointer"}}><b style={{fontSize:12}}>{m.title}</b><span style={{display:"block",fontSize:10,...muted,marginTop:5}}>{new Date(m.date).toLocaleString()} · {m.entries.length} records</span></button>)}</div>}
        </div>
        {active&&<div style={{...panel,padding:15}}>
          <div style={{display:"flex",gap:7,alignItems:"center",color:"#c5a5ff",fontSize:11,fontWeight:800}}><CalendarDays size={15}/> ACTIVE CONFERENCE</div>
          <h3 style={{fontSize:17,margin:"9px 0 5px"}}>{active.title}</h3>
          <p style={{...muted,fontSize:12,lineHeight:1.6,marginTop:0}}>{active.topic}</p>
          <div style={{fontSize:11,color:"#e4e1f0",marginTop:9}}>Participants: {active.attendees.map(id=>executives.find(x=>x.id===id)?.name).filter(Boolean).join(" · ")}</div>
          {active.agenda&&<div style={{whiteSpace:"pre-wrap",fontSize:11,lineHeight:1.6,color:"#c9c9d8",borderTop:"1px solid #38334a",paddingTop:10,marginTop:10}}><b>Agenda</b>{"\n"+active.agenda}</div>}
          <label style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"#e5e1f0",marginTop:12}}>
            <input type="checkbox" checked={voiceEnabled} onChange={e=>setVoiceEnabled(e.target.checked)} />
            Read each AI executive contribution aloud
          </label>
          {voiceEnabled&&<button type="button" onClick={()=>{if(typeof window==="undefined"||!("speechSynthesis" in window)){setVoiceStatus("This browser does not support speech playback.");return;}window.speechSynthesis.cancel();const test=new SpeechSynthesisUtterance("Audio is enabled. The AI executives will speak one at a time.");test.lang="en-US";test.volume=1;test.rate=0.95;test.onend=()=>{setAudioUnlocked(true);setVoiceStatus("Audio enabled. You can now start the roundtable.");};test.onerror=()=>{setAudioUnlocked(false);setVoiceStatus("Audio could not start. Check your iPhone volume and browser audio settings, then tap Enable audio again.");};setVoiceStatus("Enabling audio…");window.speechSynthesis.speak(test);}} style={{marginTop:9,padding:"9px 12px",border:"1px solid #8b70c4",borderRadius:9,background:audioUnlocked?"#202d2a":"#28203c",color:"#e9ddff",fontWeight:800,cursor:"pointer"}}>{audioUnlocked?"Audio enabled ✓":"Enable audio / Test speaker"}</button>}
          {voiceStatus&&<p aria-live="polite" style={{fontSize:11,color:"#c5a5ff",margin:"8px 0 0"}}>{voiceStatus}</p>}
          <div style={{display:"flex",gap:8}}>
          <button onClick={runRoundtable} disabled={busy} style={{width:"100%",marginTop:13,padding:11,border:"1px solid #8b70c4",borderRadius:9,background:"#28203c",color:"#e9ddff",fontWeight:800,cursor:busy?"wait":"pointer"}}>{busy?<><Mic2 size={14} style={{verticalAlign:"middle",marginRight:6}}/>{currentSpeaker||"Preparing roundtable…"}</>:<><MessageSquareText size={14} style={{verticalAlign:"middle",marginRight:6}}/>Start AI executive roundtable</>}</button>
          {busy&&<button type="button" onClick={()=>{if(typeof window!=="undefined"&&"speechSynthesis" in window)window.speechSynthesis.cancel();setVoiceStatus("");}} style={{padding:"10px 12px",border:"1px solid #66547f",borderRadius:9,background:"#171326",color:"#e9ddff",fontWeight:700}}>Stop voice</button>}
          </div>
          <p style={{...muted,fontSize:10,lineHeight:1.5,marginBottom:0}}>Generates executive viewpoints using XELVYQ AI. It does not connect real people or start a live audio/video call.</p>
        </div>}
      </div>
    </div>
    {active&&<div style={{marginTop:15,borderTop:"1px solid #3b354d",paddingTop:15}}>
      <div style={{display:"flex",alignItems:"center",gap:8,fontSize:11,color:"#c5a5ff",fontWeight:800,letterSpacing:1}}><MessageSquareText size={15}/> MEETING MINUTES & DECISION LOG</div>
      {active.entries.length===0?<p style={{...muted,fontSize:12}}>No minutes yet. Add a note or run the AI roundtable.</p>:<div style={{display:"grid",gap:9,marginTop:11}}>{active.entries.map(entry=><article key={entry.id} style={{border:"1px solid #343247",borderRadius:10,padding:12,background:"#0b1020"}}><div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap",fontSize:10,color:"#c5a5ff",fontWeight:800}}><span>{entry.kind.toUpperCase()} · {entry.author}</span><span style={muted}>{new Date(entry.createdAt).toLocaleString()}</span></div><div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,lineHeight:1.7,color:"#e5e5ef",marginTop:8}}>{entry.text}</div></article>)}</div>}
      <div style={{...panel,marginTop:14,padding:13}}>
        <div style={{fontSize:11,color:"#c5a5ff",fontWeight:800,letterSpacing:1}}>FOUNDER REPLY · CHAT OR VOICE</div>
        <textarea rows={3} value={founderReply} onChange={e=>setFounderReply(e.target.value)} placeholder="Challenge their proposal, ask a question, or give your decision…" style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:8,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}} />
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:8}}>
          <button type="button" onClick={startVoiceReply} disabled={replyBusy} style={{padding:"9px 12px",border:"1px solid #8b70c4",borderRadius:9,background:"#201a31",color:"#e9ddff",fontWeight:700}}> <Mic2 size={14} style={{verticalAlign:"middle",marginRight:5}}/>Speak reply</button>
          <button type="button" onClick={sendFounderReply} disabled={!founderReply.trim()||replyBusy} style={{padding:"9px 14px",border:0,borderRadius:9,background:"#bba4ff",color:"#140d26",fontWeight:800}}>{replyBusy?"Executives responding…":"Send to executives"}</button>
        </div>
        {voiceInputStatus&&<p aria-live="polite" style={{fontSize:11,color:"#c5a5ff",marginBottom:0}}>{voiceInputStatus}</p>}
        <p style={{...muted,fontSize:10,lineHeight:1.5,marginBottom:0}}>Voice replies are transcribed by your browser's speech recognition, then sent as text. Review the transcription before sending.</p>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"minmax(120px,.35fr) minmax(0,1fr) auto",gap:8,marginTop:12,alignItems:"end"}}>
        <label style={{fontSize:11}}>Record type<select value={entryKind} onChange={e=>setEntryKind(e.target.value as Entry["kind"])} style={{display:"block",width:"100%",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}}><option value="note">Note</option><option value="decision">Decision</option><option value="action">Action item</option></select></label>
        <label style={{fontSize:11}}>Minutes / decision / follow-up<textarea rows={2} value={entryText} onChange={e=>setEntryText(e.target.value)} placeholder="Record the discussion, decision or next action…" style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label>
        <button onClick={addEntry} disabled={!entryText.trim()} aria-label="Save meeting record" style={{padding:10,borderRadius:8,border:0,background:"#bba4ff",color:"#140d26",cursor:"pointer"}}><Save size={16}/></button>
      </div>
    </div>}
    {error&&<p role="alert" style={{color:"#ffaaa9",fontSize:12,marginTop:12}}>{error}</p>}
    <p style={{...muted,fontSize:10,lineHeight:1.6,marginBottom:0,marginTop:13}}>Privacy & storage: meetings, participants, minutes and decisions are currently saved in this browser's local storage only. They are not shared across devices or with other team members. Executive roles are AI-generated perspectives, not actual people.</p>
  </section>;
}
