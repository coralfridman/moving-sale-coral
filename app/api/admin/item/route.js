import {db,fail,adminSecret} from '@/lib/db';
import {isAdmin,sameOrigin} from '@/lib/auth';
import {validStatus} from '@/lib/validation.mjs';

export async function POST(req){
 if(!await isAdmin())return Response.json({error:'אין הרשאה'},{status:401});
 if(!sameOrigin(req))return Response.json({error:'בקשה לא מורשית'},{status:403});
 try{
  const x=await req.json();
  if(typeof x.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(x.id))return Response.json({error:'מזהה פריט לא תקין'},{status:400});
  const args={p_secret:adminSecret(),item_id:x.id};
  if(x.status!==undefined){if(!validStatus(x.status))return Response.json({error:'סטטוס לא תקין'},{status:400});args.updated_status=x.status}
  if(x.name!==undefined){if(typeof x.name!=='string'||!x.name.trim()||x.name.length>120)return Response.json({error:'שם פריט לא תקין'},{status:400});args.updated_name=x.name.trim()}
  if(x.description!==undefined){if(typeof x.description!=='string'||x.description.length>1200)return Response.json({error:'תיאור ארוך מדי'},{status:400});args.updated_description=x.description.trim()}
  if(x.category!==undefined){if(typeof x.category!=='string'||!x.category.trim()||x.category.length>50)return Response.json({error:'קטגוריה לא תקינה'},{status:400});args.updated_category=x.category.trim()}
  for(const [key,arg] of [['price','updated_price'],['original_price','updated_original_price']]){
   if(x[key]!==undefined){if(!Number.isInteger(x[key])||x[key]<0||x[key]>1000000)return Response.json({error:'מחיר לא תקין'},{status:400});args[arg]=x[key]}
  }
  for(const [key,arg] of [['visible','updated_visible'],['legacy_photo','updated_legacy_photo']]){
   if(x[key]!==undefined){if(typeof x[key]!=='boolean')return Response.json({error:'ערך לא תקין'},{status:400});args[arg]=x[key]}
  }
  if(x.photos!==undefined){
   if(!Array.isArray(x.photos)||x.photos.length>15||!x.photos.every(s=>typeof s==='string'&&s.startsWith('https://')&&s.length<=1200))return Response.json({error:'רשימת תמונות לא תקינה'},{status:400});
   args.updated_photos=x.photos;
  }
  if(Object.keys(args).length===2)return Response.json({error:'אין שדות לעדכון'},{status:400});
  const {data,error}=await db().rpc('admin_update_item',args);
  if(error)throw error;
  return Response.json({ok:true,item:data});
 }catch(e){return fail(e)}
}
