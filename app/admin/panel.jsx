'use client';
import {useEffect,useMemo,useState} from 'react';
import {money,statuses} from '@/lib/catalog.mjs';
const categories=['ריהוט','חשמל','אחר'];
const emptyItem=()=>({name:'',description:'',category:'ריהוט',price:0,original_price:0,status:'available',visible:true,photos:[],legacy_photo:false});

async function api(url,body){
 const isForm=typeof FormData!=='undefined'&&body instanceof FormData;
 const response=await fetch(url,{method:body===undefined?'GET':'POST',headers:body===undefined||isForm?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:isForm?body:JSON.stringify(body),cache:'no-store'});
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'הפעולה נכשלה');
 return data;
}
function Img({url,alt}){
 const [broken,setBroken]=useState(false);
 if(!url||broken)return <div className="admin-img-empty">אין תמונה</div>;
 return <img src={url} alt={alt} onError={()=>setBroken(true)}/>;
}
export default function AdminPanel(){
 const [logged,setLogged]=useState(false),[password,setPassword]=useState(''),[loading,setLoading]=useState(true),
 [items,setItems]=useState([]),[requests,setRequests]=useState([]),[error,setError]=useState(''),
 [notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[editing,setEditing]=useState(null),
 [creating,setCreating]=useState(false),[section,setSection]=useState('items'),[search,setSearch]=useState(''),[uploading,setUploading]=useState(false);
 const pending=requests.filter(x=>x.status==='pending').length;
 const visible=useMemo(()=>items.filter(i=>i.name.includes(search)),[items,search]);
 async function load(){
  const data=await api('/api/admin');setItems(data.items||[]);setRequests(data.requests||[]);setLogged(true);
  return data;
 }
 useEffect(()=>{load().catch(()=>setLogged(false)).finally(()=>setLoading(false))},[]);
 function report(e){setError(e.message||'הפעולה נכשלה');setNotice('')}
 async function login(e){
  e.preventDefault();setBusy(true);setError('');
  try{await api('/api/admin/login',{password});await load();setPassword('')}
  catch(e){report(e)}finally{setBusy(false)}
 }
 async function update(path,data,message){
  setBusy(true);setError('');
  try{const result=await api(path,data);await load();if(message)setNotice(message);return result}
  catch(e){report(e);return null}finally{setBusy(false)}
 }
 function openEditor(item){setEditing({...item,photos:[...(item.photos||[])]});setCreating(false);setNotice('');setError('')}
 async function save(e){
  e.preventDefault();if(!editing)return;
  if(creating){
   const id='item-'+crypto.randomUUID().slice(0,12);
   const result=await update('/api/admin/create',{id,...editing},'הפריט נוצר בהצלחה');
   if(result){setCreating(false);openEditor(result.item)}
  }else{
   const result=await update('/api/admin/item',{id:editing.id,name:editing.name,category:editing.category,
    description:editing.description||'',price:Number(editing.price),original_price:Number(editing.original_price),
    status:editing.status,visible:editing.visible,legacy_photo:editing.legacy_photo,photos:editing.photos},'השינויים נשמרו באתר');
   if(result){setEditing(null)}
  }
 }
 async function uploadPhotos(event){
  const files=Array.from(event.target.files||[]);event.target.value='';
  if(!editing||creating||!files.length)return;
  if((editing.photos?.length||0)+files.length>15){setError('אפשר עד 15 תמונות לפריט');return}
  setUploading(true);setError('');
  let current=editing;
  try{
   for(const file of files){
    if(file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('תמונות חייבות להיות JPG, PNG או WebP, עד 5MB לקובץ');
    const form=new FormData();form.append('id',current.id);form.append('file',file);
    const result=await api('/api/admin/photo',form);
    current={...current,photos:result.item.photos,legacy_photo:false};
    setEditing(current);
   }
   await load();setNotice(files.length===1?'התמונה הועלתה ונשמרה באתר':'התמונות הועלו ונשמרו באתר');
  }catch(e){report(e)}finally{setUploading(false)}
 }
 function movePhoto(index,direction){
  const next=[...editing.photos],target=index+direction;
  if(target<0||target>=next.length)return;
  [next[index],next[target]]=[next[target],next[index]];
  setEditing({...editing,photos:next});
 }
 function removePhoto(index){setEditing({...editing,photos:editing.photos.filter((_,i)=>i!==index)})}
 async function logout(){await update('/api/admin/logout',{});setLogged(false);setPassword('');setEditing(null)}
 return <main className="shell admin dashboard">
  <div className="admin-head"><div><span className="eyebrow">Moving Sale</span><h1>ניהול המכירה</h1><p>עריכת פריטים, תמונות והצעות במקום אחד</p></div><a href="/">לצפייה באתר ←</a></div>
  {loading?<div className="admin-loading">טוענת את ממשק הניהול...</div>:!logged?
   <form className="login" onSubmit={login}><h2>כניסת מנהלת</h2><label>סיסמה<input autoComplete="current-password" required type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert" className="err">{error}</p>}<button className="mainbtn wide" disabled={busy}>{busy?'מתחברת...':'כניסה לניהול'}</button></form>:
   <>
    <div className="admin-toolbar"><div className="admin-tabs">
     <button className={section==='items'?'active':''} onClick={()=>setSection('items')}>ניהול פריטים ({items.length})</button>
     <button className={section==='requests'?'active':''} onClick={()=>setSection('requests')}>שריונים והצעות ({pending} ממתינות)</button>
    </div><button className="admin-logout" onClick={logout}>התנתקות</button></div>
    {error&&<div role="alert" className="admin-alert err">{error}<button onClick={()=>setError('')}>×</button></div>}
    {notice&&<div role="status" className="admin-alert ok">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
    {section==='items'?<>
      <div className="admin-list-head"><div><h2>כל הפריטים</h2><p>לחצי על עריכה כדי לשנות מחירים, טקסט, זמינות או תמונות.</p></div><button className="mainbtn" onClick={()=>{setCreating(true);setEditing(emptyItem());setError('')}}>+ הוספת פריט</button></div>
      <input className="admin-search" placeholder="חיפוש פריט לפי שם..." aria-label="חיפוש פריטים" value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className="admin-product-grid">{visible.map(item=><article className="admin-product" key={item.id}>
       <div className="admin-product-photo">{item.photos?.length?<Img url={item.photos[0]} alt={item.name}/>:<div className="admin-img-empty">{item.legacy_photo?'תמונה קיימת בקטלוג':'אין תמונה'}</div>}</div>
       <div className="admin-product-info"><strong>{item.name}</strong><p>{money(item.price)} · {item.category}</p>
        <span className={item.visible?'admin-chip':'admin-chip inactive'}>{item.visible?statuses[item.status]:'מוסתר מהאתר'}</span>
        <span className="admin-photos-count">{item.photos?.length||0} תמונות שהועלו</span>
       </div><button className="admin-edit-btn" onClick={()=>openEditor(item)}>עריכת הפריט</button>
      </article>)}</div>
      {!visible.length&&<p>לא נמצאו פריטים.</p>}
    </>:<><div className="admin-list-head"><div><h2>שריונים והצעות מחיר</h2><p>אישור בקשה משריין את הפריט ומסמן בקשות מתחרות כנדחות.</p></div></div>
      <div className="admin-list">{requests.length?requests.map(r=><section className="admin-row" key={r.id}>
       <div><strong>{items.find(i=>i.id===r.item_id)?.name||r.item_id}</strong>
        <p>{r.type==='offer'?'הצעת מחיר: '+money(r.offer):'בקשת שריון'} · {r.status==='pending'?'ממתינה':r.status==='accepted'?'אושרה':'נדחתה'}</p>
        <p>{r.person} · <a href={'tel:'+r.phone}>{r.phone}</a></p>{r.message&&<p>{r.message}</p>}
       </div>{r.status==='pending'&&<div className="rowbtns"><button className="mainbtn" disabled={busy} onClick={()=>update('/api/admin/decision',{id:r.id,action:'accept'},'הבקשה אושרה')}>אישור</button><button disabled={busy} onClick={()=>update('/api/admin/decision',{id:r.id,action:'decline'},'הבקשה נדחתה')}>דחייה</button></div>}
      </section>):<p>עדיין לא הגיעו בקשות.</p>}</div>
    </>}
   </>}
  {editing&&<div className="overlay admin-overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy&&!uploading)setEditing(null)}}>
   <div className="admin-editor" role="dialog" aria-modal="true" aria-label={creating?'הוספת פריט':'עריכת פריט'}>
    <div className="admin-editor-header"><div><span className="eyebrow">{creating?'פריט חדש':'עריכת פריט'}</span><h2>{editing.name||'פריט חדש'}</h2></div><button type="button" className="admin-x" onClick={()=>setEditing(null)} disabled={busy||uploading} aria-label="סגירה">×</button></div>
    {error&&<div className="admin-alert err" role="alert">{error}</div>}
    <form onSubmit={save} className="admin-editor-form">
     <div className="admin-form-grid"><label className="full">שם הפריט<input required maxLength={120} value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
      <label>מחיר מבוקש (₪)<input type="number" min="0" max="1000000" required value={editing.price} onChange={e=>setEditing({...editing,price:e.target.value===''?'':Number(e.target.value)})}/></label>
      <label>מחיר מקורי (₪)<input type="number" min="0" max="1000000" required value={editing.original_price} onChange={e=>setEditing({...editing,original_price:e.target.value===''?'':Number(e.target.value)})}/></label>
      <label>קטגוריה<select value={editing.category} onChange={e=>setEditing({...editing,category:e.target.value})}>{[...new Set([...categories,editing.category])].map(c=><option key={c} value={c}>{c}</option>)}</select></label>
      <label>סטטוס<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}>{Object.entries(statuses).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label>
      <label className="full">תיאור הפריט<textarea rows={4} maxLength={1200} value={editing.description||''} placeholder="מידות, מצב, פרטים נוספים..." onChange={e=>setEditing({...editing,description:e.target.value})}/></label>
     </div>
     <div className="admin-visibility"><label className="admin-check"><input type="checkbox" checked={editing.visible!==false} onChange={e=>setEditing({...editing,visible:e.target.checked})}/><span><strong>הפריט מוצג באתר</strong><small>כבוי = הפריט יוסתר מהקטלוג אך יישאר בניהול.</small></span></label></div>
     {!creating&&<div className="admin-media-manager"><h3>ניהול תמונות</h3><p>התמונה הראשונה היא תמונת השער. אפשר להעלות מספר תמונות, לשנות סדר או להסיר.</p>
      <label className="admin-upload-zone"><span>{uploading?'מעלה תמונות...':'+ העלאת תמונות מהמחשב או מהטלפון'}</span><small>JPG / PNG / WebP · עד 5MB לתמונה</small><input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={uploadPhotos} disabled={busy||uploading}/></label>
      {editing.photos?.length>0?<div className="admin-photo-grid">{editing.photos.map((url,i)=><div className="admin-photo" key={url}>
       <Img url={url} alt={editing.name}/><div className="admin-photo-label">{i===0?'תמונה ראשית':`תמונה ${i+1}`}</div>
       <div className="admin-photo-controls"><button type="button" disabled={i===0||busy||uploading} onClick={()=>movePhoto(i,-1)} title="הקדמה">↑</button><button type="button" disabled={i===editing.photos.length-1||busy||uploading} onClick={()=>movePhoto(i,1)} title="איחור">↓</button><button type="button" disabled={busy||uploading} onClick={()=>removePhoto(i)}>הסרה</button></div>
      </div>)}</div>:<p className="hint">עדיין אין תמונות שהועלו דרך האתר.</p>}
      {editing.legacy_photo&&<label className="admin-check admin-legacy"><input type="checkbox" checked={editing.legacy_photo} onChange={e=>setEditing({...editing,legacy_photo:e.target.checked})}/><span><strong>הצגת התמונות הישנות מהקטלוג</strong><small>כבי כדי להסתיר את התמונות הישנות. העלאת תמונה חדשה מחליפה אותן אוטומטית.</small></span></label>}
      {!editing.legacy_photo&&!editing.photos?.length&&<p className="hint">ללא תמונות הפריט יוצג עם תמונת placeholder.</p>}
     </div>}
     <div className="admin-editor-actions"><button type="button" onClick={()=>setEditing(null)} disabled={busy||uploading}>ביטול</button><button className="mainbtn" disabled={busy||uploading}>{busy?'שומרת...':creating?'יצירת פריט':'שמירת כל השינויים'}</button></div>
     {!creating&&<p className="hint">העלאת תמונה נשמרת מיד. שינויים אחרים, כולל הסרה וסדר תמונות, נשמרים בלחיצה על ״שמירת כל השינויים״.</p>}
    </form>
   </div>
  </div>}
 </main>;
}
