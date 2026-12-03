import {createClient} from '@supabase/supabase-js';
export function db(){if(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)throw Error('Backend not configured');return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})}
export async function products(){const {data,error}=await db().from('items').select('*').order('position');if(error)throw error;return data}
export function fail(error){console.error(error);return Response.json({error:'שגיאה בשרת. נסי שוב מאוחר יותר.'},{status:500})}
