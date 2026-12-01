import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { keyFromHex, seal, open, type Session, type Flow } from './protocol';
const SESSION='ekohealth_session', FLOW='ekohealth_flow';
function origin(v:string|undefined){if(!v)throw Error('Missing origin');const u=new URL(v);if(u.origin!==v||u.username||u.password)throw Error('Origin must be exact');if(u.protocol!=='https:'&&!(process.env.NODE_ENV!=='production'&&u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('HTTPS required');return u.origin;}
export function config(){const site=origin(process.env.EKOHEALTH_ORIGIN),auth=origin(process.env.LAGID_AUTH_ORIGIN);const client=process.env.LAGID_AUTH_CLIENT_ID||'ekohealth',secret=process.env.LAGID_AUTH_CLIENT_SECRET;if(!/^[A-Za-z0-9_-]{1,64}$/.test(client)||!secret||!/^[A-Za-z0-9_-]{32,256}$/.test(secret))throw Error('Invalid client config');return {site,auth,client,secret,key:keyFromHex(process.env.EKOHEALTH_SESSION_SECRET||''),callback:site+'/callback'};}
export function configured(){try{config();return true}catch{return false}}
export async function readSession(){try{const c=config();return open<Session>((await cookies()).get(SESSION)?.value,c.key,SESSION)}catch{return null}}
export async function readFlow(){try{const c=config();return open<Flow>((await cookies()).get(FLOW)?.value,c.key,FLOW)}catch{return null}}
function options(maxAge:number){return {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge};}
export function setSession(r:NextResponse,s:Session){const token=seal(s,config().key,SESSION);if(token.length>3900)throw Error('Session too large');r.cookies.set(SESSION,token,options(Math.max(1,Math.floor((s.expires-Date.now())/1000))));}
export function setFlow(r:NextResponse,f:Flow){r.cookies.set(FLOW,seal(f,config().key,FLOW),options(300));}
export function clearFlow(r:NextResponse){r.cookies.set(FLOW,'',options(0));}
export function clearSession(r:NextResponse){r.cookies.set(SESSION,'',options(0));clearFlow(r);}
export function redirect(path:string){return NextResponse.redirect(new URL(path,config().site),303);}
export function checkOrigin(req:Request){return req.headers.get('origin')===config().site;}
export function notConfigured(){return new Response('EkoHealth is awaiting its LagID Auth integration settings.',{status:503,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});}
