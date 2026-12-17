"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BarChart3, BriefcaseBusiness, Calculator, Check, ChevronDown, Download, FileSpreadsheet, GraduationCap, Plus, Save, Search, Table2, Upload, X } from "lucide-react";
import Link from "next/link";
import "./xelvyq-workbench.css";

type Cell = string;
type Grid = Cell[][];
type Mode = "grid" | "tasks" | "insights";
const STORE = "xelvyq-workbench-v1";
const blankGrid = (): Grid => Array.from({length:30},()=>Array(8).fill(""));
const starterGrid = (kind: string): Grid => {
  const g=blankGrid();
  const rows: Record<string,string[][]> = {
    student: [["Assignment planner","Subject","Due date","Priority","Status"],["Research essay","English","2026-12-22","High","In progress"],["Lab report","Science","2026-12-24","Medium","Not started"],["Revision notes","Mathematics","2026-12-28","High","Not started"]],
    business: [["Monthly budget","Category","Planned","Actual","Difference"],["Software","12000","11500","=C2-D2"],["Marketing","18000","16000","=C3-D3"],["Operations","25000","26200","=C4-D4"],["Travel","8000","6200","=C5-D5"],["TOTAL","=SUM(C2:C5)","=SUM(D2:D5)","=SUM(E2:E5)"]],
    project: [["Project tracker","Owner","Start","Due","Status"],["Product research","Team","2026-12-17","2026-12-20","In progress"],["Prototype","Design","2026-12-21","2026-12-27","Not started"],["Review","Everyone","2026-12-28","2026-12-30","Not started"]]
  };
  (rows[kind]||[]).forEach((row,r)=>row.forEach((v,c)=>g[r][c]=v));
  return g;
};
const colName=(n:number)=>{let s="";while(n>=0){s=String.fromCharCode(n%26+65)+s;n=Math.floor(n/26)-1;}return s;};
const colIndex=(name:string)=>{let n=0;for(const ch of name)n=n*26+ch.charCodeAt(0)-64;return n-1;};
const cellRef=(r:number,c:number)=>colName(c)+(r+1);
function arithmetic(input:string):number {
  const tokens=input.match(/\d+(?:\.\d+)?|[()+\-*/]/g)||[];
  if(tokens.join("")!==input.replace(/\s/g,"")) return NaN;
  let i=0;
  const factor=():number=>{const t=tokens[i++];if(t==="-")return -factor();if(t==="+")return factor();if(t==="("){const v=expr();if(tokens[i++]!==")")throw Error("Bracket");return v;}const n=Number(t);if(!Number.isFinite(n))throw Error("Number");return n;};
  const term=():number=>{let v=factor();while(tokens[i]==="*"||tokens[i]==="/"){const op=tokens[i++],n=factor();v=op==="*"?v*n:v/n;}return v;};
  const expr=():number=>{let v=term();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],n=term();v=op==="+"?v+n:v-n;}return v;};
  const out=expr();return i===tokens.length&&Number.isFinite(out)?out:NaN;
}
function evaluate(value:string,grid:Grid):string {
  if(!value.startsWith("="))return value;
  try {
    const resolve=(ref:string)=>{const m=ref.match(/^([A-Z]+)(\d+)$/);if(!m)return NaN;let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;c--;const r=Number(m[2])-1;const raw=grid[r]?.[c]||"0";return raw.startsWith("=")?Number(evaluate(raw,grid)):Number(raw)||0;};
    const fn=value.match(/^=(SUM|AVERAGE|COUNT|MIN|MAX)\(([A-Z]+\d+):([A-Z]+\d+)\)$/i);
    if(fn){const start=fn[2].match(/^([A-Z]+)(\d+)$/)!,end=fn[3].match(/^([A-Z]+)(\d+)$/)!;const c1=colIndex(fn[2].replace(/\d/g,"")),c2=colIndex(fn[3].replace(/\d/g,""));const nums:number[]=[];for(let r=Number(start[2])-1;r<Number(end[2]);r++)for(let c=c1;c<=c2;c++)if(String(grid[r]?.[c]||"").trim()!=="")nums.push(resolve(cellRef(r,c)));const op=fn[1].toUpperCase();const n=op==="SUM"?nums.reduce((a,b)=>a+b,0):op==="AVERAGE"?nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:0:op==="COUNT"?nums.length:op==="MIN"?Math.min(...nums):Math.max(...nums);return String(Number.isFinite(n)?Number(n.toFixed(4)):0);}
    let expr=value.slice(1).replace(/([A-Z]+\d+)/g,(ref)=>String(resolve(ref)));
    if(!/^[\d\s.+*/()\-]+$/.test(expr))return "#ERROR";
    const result=arithmetic(expr);return Number.isFinite(result)?String(Number(result.toFixed(4))):"#ERROR";
  } catch { return "#ERROR"; }
}
function parseCsv(text:string):Grid {
  const rows:Grid=[];let row:string[]=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'&&quoted&&text[i+1]==='"'){field+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===","&&!quoted){row.push(field);field="";}else if((ch==="\n"||ch==="\r")&&!quoted){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(field);rows.push(row);row=[];field="";}else field+=ch;}
  row.push(field);if(row.some(x=>x!==""))rows.push(row);
  const width=Math.max(8,...rows.map(r=>r.length));
  return rows.map(r=>Array.from({length:width},(_,i)=>r[i]||""));
}
function csvEscape(v:string){return '"'+v.replace(/"/g,'""')+'"';}

export default function XelvyqWorkbench(){
  const [grid,setGrid]=useState<Grid>(()=>starterGrid("student"));
  const [selected,setSelected]=useState({r:1,c:1});
  const [rowStart,setRowStart]=useState(0);
  const [colStart,setColStart]=useState(0);
  const [mode,setMode]=useState<Mode>("grid");
  const [template,setTemplate]=useState("student");
  const [name,setName]=useState("My first workspace");
  const [notice,setNotice]=useState("Changes are saved in this browser when you press Save.");
  const [query,setQuery]=useState("");
  const [tasks,setTasks]=useState([{id:1,title:"Plan the next milestone",done:false,group:"Project"},{id:2,title:"Review the numbers",done:false,group:"Business"},{id:3,title:"Finish the assignment outline",done:true,group:"Study"}]);
  const [savedAt,setSavedAt]=useState("");
  useEffect(()=>{
    const handleSaveShortcut=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="s"){
        event.preventDefault();
        try{
          localStorage.setItem(STORE,JSON.stringify({grid,name,tasks,updatedAt:new Date().toISOString()}));
          setSavedAt(new Date().toLocaleTimeString());
          setNotice("Saved on this device. Cloud sync is not enabled yet.");
        }catch{
          setNotice("Could not save in this browser. Export a CSV backup.");
        }
      }
    };
    window.addEventListener("keydown",handleSaveShortcut);
    return ()=>window.removeEventListener("keydown",handleSaveShortcut);
  },[grid,name,tasks]);
  useEffect(()=>{try{const raw=localStorage.getItem(STORE);if(raw){const d=JSON.parse(raw);if(d.grid)setGrid(d.grid);if(d.name)setName(d.name);if(d.tasks)setTasks(d.tasks);setNotice("Your last saved browser workspace was restored.");}}catch{}},[]);
  const current=grid[selected.r]?.[selected.c]||"";
  const displayed=useMemo(()=>grid.map((row,r)=>row.map((v,c)=>({raw:v,value:evaluate(v,grid),ref:cellRef(r,c)}))),[grid]);
  const filled=grid.flat().filter(v=>v.trim()).length;
  const numeric=grid.flat().map(v=>Number(v)).filter((v,i)=>grid.flat()[i]?.trim()!==""&&Number.isFinite(v));
  const total=numeric.reduce((a,b)=>a+b,0);
  const filtered=displayed.map((row,r)=>row.map((cell,c)=>({...cell,r,c}))).filter(row=>!query||row.some(cell=>cell.value.toLowerCase().includes(query.toLowerCase())));
  function updateCell(r:number,c:number,value:string){setGrid(old=>old.map((row,ri)=>row.map((v,ci)=>ri===r&&ci===c?value:v)));}
  function focusCell(r:number,c:number){if(r<rowStart||r>=rowStart+50)setRowStart(Math.max(0,Math.min(r,grid.length-50)));const width=grid[0]?.length||8;if(c<colStart||c>=colStart+12)setColStart(Math.max(0,Math.min(c,width-12)));setSelected({r,c});setTimeout(()=>(document.querySelector(`[aria-label="${cellRef(r,c)}"]`) as HTMLInputElement|null)?.focus(),0);}
  function addRows(count=1000){setGrid(old=>[...old,...Array.from({length:count},()=>Array(old[0]?.length||8).fill(""))]);setRowStart(grid.length);setSelected({r:grid.length,c:colStart});setNotice(`${count.toLocaleString()} rows added. The grid displays a small window to stay responsive.`);}
  function addColumns(count=10){setGrid(old=>old.map(row=>[...row,...Array(count).fill("")]));setColStart(Math.max(0,(grid[0]?.length||8)-12+count));setSelected({r:selected.r,c:grid[0]?.length||8});setNotice(`${count} columns added. The grid displays a small window to stay responsive.`);}
  function save(){try{localStorage.setItem(STORE,JSON.stringify({grid,name,tasks,updatedAt:new Date().toISOString()}));setSavedAt(new Date().toLocaleTimeString());setNotice("Saved on this device. Cloud sync is not enabled yet.");}catch{setNotice("Could not save in this browser. Export a CSV backup.");}}
  function newTemplate(kind:string){setTemplate(kind);setGrid(starterGrid(kind));setSelected({r:1,c:1});setNotice("New "+kind+" template opened. Save to keep it on this device.");}
  function exportCsv(){const csv=grid.map(row=>row.map(csvEscape).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=(name.trim()||"xelvyq-workspace")+".csv";a.click();URL.revokeObjectURL(url);setNotice("CSV file exported.");}
  async function importCsv(file?:File){if(!file)return;try{const text=await file.text();setGrid(parseCsv(text));setSelected({r:0,c:0});setNotice("CSV imported. Review the data, then save your workspace.");}catch{setNotice("Could not read that CSV file.");}}
  function addTask(){setTasks(old=>[...old,{id:Date.now(),title:"New task",done:false,group:"General"}]);}
  return <main className="xwb-shell">
    <header className="xwb-top"><Link href="/workspace" className="xwb-back"><ArrowLeft size={16}/> AI platform</Link><div className="xwb-brand"><span className="xwb-mark">X</span><span>XELVYQ <i>WORKSPACE</i></span></div><div className="xwb-top-actions"><span className="xwb-local"><span/> Device storage</span><button onClick={save}><Save size={15}/> Save</button></div></header>
    <div className="xwb-layout">
      <aside className="xwb-side"><div className="xwb-side-label">YOUR WORKSPACE</div><button className={mode==="grid"?"active":""} onClick={()=>setMode("grid")}><Table2 size={17}/> Smart Grid</button><button className={mode==="tasks"?"active":""} onClick={()=>setMode("tasks")}><Check size={17}/> Task planner</button><button className={mode==="insights"?"active":""} onClick={()=>setMode("insights")}><BarChart3 size={17}/> Insights</button><div className="xwb-side-rule"/><div className="xwb-side-label">START WITH A TEMPLATE</div><button onClick={()=>newTemplate("student")}><GraduationCap size={17}/> Student planner</button><button onClick={()=>newTemplate("business")}><BriefcaseBusiness size={17}/> Business budget</button><button onClick={()=>newTemplate("project")}><FileSpreadsheet size={17}/> Project tracker</button><div className="xwb-side-note"><SparkleMark/> <span>Built for focused work, from first idea to finished result.</span></div></aside>
      <section className="xwb-main">
        <div className="xwb-heading"><div><div className="xwb-kicker">XELVYQ / PRODUCTIVITY SYSTEM</div><h1>Make room for <em>great work.</em></h1><p>Plan, calculate, organize and understand your work — with AI-ready tools in one place.</p></div><div className="xwb-heading-actions"><label className="xwb-import"><Upload size={15}/> Import CSV<input type="file" accept=".csv,text/csv" onChange={e=>importCsv(e.target.files?.[0])}/></label><button onClick={exportCsv}><Download size={15}/> Export CSV</button></div></div>
        <div className="xwb-metrics"><article><span>FILLED CELLS</span><b>{filled}</b><small>Across this workspace</small></article><article><span>NUMERIC ENTRIES</span><b>{numeric.length}</b><small>Recognized values</small></article><article><span>NUMERIC TOTAL</span><b>{total.toLocaleString(undefined,{maximumFractionDigits:2})}</b><small>Quick calculation</small></article><article><span>OPEN TASKS</span><b>{tasks.filter(t=>!t.done).length}</b><small>Across your planner</small></article></div>
        <div className="xwb-document"><div className="xwb-doc-title"><input aria-label="Workspace name" value={name} onChange={e=>setName(e.target.value)}/><span><span className="xwb-status-dot"/> {savedAt?"Saved "+savedAt:"Unsaved changes"}</span></div>
          <div className="xwb-tabs"><button className={mode==="grid"?"active":""} onClick={()=>setMode("grid")}><Table2 size={14}/> Grid</button><button className={mode==="tasks"?"active":""} onClick={()=>setMode("tasks")}><Check size={14}/> Tasks</button><button className={mode==="insights"?"active":""} onClick={()=>setMode("insights")}><BarChart3 size={14}/> Insights</button><div className="xwb-tab-spacer"/><label className="xwb-search"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find in workspace"/></label></div>
          {mode==="grid"&&<><div className="xwb-grid-controls"><div><button onClick={()=>addRows(1000)}><Plus size={13}/> Add 1,000 rows</button><button onClick={()=>addColumns(10)}><Plus size={13}/> Add 10 columns</button></div><div><button disabled={rowStart===0} onClick={()=>setRowStart(Math.max(0,rowStart-50))}>Previous rows</button><span>Rows {rowStart+1}–{Math.min(rowStart+50,grid.length)} of {grid.length.toLocaleString()}</span><button disabled={rowStart+50>=grid.length} onClick={()=>setRowStart(rowStart+50)}>Next rows</button><button disabled={colStart===0} onClick={()=>setColStart(Math.max(0,colStart-12))}>Previous columns</button><span>Columns {colName(colStart)}–{colName(Math.min((grid[0]?.length||8)-1,colStart+11))}</span><button disabled={colStart+12>=(grid[0]?.length||8)} onClick={()=>setColStart(colStart+12)}>Next columns</button></div></div><div className="xwb-formula"><span className="xwb-cell-ref">{cellRef(selected.r,selected.c)}</span><span className="xwb-fx">fx</span><input aria-label="Selected cell value or formula" value={current} onChange={e=>updateCell(selected.r,selected.c,e.target.value)} placeholder="Enter a value or formula, e.g. =SUM(B2:B8)"/><span className="xwb-formula-help">SUM · AVERAGE · COUNT · MIN · MAX</span></div><div className="xwb-table-wrap"><table className="xwb-table"><thead><tr><th className="xwb-corner">#</th>{Array.from({length:Math.min(12,Math.max(0,(grid[0]?.length||8)-colStart))},(_,i)=>colName(colStart+i)).map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{grid.slice(rowStart,rowStart+50).map((row,ri)=>{const r=rowStart+ri;return <tr key={r}><th>{r+1}</th>{row.slice(colStart,colStart+12).map((raw,ci)=>{const col=colStart+ci,c=colName(col),value=evaluate(raw,grid),active=selected.r===r&&selected.c===col;return <td key={c} className={active?"selected":""}><input aria-label={cellRef(r,col)} value={raw} onChange={e=>updateCell(r,col,e.target.value)} onFocus={()=>setSelected({r,c:col})} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();focusCell(Math.min(grid.length-1,r+1),col);}if(e.key==="Tab"){e.preventDefault();const width=grid[0]?.length||8;const next=(col+1)%width;const nr=Math.min(grid.length-1,r+(next===0?1:0));focusCell(nr,next);}}} placeholder={r===0?"":""} title={raw.startsWith("=")?value:raw}/>{raw.startsWith("=")&&<span className="xwb-result">{value}</span>}</td>;})}</tr>;})}</tbody></table></div><div className="xwb-grid-foot"><span>{filled} non-empty cells</span><span>Enter to move down · Tab to move across</span><span>Formula results update locally</span></div></>}
          {mode==="tasks"&&<div className="xwb-task-area"><div className="xwb-task-head"><div><h2>Tasks & next steps</h2><p>Keep study, business and project actions moving.</p></div><button onClick={addTask}><Plus size={15}/> Add task</button></div>{tasks.map(t=><div className="xwb-task" key={t.id}><button className={t.done?"done":""} aria-label={t.done?"Mark task open":"Complete task"} onClick={()=>setTasks(old=>old.map(x=>x.id===t.id?{...x,done:!x.done}:x))}>{t.done&&<Check size={13}/>}</button><input value={t.title} onChange={e=>setTasks(old=>old.map(x=>x.id===t.id?{...x,title:e.target.value}:x))}/><span>{t.group}</span><button className="xwb-delete" aria-label="Delete task" onClick={()=>setTasks(old=>old.filter(x=>x.id!==t.id))}><X size={15}/></button></div>)}</div>}
          {mode==="insights"&&<div className="xwb-insights"><div className="xwb-insight-copy"><BarChart3 size={24}/><h2>A clearer view of your work.</h2><p>Quick local analysis of the values currently in your grid. Import a CSV or use a template to get started.</p></div><div className="xwb-insight-cards"><article><span>SUM OF NUMBERS</span><b>{total.toLocaleString(undefined,{maximumFractionDigits:2})}</b></article><article><span>AVERAGE</span><b>{numeric.length?(total/numeric.length).toLocaleString(undefined,{maximumFractionDigits:2}):"—"}</b></article><article><span>HIGHEST VALUE</span><b>{numeric.length?Math.max(...numeric).toLocaleString():"—"}</b></article><article><span>LOWEST VALUE</span><b>{numeric.length?Math.min(...numeric).toLocaleString():"—"}</b></article></div><div className="xwb-bars">{numeric.slice(0,12).map((n,i)=><div key={i} title={String(n)}><span style={{height:Math.max(4,Math.abs(n)/(Math.max(1,...numeric.map(Math.abs)))*100)+"%"}}/><small>{i+1}</small></div>)}</div></div>}
        </div><p className="xwb-notice">{notice}</p><p className="xwb-disclaimer">Your work is currently stored in this browser only. Cloud sync, shared editing and AI-powered analysis are not connected yet. Export a CSV backup before switching devices or clearing browser data.</p>
      </section>
    </div>
  </main>;
}
function SparkleMark(){return <Calculator size={18}/>;}
