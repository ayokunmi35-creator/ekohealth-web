import { randomBytes, createHash, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto';
export const fields = ['full_name','date_of_birth','email','phone_number'] as const;
export type Field = typeof fields[number];
export type Identity = Partial<Record<Field,string>>;
export type Scope = 'login'|'profile';
export type Session = {subject:string; sid:string; expires:number; identity?:Identity; registered?:boolean; browserSession?:string; loginRequest?:string};
export type Flow = {state:string; verifier:string; scope:Scope; expires:number; sid?:string; subject?:string; requestId?:string; qrPayload?:string; reference?:string; browserSession?:string; offline?:{lagId:string;deviceId:string;challenge:string}};
export const random = () => randomBytes(32).toString('base64url');
export const challenge = (verifier:string) => createHash('sha256').update(verifier,'ascii').digest('base64url');
export function equal(a:string,b:string) {const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);}
export function keyFromHex(s:string){if(!/^[a-f0-9]{64}$/.test(s))throw Error('Invalid session secret');return Buffer.from(s,'hex');}
export function seal(value:object,key:Buffer,purpose:string){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from(purpose));const data=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),data]).toString('base64url');}
export function open<T extends {expires:number}>(token:string|undefined,key:Buffer,purpose:string,now=Date.now()):T|null{try{if(!token||token.length>3900)return null;const b=Buffer.from(token,'base64url');if(b.length<29)return null;const d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAAD(Buffer.from(purpose));d.setAuthTag(b.subarray(12,28));const value=JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8'));return typeof value.expires==='number'&&value.expires>now?value:null;}catch{return null;}}
export function validIdentity(raw:unknown):Identity {if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid identity');const out:Identity={};const record=raw as Record<string,unknown>;if(Object.keys(record).some(k=>!fields.includes(k as Field)))throw Error('Unexpected attributes');for(const f of fields){const v=record[f];if(v===undefined)continue;if(typeof v!=='string'||v.length>(f==='email'?254: f==='full_name'?160:40)||/[\x00-\x1f\x7f]/.test(v))throw Error('Invalid attribute');out[f]=v;}if(out.date_of_birth&&!/^\d{4}-\d{2}-\d{2}$/.test(out.date_of_birth))throw Error('Invalid date');return out;}
export function validateExchange(raw:unknown,scope:Scope,expected?:string){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid response');const r=raw as Record<string,unknown>;if(r.scope!==scope||typeof r.subject!=='string'||!r.subject||r.subject.length>128||/[\x00-\x1f\x7f]/.test(r.subject)|| (expected!==undefined&&!equal(r.subject,expected)))throw Error('Invalid subject/scope');if(scope==='login'){if(r.identity!==undefined)throw Error('Unconsented identity');return {subject:r.subject};}return {subject:r.subject,identity:validIdentity(r.identity)};}

// Only trust the configured public origin, never the reverse proxy Host header.
// Fetch Metadata is browser-controlled; reject cross-origin and same-site siblings.
export function isTrustedFormOrigin(headers:Headers,site:string):boolean {
 const origin=headers.get('origin');
 const fetchSite=headers.get('sec-fetch-site');
 if(fetchSite!==null && fetchSite!=='same-origin')return false;
 if(origin!==null && origin!=='null')return origin===site;
 // A privacy policy may suppress Origin; a same-origin Fetch Metadata header
 // is sufficient in modern browsers. Explicit opaque origins otherwise fail closed.
 if(fetchSite==='same-origin')return true;
 if(origin==='null')return false;
 const referrer=headers.get('referer');
 if(!referrer)return false;
 try{return new URL(referrer).origin===site}catch{return false}
}
