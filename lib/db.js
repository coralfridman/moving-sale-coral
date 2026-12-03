import {createClient} from '@supabase/supabase-js';
export function db(){if(!process.env.SUPABASE_URL||!process.env.SUPABASE_PUBLISHABLE_KEY)throw Error('Backend not configured');return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})}
export async function products(){const {data,error}=await db().from('items').select('*').eq('visible',true).order('position');if(error)throw error;return data}
export function fail(error){console.error(error);return Response.json({error:'שגיאה בשרת. נסי שוב מאוחר יותר.'},{status:500})}
export function adminSecret(){if(!process.env.SALE_API_SECRET)throw Error('Missing server API secret');return process.env.SALE_API_SECRET}
