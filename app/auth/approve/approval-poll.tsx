'use client';
import {useEffect,useRef,useState} from 'react';
export default function ApprovalPoll({requestId,expires}:{requestId:string;expires:number}){
 const [message,setMessage]=useState('Waiting for you to scan the QR code…');
 const form=useRef<HTMLFormElement>(null);
 const submitted=useRef(false);
 useEffect(()=>{
  let stopped=false;let timer:ReturnType<typeof setTimeout>|undefined;
  const controller=new AbortController();
  const poll=async()=>{
   if(stopped||submitted.current)return;
   if(Date.now()>=expires){window.location.replace('/?error=expired');return;}
   try{
    const response=await fetch('/auth/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId}),cache:'no-store',credentials:'same-origin',signal:controller.signal});
    if(stopped)return;
    if(response.status===410){window.location.replace('/?error=expired');return;}
    if(response.status===409){window.location.replace('/?error=state');return;}
    if(!response.ok)throw Error('Status unavailable');
    const state=await response.json();
    if(stopped||submitted.current)return;
    if(state.status==='APPROVED'||state.status==='DENIED'||state.status==='EXPIRED'){
     submitted.current=true;
     setMessage(state.status==='APPROVED'?'Approved. Signing you in…':state.status==='DENIED'?'Request declined. Returning…':'Request expired.');
     form.current?.requestSubmit();return;
    }
    if(state.status!=='PENDING'){window.location.replace('/?error=state');return;}
    setMessage(state.scanned?'QR scanned. Confirm the request on your phone.':'Waiting for you to scan the QR code…');
   }catch{if(stopped)return;setMessage('Checking connection. Retrying automatically…');}
   if(!stopped)timer=setTimeout(poll,2500);
  };
  void poll();return()=>{stopped=true;controller.abort();if(timer)clearTimeout(timer)};
 },[requestId,expires]);
 return <div className="rounded-xl bg-[#edf7f2] p-4 mt-4">
 <p role="status" aria-live="polite" className="font-bold text-sm text-[#006b3f]">{message}</p>
 <p className="muted text-xs mt-2">This page continues automatically after approval on your phone.</p>
 <form ref={form} method="post" action="/callback" hidden><input type="hidden" name="request_id" value={requestId}/></form>
 <noscript><p>Enable JavaScript to continue automatically.</p></noscript></div>;
}
