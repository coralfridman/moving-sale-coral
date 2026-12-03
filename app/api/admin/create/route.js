import {db,fail,adminSecret} from '@/lib/db';
import {isAdmin,sameOrigin} from '@/lib/auth';
export async function POST(req){
 if(!await isAdmin())return Response.json({error:'אין הרשאה'},{status:401});
 if(!sameOrigin(req))return Response.json({error:'בקשה לא מורשית'},{status:403});
 try{
  const x=await req.json();
  if(typeof x.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(x.id)||typeof x.name!=='string'||!x.name.trim()||x.name.length>120||
   !Number.isInteger(x.price)||x.price<0||x.price>1000000||
   !Number.isInteger(x.original_price)||x.original_price<0||x.original_price>1000000||
   typeof x.category!=='string'||!x.category.trim()||x.category.length>50||
   typeof x.description!=='string'||x.description.length>1200)return Response.json({error:'פרטי הפריט אינם תקינים'},{status:400});
  const {data,error}=await db().rpc('admin_create_item',{p_secret:adminSecret(),item_id:x.id,item_name:x.name.trim(),item_price:x.price,item_original_price:x.original_price,item_category:x.category.trim(),item_description:x.description.trim(),item_visible:x.visible!==false});
  if(error){if(error.code==='23505')return Response.json({error:'פריט בשם זה כבר קיים'},{status:409});throw error}
  return Response.json({ok:true,item:data},{status:201});
 }catch(e){return fail(e)}
}
