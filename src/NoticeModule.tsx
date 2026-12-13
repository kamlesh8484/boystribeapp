import { FormEvent, useCallback, useEffect, useState } from "react";
import { Bell, Pin, Search, Trash2, Eye, EyeOff, AlertTriangle, FileText } from "lucide-react";
import { supabase } from "./lib/supabase";

type Notice = { id:string; title:string; body:string; is_published:boolean; created_at:string; category:string; priority:string; is_pinned:boolean; expires_at:string|null; attachment_url:string|null };
type Props = { role:"student"|"master_admin" };
const categories = ["exam","event","holiday","fees","timetable","general","urgent"];
const priorities = ["normal","important","urgent"];

export default function NoticeModule({role}:Props) {
 const admin = role==="master_admin";
 const [items,setItems]=useState<Notice[]>([]);
 const [readIds,setReadIds]=useState<string[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [search,setSearch]=useState("");
 const [category,setCategory]=useState("all");
 const [title,setTitle]=useState("");
 const [body,setBody]=useState("");
 const [noticeCategory,setNoticeCategory]=useState("general");
 const [priority,setPriority]=useState("normal");
 const [pinned,setPinned]=useState(false);
 const [expires,setExpires]=useState("");
 const [attachment,setAttachment]=useState("");
 const [saving,setSaving]=useState(false);
 const [editing,setEditing]=useState<string|null>(null);
 const [selected,setSelected]=useState<string|null>(null);

 const load=useCallback(async()=>{
  if(!supabase){setError("Database connection is not configured.");setLoading(false);return;}
  setLoading(true);setError("");
  const {data,error:loadError}=await supabase.from("boystribe_notices").select("id,title,body,is_published,created_at,category,priority,is_pinned,expires_at,attachment_url").order("is_pinned",{ascending:false}).order("created_at",{ascending:false});
  if(loadError){setError("Could not load notices. Please retry.");setLoading(false);return;}
  const rows=(data??[]) as Notice[];
  setItems(admin?rows:rows.filter(n=>n.is_published&&(!n.expires_at||new Date(n.expires_at)>new Date())));
  if(!admin){
   const {data:userData}=await supabase.auth.getUser();
   if(userData.user){
    const {data:receipts}=await supabase.from("boystribe_notice_reads").select("notice_id").eq("student_id",userData.user.id);
    setReadIds((receipts??[]).map((r:{notice_id:string})=>r.notice_id));
   }
  }
  setLoading(false);
 },[admin]);

 useEffect(()=>{void load();},[load]);

 async function save(event:FormEvent){
  event.preventDefault();if(!supabase||saving)return;
  setSaving(true);setError("");
  const payload={title:title.trim(),body:body.trim(),category:noticeCategory,priority,is_pinned:pinned,expires_at:expires?new Date(expires).toISOString():null,attachment_url:attachment.trim()||null,is_published:true};
  const result=editing?await supabase.from("boystribe_notices").update(payload).eq("id",editing):await supabase.from("boystribe_notices").insert(payload);
  if(result.error){setError("Save failed. Please verify the details and your admin access.");setSaving(false);return;}
  setTitle("");setBody("");setNoticeCategory("general");setPriority("normal");setPinned(false);setExpires("");setAttachment("");setEditing(null);setSaving(false);await load();
 }
 async function edit(n:Notice){setEditing(n.id);setTitle(n.title);setBody(n.body);setNoticeCategory(n.category);setPriority(n.priority);setPinned(n.is_pinned);setExpires(n.expires_at?n.expires_at.slice(0,16):"");setAttachment(n.attachment_url??"");window.scrollTo({top:0,behavior:"smooth"});}
 async function togglePublish(n:Notice){if(!supabase)return;const {error:e}=await supabase.from("boystribe_notices").update({is_published:!n.is_published}).eq("id",n.id);if(e)setError("Could not update publication status.");else await load();}
 async function remove(n:Notice){if(!supabase||!window.confirm("Delete this notice permanently?"))return;const {error:e}=await supabase.from("boystribe_notices").delete().eq("id",n.id);if(e)setError("Delete failed.");else await load();}
 async function openNotice(n:Notice){
  setSelected(selected===n.id?null:n.id);
  if(!admin&&!readIds.includes(n.id)&&supabase){
   const {data:userData}=await supabase.auth.getUser();
   if(userData.user){const {error:e}=await supabase.from("boystribe_notice_reads").upsert({notice_id:n.id,student_id:userData.user.id},{onConflict:"notice_id,student_id"});if(!e)setReadIds(old=>[...old,n.id]);}
  }
 }
 const filtered=items.filter(n=>(category==="all"||n.category===category)&&(!search||n.title.toLowerCase().includes(search.toLowerCase())||n.body.toLowerCase().includes(search.toLowerCase())));
 return <section className="login-card" style={{marginTop:20,width:"100%",maxWidth:900,textAlign:"left"}}>
  <div className="eyebrow">{admin?"ADMIN • NOTICE MANAGEMENT":"STUDENT SPACE • ANNOUNCEMENTS"}</div>
  <h2 style={{marginTop:8}}>{admin?"Pro Notice Center":"Notices & Updates"}</h2>
  <p className="login-intro">{admin?"Create, update, publish, pin, and expire official notices.":"Official announcements sorted by pinned and newest first."}</p>
  {admin&&<form onSubmit={save} style={{display:"grid",gap:12,margin:"18px 0",padding:16,border:"1px solid var(--border,#ddd)",borderRadius:16}}>
   <h3 style={{margin:0}}>{editing?"Edit notice":"Publish a notice"}</h3>
   <label>Title<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Notice heading"/></label>
   <label>Details<textarea required maxLength={4000} rows={5} value={body} onChange={e=>setBody(e.target.value)} placeholder="Write complete announcement details"/></label>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
    <label>Category<select value={noticeCategory} onChange={e=>setNoticeCategory(e.target.value)}>{categories.map(c=><option key={c} value={c}>{c.toUpperCase()}</option>)}</select></label>
    <label>Priority<select value={priority} onChange={e=>setPriority(e.target.value)}>{priorities.map(p=><option key={p} value={p}>{p.toUpperCase()}</option>)}</select></label>
    <label>Expiry (optional)<input type="datetime-local" value={expires} onChange={e=>setExpires(e.target.value)}/></label>
   </div>
   <label>Attachment URL (optional, HTTPS)<input type="url" value={attachment} onChange={e=>setAttachment(e.target.value)} placeholder="https://... PDF or document link"/></label>
   <label style={{display:"flex",gap:8,alignItems:"center"}}><input type="checkbox" checked={pinned} onChange={e=>setPinned(e.target.checked)}/> Pin notice to top</label>
   <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="primary" disabled={saving} type="submit">{saving?"Saving…":editing?"Save changes":"Publish notice"}</button>{editing&&<button className="secondary" type="button" onClick={()=>{setEditing(null);setTitle("");setBody("");}}>Cancel edit</button>}</div>
  </form>}
  <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",gap:10,margin:"16px 0"}}>
   <label style={{position:"relative"}}><Search size={16} style={{position:"absolute",left:10,top:35}}/><input aria-label="Search notices" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search notices…" style={{paddingLeft:34}}/></label>
   <label>Filter<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
  </div>
  {error&&<p role="alert" className="login-notice">{error}</p>}
  {loading?<p>Loading notices…</p>:filtered.length===0?<div style={{padding:22,textAlign:"center",border:"1px dashed var(--border,#ddd)",borderRadius:14}}><Bell size={24}/><p>No notices found.</p></div>:<div style={{display:"grid",gap:10}}>
   {filtered.map(n=><article key={n.id} style={{border:"1px solid var(--border,#ddd)",borderRadius:14,padding:14,background:n.priority==="urgent"?"rgba(220,38,38,.06)":undefined}}>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}><span style={{fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:20,background:n.priority==="urgent"?"#fee2e2":n.priority==="important"?"#fef3c7":"#e5e7eb",color:"#333"}}>{n.priority.toUpperCase()}</span><span style={{fontSize:11,fontWeight:700,textTransform:"uppercase"}}>{n.category}</span>{n.is_pinned&&<span style={{fontSize:12}}><Pin size={13} style={{display:"inline"}}/> Pinned</span>}{admin&&!n.is_published&&<span>Draft/unpublished</span>}{!admin&&!readIds.includes(n.id)&&<span style={{fontSize:11,fontWeight:700,color:"var(--accent,#6d28d9)"}}>NEW • UNREAD</span>}</div>
    <button type="button" onClick={()=>void openNotice(n)} style={{display:"block",width:"100%",textAlign:"left",border:0,background:"transparent",padding:"10px 0",cursor:"pointer",color:"inherit"}}><strong style={{fontSize:17}}>{n.title}</strong><div style={{fontSize:12,opacity:.7,marginTop:4}}>{new Date(n.created_at).toLocaleString()}</div><div style={{marginTop:8,whiteSpace:"pre-wrap"}}>{selected===n.id?n.body:n.body.length>180?n.body.slice(0,180)+"…":n.body}</div>{selected!==n.id&&n.body.length>180&&<span style={{fontSize:12,fontWeight:700}}>Read full notice ↓</span>}</button>
    {selected===n.id&&n.attachment_url&&<a href={n.attachment_url} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",gap:6,alignItems:"center",marginBottom:8}}><FileText size={16}/> Open attachment</a>}
    {admin&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="secondary" type="button" onClick={()=>void edit(n)}>Edit</button><button className="secondary" type="button" onClick={()=>void togglePublish(n)}>{n.is_published?<><EyeOff size={15}/> Unpublish</>:<><Eye size={15}/> Publish</>}</button><button className="secondary" type="button" onClick={()=>void remove(n)}><Trash2 size={15}/> Delete</button></div>}
   </article>)}
  </div>}
  {!admin&&<p style={{fontSize:12,opacity:.7,marginTop:12}}><AlertTriangle size={13} style={{display:"inline"}}/> Notices may include important academic deadlines. Check this section regularly.</p>}
  <button className="secondary" type="button" onClick={()=>void load()} style={{marginTop:14}}>Refresh notices</button>
 </section>;
}
