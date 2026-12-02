import {configured,checkOrigin,readFlow,readSession,portal,notConfigured} from '../../../lib/server';
export const runtime='nodejs';
export async function POST(req:Request){
 if(!configured())return notConfigured();
 if(!checkOrigin(req))return new Response('Forbidden',{status:403});
 const f=await readFlow();if(!f?.requestId||!f.browserSession)return new Response('Expired',{status:410});
 try{
  const body=await req.json();if(body.requestId!==f.requestId)return new Response('Request changed',{status:409});
  const s=await readSession();if(f.scope==='profile'&&(!s||s.sid!==f.sid||s.subject!==f.subject))return new Response('Session changed',{status:409});
  const result=await portal('/api/portal/requests/'+f.requestId+'/status',f.browserSession);
  if(result.id!==f.requestId||!['PENDING','APPROVED','DENIED','EXPIRED','COMPLETED'].includes(result.status))return new Response('Invalid status',{status:502});
  return Response.json({status:result.status,scanned:result.scanned===true},{headers:{'Cache-Control':'no-store'}});
 }catch{return new Response('Status unavailable',{status:502});}
}
