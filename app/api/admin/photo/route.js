import {db,fail,adminSecret} from '@/lib/db';
import {isAdmin,sameOrigin} from '@/lib/auth';
import {put,del} from '@vercel/blob';
export async function POST(req){
 if(!await isAdmin())return Response.json({error:'אין הרשאה'},{status:401});
 if(!sameOrigin(req))return Response.json({error:'בקשה לא מורשית'},{status:403});
 let newUrl=null;
 try{
  const form=await req.formData(),id=String(form.get('id')||''),file=form.get('file');
  if(!/^[a-z0-9-]{1,60}$/.test(id)||!file||typeof file.arrayBuffer!=='function'||
   file.size>5242880||file.size<1||!['image/jpeg','image/png','image/webp'].includes(file.type))return Response.json({error:'יש לבחור תמונת JPG, PNG או WebP עד 5MB'},{status:400});
  const c=db();const {data:adminData,error:readError}=await c.rpc('admin_sale_data',{p_secret:adminSecret()});
  if(readError)throw readError;
  const item=(adminData.items||[]).find(x=>x.id===id);
  if(!item)return Response.json({error:'הפריט לא נמצא'},{status:404});
  if((item.photos||[]).length>=15)return Response.json({error:'אפשר להעלות עד 15 תמונות לפריט'},{status:400});
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
  const uploaded=await put('sale-items/'+id+'/'+crypto.randomUUID()+'.'+ext,file,{access:'public',contentType:file.type,addRandomSuffix:false});
  newUrl=uploaded.url;
  const {data,error}=await c.rpc('admin_update_item',{p_secret:adminSecret(),item_id:id,updated_photos:[...(item.photos||[]),newUrl],updated_legacy_photo:false});
  if(error)throw error;
  return Response.json({ok:true,url:newUrl,item:data});
 }catch(e){
  if(newUrl)try{await del(newUrl)}catch{}
  return fail(e);
 }
}
