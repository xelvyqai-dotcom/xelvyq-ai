"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../../../../lib/supabase/client";
import { ArrowLeft, Archive, Plus, CheckCircle2, CircleDashed, XCircle, Trash2 } from "lucide-react";
type Decision = { id:string; title:string; proposal:string; rationale:string; status:"proposed"|"approved"|"rejected"|"deferred"; owner:string; due:string; createdAt:string; };
export default function DecisionVaultWorkspace(){
 const [items,setItems]=useState<Decision[]>([]),[ready,setReady]=useState(false),[storageMode,setStorageMode]=useState<"checking"|"cloud"|"local">("checking"),[storageMessage,setStorageMessage]=useState("Connecting to your private cloud decision register…"),[title,setTitle]=useState(""),[proposal,setProposal]=useState(""),[rationale,setRationale]=useState(""),[owner,setOwner]=useState("Founder / CEO"),[due,setDue]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   let localItems:Decision[]=[];
   try{const raw=localStorage.getItem("xelvyq-founder-decisions-v1");if(raw){const x=JSON.parse(raw);if(Array.isArray(x.items))localItems=x.items.filter((d:any)=>d&&typeof d.id==="string"&&typeof d.title==="string"&&typeof d.proposal==="string"&&["proposed","approved","rejected","deferred"].includes(d.status));}}catch{/* Keep valid local drafts only. */}
   if(active){setItems(localItems);setReady(true);}
   try{
    const supabase=createClient();
    const {data,error}=await supabase.from("founder_workspace_records").select("record_id,payload").eq("module","decision-vault");
    if(error)throw error;
    const merged=new Map<string,Decision>();
    for(const row of data||[]){const d=row.payload as Decision;if(d&&typeof d.id==="string"&&typeof d.title==="string"&&typeof d.proposal==="string"&&["proposed","approved","rejected","deferred"].includes(d.status))merged.set(d.id,d);}
    for(const d of localItems)if(!merged.has(d.id))merged.set(d.id,d);
    if(!active)return;
    setItems(Array.from(merged.values()));setStorageMode("cloud");setStorageMessage("Private cloud sync is connected. Existing browser proposals have been preserved and imported where needed.");
   }catch(error){if(!active)return;setStorageMode("local");setStorageMessage(error instanceof Error?"Cloud storage unavailable — this browser copy remains active. Apply the Founder shared workspace migration in Supabase to enable sync. ("+error.message+")":"Cloud storage unavailable — this browser copy remains active. Apply the Founder shared workspace migration in Supabase to enable sync.");}
  }
  void load();return()=>{active=false};
 },[]);
 useEffect(()=>{
  if(!ready)return;
  localStorage.setItem("xelvyq-founder-decisions-v1",JSON.stringify({items}));
  if(storageMode!=="cloud")return;
  const supabase=createClient();
  const rows=items.map(d=>({module:"decision-vault",record_id:d.id,payload:d,updated_at:new Date().toISOString()}));
  if(rows.length)void supabase.from("founder_workspace_records").upsert(rows,{onConflict:"owner_id,module,record_id"}).then(({error})=>{if(error){setStorageMode("local");setStorageMessage("Cloud save failed. Your browser copy is preserved; check the Supabase migration and permissions.");}});
 },[items,ready,storageMode]);
 async function removeDecision(id:string){
  if(storageMode==="cloud"){const supabase=createClient();const {error}=await supabase.from("founder_workspace_records").delete().eq("module","decision-vault").eq("record_id",id);if(error){setStorageMessage("Could not remove the cloud record. Please retry; the local copy is retained.");return;}}
  setItems(x=>x.filter(v=>v.id!==id));
 }
 function add(e:React.FormEvent){e.preventDefault();if(!title.trim()||!proposal.trim())return;setItems(x=>[{id:crypto.randomUUID(),title:title.trim(),proposal:proposal.trim(),rationale:rationale.trim(),status:"proposed",owner,due,createdAt:new Date().toISOString()},...x]);setTitle("");setProposal("");setRationale("");setDue("");}
 function setStatus(id:string,status:Decision["status"]){setItems(x=>x.map(d=>d.id===id?{...d,status}:d))}
 const panel:React.CSSProperties={background:"rgba(255,255,255,.035)",border:"1px solid rgba(255,255,255,.1)",borderRadius:16,padding:18},muted:React.CSSProperties={color:"#a6abc0"};
 const counts={proposed:items.filter(x=>x.status==="proposed").length,approved:items.filter(x=>x.status==="approved").length,rejected:items.filter(x=>x.status==="rejected").length,deferred:items.filter(x=>x.status==="deferred").length};
 return <main style={{minHeight:"100vh",background:"radial-gradient(ellipse at 75% -10%,#302052 0%,#0b1020 45%,#070a12 100%)",color:"#f4f5fb",padding:"24px clamp(16px,4vw,56px) 64px",fontFamily:"Arial,sans-serif"}}><div style={{maxWidth:1100,margin:"0 auto"}}>
 <Link href="/founder/portal/command-centre" style={{color:"#b9bfd1",textDecoration:"none",display:"inline-flex",gap:8,alignItems:"center",marginBottom:28}}><ArrowLeft size={16}/> Founder Command Centre</Link>
 <div style={{color:"#c5a5ff",fontSize:10,fontWeight:800,letterSpacing:2}}>FOUNDER GOVERNANCE / 03</div><div style={{...panel,marginTop:14,borderColor:storageMode==="cloud"?"#376b55":"#765d35",background:storageMode==="cloud"?"rgba(34,90,65,.18)":"rgba(90,65,30,.18)"}}><strong style={{fontSize:12,color:storageMode==="cloud"?"#8bd6b0":"#f0ca8a"}}>{storageMode==="cloud"?"Private cloud storage connected":storageMode==="checking"?"Connecting workspace storage":"Local safety mode"}</strong><p style={{...muted,fontSize:11,lineHeight:1.6,margin:"5px 0 0"}}>{storageMessage}</p></div><h1 style={{fontSize:"clamp(36px,6vw,58px)",letterSpacing:-2,margin:"12px 0 8px"}}>Founder <span style={{color:"#aa8aff"}}>Decision Vault</span></h1><p style={{...muted,maxWidth:720,lineHeight:1.7}}>A structured register for proposals, CEO decisions, rationale and follow-up ownership. Approval is always a deliberate action by the Founder.</p>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,margin:"20px 0"}}>{[{k:"Proposed",v:counts.proposed},{k:"Approved",v:counts.approved},{k:"Rejected",v:counts.rejected},{k:"Deferred",v:counts.deferred}].map(x=><div key={x.k} style={panel}><div style={{...muted,fontSize:11}}>{x.k}</div><div style={{fontSize:30,fontWeight:800,marginTop:8}}>{x.v}</div></div>)}</div>
 <div style={{display:"grid",gridTemplateColumns:"minmax(260px,.8fr) minmax(0,1.4fr)",gap:14,alignItems:"start"}}>
 <form onSubmit={add} style={panel}><div style={{fontSize:10,color:"#c5a5ff",fontWeight:800,letterSpacing:1}}>REGISTER A PROPOSAL</div>
 <label style={{display:"block",fontSize:12,marginTop:12}}>Decision title<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="What needs a decision?" style={field}/></label>
 <label style={{display:"block",fontSize:12,marginTop:11}}>Proposal<textarea required maxLength={2500} rows={4} value={proposal} onChange={e=>setProposal(e.target.value)} placeholder="Describe the proposed action and expected outcome…" style={field}/></label>
 <label style={{display:"block",fontSize:12,marginTop:11}}>Rationale / evidence<textarea maxLength={2500} rows={3} value={rationale} onChange={e=>setRationale(e.target.value)} placeholder="Why is this being proposed? What evidence supports it?" style={field}/></label>
 <label style={{display:"block",fontSize:12,marginTop:11}}>Responsible owner<select value={owner} onChange={e=>setOwner(e.target.value)} style={field}>{["Founder / CEO","AI CTO","AI CMO","AI CFO","AI COO","AI Research Lead","Customer Success Lead","Security & Governance Lead"].map(x=><option key={x}>{x}</option>)}</select></label>
 <label style={{display:"block",fontSize:12,marginTop:11}}>Follow-up date<input type="date" value={due} onChange={e=>setDue(e.target.value)} style={field}/></label>
 <button type="submit" style={{width:"100%",marginTop:14,padding:12,border:0,borderRadius:9,background:"#bba4ff",color:"#140d26",fontWeight:800,cursor:"pointer"}}><Plus size={15} style={{verticalAlign:"middle",marginRight:6}}/>Save proposal</button>
 </form>
 <section style={{display:"grid",gap:10}}><div style={{...panel,display:"flex",justifyContent:"space-between",gap:8,alignItems:"center"}}><div><div style={{fontSize:10,color:"#c5a5ff",fontWeight:800,letterSpacing:1}}>DECISION REGISTER</div><h2 style={{fontSize:18,margin:"6px 0 0"}}>Founder review queue</h2></div><Archive color="#bba4ff"/></div>
 {!items.length?<div style={{...panel,textAlign:"center",padding:38}}><CircleDashed size={28} color="#bba4ff"/><p style={{...muted,fontSize:12}}>No proposals recorded yet. Add the first proposal to begin the decision history.</p></div>:items.map(d=><article key={d.id} style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"flex-start"}}><div><div style={{fontSize:10,color:d.status==="approved"?"#8bd6b0":d.status==="rejected"?"#ffaaa9":"#c5a5ff",fontWeight:800,letterSpacing:1}}>{d.status.toUpperCase()}</div><h3 style={{fontSize:16,margin:"7px 0"}}>{d.title}</h3></div><button aria-label="Delete proposal" onClick={()=>void removeDecision(d.id)} style={{border:0,background:"transparent",color:"#a6abc0",cursor:"pointer"}}><Trash2 size={15}/></button></div><p style={{fontSize:12,lineHeight:1.7,whiteSpace:"pre-wrap",color:"#e4e4ee"}}>{d.proposal}</p>{d.rationale&&<p style={{fontSize:11,lineHeight:1.6,whiteSpace:"pre-wrap",...muted}}><b>Rationale:</b> {d.rationale}</p>}<div style={{fontSize:10,...muted,margin:"10px 0"}}>Owner: {d.owner} · {d.due?"Follow-up: "+d.due:"No follow-up date"} · Logged {new Date(d.createdAt).toLocaleDateString()}</div><div style={{display:"flex",gap:7,flexWrap:"wrap"}}>{(["approved","rejected","deferred","proposed"] as const).map(s=><button key={s} onClick={()=>setStatus(d.id,s)} style={{padding:"7px 9px",borderRadius:8,border:"1px solid #51466a",background:d.status===s?"#30234a":"#11121d",color:d.status===s?"#e6d9ff":"#c2c3d0",fontSize:10,cursor:"pointer"}}>{s==="approved"?<CheckCircle2 size={12} style={{verticalAlign:"middle",marginRight:4}}/>:s==="rejected"?<XCircle size={12} style={{verticalAlign:"middle",marginRight:4}}/>:null}{s}</button>)}</div></article>)}
 </section></div>
 <p style={{...muted,fontSize:10,lineHeight:1.6,marginTop:15}}>Founder-only decision register · Owner-scoped cloud records when configured · Formal audit history, multi-device team access and legal record controls remain future work.</p>
 <div style={{display:"flex",gap:10,marginTop:16,flexWrap:"wrap"}}><Link href="/founder/portal/orvanta" style={{color:"#d5c6ff",textDecoration:"none",border:"1px solid #51466a",borderRadius:9,padding:"10px 13px",fontSize:12}}>Open ORVANTA</Link><Link href="/founder/portal/strategic-intelligence" style={{color:"#d5c6ff",textDecoration:"none",border:"1px solid #51466a",borderRadius:9,padding:"10px 13px",fontSize:12}}>Strategic Intelligence</Link></div>
 </div></main>;
}
const field:React.CSSProperties={display:"block",width:"100%",boxSizing:"border-box",marginTop:6,padding:10,borderRadius:8,border:"1px solid #42445a",background:"#090d19",color:"white",font:"inherit"};
