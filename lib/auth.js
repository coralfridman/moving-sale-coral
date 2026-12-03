import {SignJWT,jwtVerify} from 'jose';import {cookies} from 'next/headers';import {timingSafeEqual} from 'node:crypto';
const name='sale_admin';
function key(){const k=process.env.SESSION_SECRET;if(!k||k.length<32)throw Error('SESSION_SECRET missing');return new TextEncoder().encode(k)}
export function equal(a,b){const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)}
export async function isAdmin(){try{const token=(await cookies()).get(name)?.value;if(!token)return false;const {payload}=await jwtVerify(token,key(),{issuer:'moving-sale',audience:'admin'});return payload.role==='admin'}catch{return false}}
export async function session(){return new SignJWT({role:'admin'}).setProtectedHeader({alg:'HS256'}).setIssuer('moving-sale').setAudience('admin').setIssuedAt().setExpirationTime('12h').sign(key())}
export function sameOrigin(req){const origin=req.headers.get('origin');if(!origin)return false;try{return new URL(origin).host===new URL(req.url).host}catch{return false}}
export function setSessionCookie(res,token){res.headers.append('Set-Cookie',name+'='+token+'; Path=/; Max-Age=43200; HttpOnly; SameSite=Strict'+(process.env.NODE_ENV==='production'?'; Secure':''))}
export function clearSessionCookie(res){res.headers.append('Set-Cookie',name+'=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict'+(process.env.NODE_ENV==='production'?'; Secure':''))}
