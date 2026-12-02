import { readFlow } from '../../../lib/server';
import QRCode from 'qrcode';
import ApprovalPoll from './approval-poll';
export const dynamic='force-dynamic';
export default async function Approve(){
 const f=await readFlow();
 if(!f?.qrPayload||!f.requestId)return <main className="panel p-8 m-8"><h1>Request expired</h1><a href="/">Start again</a></main>;
 const qr=await QRCode.toDataURL(f.qrPayload,{width:280,margin:2,errorCorrectionLevel:'M'});
 return <main className="panel p-8 m-8 max-w-lg mx-auto text-center">
 <h1 className="text-2xl font-bold">{f.scope==='login'?'Sign in with LagID Auth':'Approve profile sharing'}</h1>
 <p className="my-4">Open LagID Auth on your phone, scan this QR code and approve the request.</p>
 <img src={qr} alt="LagID Auth approval QR code" width={280} height={280} className="mx-auto"/>
 <p className="my-4">Reference: <strong>{f.reference}</strong></p>
 <ApprovalPoll requestId={f.requestId} expires={f.expires}/>
 <form action="/auth/cancel" method="post" className="mt-4"><input type="hidden" name="request_id" value={f.requestId}/><button className="secondary">Cancel</button></form>
 {f.scope==='login'&&<a href="/auth/offline" className="block mt-4 text-sm text-[#087e72] font-bold">Phone offline? Use an offline code instead</a>}
 </main>;
}
