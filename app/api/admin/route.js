import {isAdmin} from '@/lib/auth';import {db,fail,adminSecret} from '@/lib/db';
export async function GET(){if(!await isAdmin())return Response.json({error:'אין הרשאה'},{status:401});try{const {data,error}=await db().rpc('admin_sale_data',{p_secret:adminSecret()});if(error)throw error;return Response.json(data,{headers:{'Cache-Control':'no-store'}})}catch(e){return fail(e)}}
