"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BrainCircuit, BriefcaseBusiness, CheckCircle2, Circle, Clock3, Plus, ShieldCheck, Target, Wallet, X } from "lucide-react";

type Mission = { id: string; title: string; outcome: string; department: string; status: "active" | "complete"; createdAt: string; tasks: { id: string; title: string; done: boolean }[] };
type Decision = { id: string; title: string; detail: string; status: "pending" | "approved" | "declined" };
const initialMissions: Mission[] = [
  { id: "m1", title: "Define the next growth milestone", outcome: "Choose one measurable customer-growth target and a 30-day path.", department: "Strategy", status: "active", createdAt: "Today", tasks: [{id:"1",title:"Set the measurable outcome",done:true},{id:"2",title:"Identify the biggest constraint",done:false},{id:"3",title:"Choose the first experiment",done:false}] },
  { id: "m2", title: "Improve the customer journey", outcome: "Find friction in discovery, onboarding and first value.", department: "Product", status: "active", createdAt: "Today", tasks: [{id:"1",title:"Map the first-use journey",done:false},{id:"2",title:"Prioritise friction points",done:false}] },
];
const initialDecisions: Decision[] = [
  { id:"d1", title:"Set the next 30-day priority", detail:"Choose whether growth, product reliability or retention gets the primary focus.", status:"pending" },
  { id:"d2", title:"Approve a spending limit", detail:"Set a maximum budget before any paid activity is considered.", status:"pending" },
];
const departments = ["Strategy", "Product", "Finance", "Growth", "Operations", "Research"];

export default function NexusPage() {
  const [missions, setMissions] = useState<Mission[]>(initialMissions);
  const [decisions, setDecisions] = useState<Decision[]>(initialDecisions);
  const [title, setTitle] = useState("");
  const [outcome, setOutcome] = useState("");
  const [department, setDepartment] = useState("Strategy");
  const [showCreate, setShowCreate] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("xelvyq-nexus-v1");
      if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed.missions)) setMissions(parsed.missions); if (Array.isArray(parsed.decisions)) setDecisions(parsed.decisions); }
    } catch { /* Ignore invalid local workspace data. */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("xelvyq-nexus-v1", JSON.stringify({ missions, decisions })); }, [missions, decisions, ready]);
  const completedTasks = missions.reduce((n,m)=>n+m.tasks.filter(t=>t.done).length,0);
  const allTasks = missions.reduce((n,m)=>n+m.tasks.length,0);
  const progress = allTasks ? Math.round(completedTasks/allTasks*100) : 0;
  const pending = decisions.filter(d=>d.status==="pending").length;
  function createMission(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !outcome.trim()) return;
    setMissions(current=>[{ id: crypto.randomUUID(), title:title.trim(), outcome:outcome.trim(), department, status:"active", createdAt:"Just now", tasks:[{id:crypto.randomUUID(),title:"Clarify success criteria",done:false},{id:crypto.randomUUID(),title:"Prepare an execution plan",done:false},{id:crypto.randomUUID(),title:"Review evidence and next action",done:false}] },...current]);
    setTitle(""); setOutcome(""); setShowCreate(false);
  }
  function toggleTask(missionId:string, taskId:string) {
    setMissions(current=>current.map(m=>m.id===missionId?{...m,tasks:m.tasks.map(t=>t.id===taskId?{...t,done:!t.done}:t),status:m.tasks.every(t=>t.id===taskId?!t.done:t.done)?"complete":"active"}:m));
  }
  function decide(id:string,status:"approved"|"declined") { setDecisions(current=>current.map(d=>d.id===id?{...d,status}:d)); }
  const card: React.CSSProperties = { background:"rgba(255,255,255,.035)", border:"1px solid rgba(255,255,255,.09)", borderRadius:18, padding:20 };
  const muted: React.CSSProperties = { color:"#98a1b5" };
  return <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 70% -10%,#292052 0%,#0b1020 42%,#070a12 100%)",color:"#f4f5fb",padding:"24px clamp(16px,4vw,56px) 64px",fontFamily:"Arial,sans-serif"}}>
    <div style={{maxWidth:1180,margin:"0 auto"}}>
      <Link href="/" style={{color:"#b9bfd1",textDecoration:"none",display:"inline-flex",gap:8,alignItems:"center",marginBottom:30}}><ArrowLeft size={16}/> Back to XELVYQ AI</Link>
      <header style={{display:"flex",justifyContent:"space-between",gap:20,alignItems:"center",flexWrap:"wrap"}}>
        <div><div style={{display:"flex",alignItems:"center",gap:9,color:"#c1a9ff",fontSize:11,fontWeight:800,letterSpacing:3}}><BrainCircuit size={18}/> XELVYQ / FOUNDER SYSTEM</div><h1 style={{fontSize:"clamp(38px,6vw,64px)",letterSpacing:-2.5,lineHeight:1.04,margin:"16px 0 10px"}}>NEXUS<span style={{color:"#a98aff"}}>.</span></h1><p style={{...muted,fontSize:16,lineHeight:1.65,maxWidth:650}}>Your vision sets the direction. NEXUS connects missions, decisions and measurable progress in one founder command environment.</p></div>
        <button onClick={()=>setShowCreate(true)} style={{background:"linear-gradient(110deg,#d2c1ff,#9877ff)",color:"#100b20",border:0,borderRadius:12,padding:"14px 18px",fontWeight:800,display:"inline-flex",alignItems:"center",gap:9,cursor:"pointer"}}><Plus size={17}/> Create a mission</button>
      </header>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"22px 0 26px"}}><span style={{...muted,fontSize:12,border:"1px solid #353148",borderRadius:99,padding:"7px 11px"}}>FOUNDER CONTROL</span><span style={{...muted,fontSize:12,border:"1px solid #353148",borderRadius:99,padding:"7px 11px"}}>HUMAN APPROVAL FIRST</span><span style={{...muted,fontSize:12,border:"1px solid #353148",borderRadius:99,padding:"7px 11px"}}>PRIVATE LOCAL WORKSPACE</span></div>
      <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,marginBottom:18}}>
        {[{label:"Active missions",value:missions.filter(m=>m.status==="active").length,icon:Target},{label:"Founder decisions",value:pending,icon:ShieldCheck},{label:"Task progress",value:progress+"%",icon:CheckCircle2},{label:"Departments",value:departments.length,icon:BriefcaseBusiness}].map(x=><div key={x.label} style={card}><div style={{display:"flex",justifyContent:"space-between",color:"#b9a2ff"}}><span style={{...muted,fontSize:12}}>{x.label}</span><x.icon size={17}/></div><div style={{fontSize:34,fontWeight:800,marginTop:12}}>{x.value}</div></div>)}
      </section>
      <div style={{display:"grid",gridTemplateColumns:"minmax(0,1.4fr) minmax(270px,.8fr)",gap:16,alignItems:"start"}}>
        <section style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><div><div style={{color:"#b9a2ff",fontSize:10,letterSpacing:2,fontWeight:800}}>01 / EXECUTION</div><h2 style={{fontSize:22,margin:"8px 0 0"}}>Mission control</h2></div><span style={muted}>{missions.length} total</span></div>
          {missions.length===0&&<p style={muted}>Create your first mission to start organising company outcomes.</p>}
          {missions.map(m=><article key={m.id} style={{border:"1px solid rgba(255,255,255,.09)",borderRadius:14,padding:16,marginTop:11,background:"rgba(8,12,25,.55)"}}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><div><div style={{fontSize:10,color:"#bba6ff",fontWeight:800,letterSpacing:1.5}}>{m.department.toUpperCase()} / {m.status.toUpperCase()}</div><h3 style={{fontSize:17,margin:"8px 0"}}>{m.title}</h3><p style={{...muted,fontSize:13,lineHeight:1.6,margin:0}}>{m.outcome}</p></div><span style={{...muted,fontSize:11}}>{m.createdAt}</span></div><div style={{marginTop:14,display:"grid",gap:9}}>{m.tasks.map(t=><button key={t.id} onClick={()=>toggleTask(m.id,t.id)} style={{background:"transparent",border:0,color:t.done?"#9b9eae":"#e7e8f2",display:"flex",alignItems:"center",gap:9,textAlign:"left",padding:0,cursor:"pointer",textDecoration:t.done?"line-through":"none"}}>{t.done?<CheckCircle2 size={16} color="#a88cff"/>:<Circle size={16} color="#8d91a5"/>}<span style={{fontSize:13}}>{t.title}</span></button>)}</div></article>)}
        </section>
        <div style={{display:"grid",gap:16}}>
          <section style={card}><div style={{color:"#b9a2ff",fontSize:10,letterSpacing:2,fontWeight:800}}>02 / FOUNDER AUTHORITY</div><h2 style={{fontSize:21,margin:"8px 0 6px"}}>Decision gate</h2><p style={{...muted,fontSize:13,lineHeight:1.6}}>NEXUS prepares decisions. You retain the authority to approve or decline.</p>
            {decisions.map(d=><div key={d.id} style={{borderTop:"1px solid rgba(255,255,255,.09)",paddingTop:13,marginTop:13}}><div style={{fontWeight:700,fontSize:14}}>{d.title}</div><p style={{...muted,fontSize:12,lineHeight:1.6}}>{d.detail}</p>{d.status==="pending"?<div style={{display:"flex",gap:8}}><button onClick={()=>decide(d.id,"approved")} style={{border:0,borderRadius:9,padding:"8px 11px",background:"#c8b5ff",color:"#160f29",fontWeight:700,cursor:"pointer"}}>Approve</button><button onClick={()=>decide(d.id,"declined")} style={{border:"1px solid #464154",borderRadius:9,padding:"8px 11px",background:"transparent",color:"#d5d1e2",cursor:"pointer"}}>Decline</button></div>:<span style={{fontSize:11,color:d.status==="approved"?"#a9dfc0":"#e5a6a6"}}>{d.status==="approved"?"Approved by you":"Declined by you"}</span>}</div>)}
          </section>
          <section style={card}><div style={{color:"#b9a2ff",fontSize:10,letterSpacing:2,fontWeight:800}}>03 / RESOURCE PULSE</div><h2 style={{fontSize:21,margin:"8px 0"}}>Focus allocation</h2>{departments.map((d,i)=><div key={d} style={{marginTop:13}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12}}><span>{d}</span><span style={muted}>{[28,22,16,14,12,8][i]}% planning split</span></div><div style={{height:5,background:"#28283a",borderRadius:8,marginTop:7,overflow:"hidden"}}><div style={{height:5,width:[28,22,16,14,12,8][i]+"%",background:"linear-gradient(90deg,#8064d9,#c3a7ff)",borderRadius:8}}/></div></div>)}<p style={{...muted,fontSize:11,marginTop:14}}>Illustrative allocation only. No budgets or connected accounts are being read.</p></section>
          <section style={card}><div style={{color:"#b9a2ff",fontSize:10,letterSpacing:2,fontWeight:800}}>04 / COMPANY MEMORY</div><h2 style={{fontSize:20,margin:"8px 0"}}>Operating principles</h2><p style={{...muted,fontSize:13,lineHeight:1.7}}>Keep goals measurable. Record decisions. Review evidence before changing direction. Never spend, publish or contact customers without founder approval.</p><div style={{display:"flex",gap:8,alignItems:"center",fontSize:12,color:"#b9a2ff"}}><Wallet size={15}/> No external financial actions enabled</div></section>
        </div>
      </div>
      <footer style={{...muted,fontSize:11,lineHeight:1.6,marginTop:22}}>NEXUS is an early founder workspace. Missions and decisions are saved in this browser only. Metrics and planning allocations are illustrative; no virtual employees, external integrations, autonomous actions or cross-device sync are represented as active.</footer>
    </div>
    {showCreate&&<div role="dialog" aria-modal="true" aria-label="Create a mission" style={{position:"fixed",inset:0,zIndex:50,background:"rgba(0,0,0,.72)",display:"grid",placeItems:"center",padding:18}}><form onSubmit={createMission} style={{width:"min(100%,520px)",background:"#111426",border:"1px solid #494064",borderRadius:18,padding:22,boxShadow:"0 20px 80px #000"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h2 style={{margin:0}}>Create a mission</h2><button type="button" onClick={()=>setShowCreate(false)} aria-label="Close" style={{background:"transparent",border:0,color:"white",cursor:"pointer"}}><X/></button></div><label style={{display:"block",fontSize:13,marginTop:18}}>Mission title<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Improve customer onboarding" style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:7,padding:12,borderRadius:9,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label><label style={{display:"block",fontSize:13,marginTop:15}}>Desired outcome<textarea required maxLength={500} value={outcome} onChange={e=>setOutcome(e.target.value)} placeholder="What measurable result should this mission produce?" rows={3} style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:7,padding:12,borderRadius:9,border:"1px solid #42445a",background:"#090d19",color:"white"}}/></label><label style={{display:"block",fontSize:13,marginTop:15}}>Department<select value={department} onChange={e=>setDepartment(e.target.value)} style={{display:"block",width:"100%",marginTop:7,padding:12,borderRadius:9,border:"1px solid #42445a",background:"#090d19",color:"white"}}>{departments.map(d=><option key={d}>{d}</option>)}</select></label><button type="submit" style={{width:"100%",marginTop:20,padding:13,border:0,borderRadius:10,background:"#bba4ff",color:"#140d26",fontWeight:800,cursor:"pointer"}}>Add mission to NEXUS</button></form></div>}
  </main>;
}
