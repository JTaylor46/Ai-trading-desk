"use client";
import { FormEvent,useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
export default function SignInPage(){
 const router=useRouter();
 const [email,setEmail]=useState(""),[otp,setOtp]=useState(""),[sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 async function sendCode(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   const result=await authClient.emailOtp.sendVerificationOtp({email,type:"sign-in"});
   if(result.error)setError(result.error.message??"Unable to send sign-in code");
   else{setSent(true);setMessage("A one-time sign-in code has been sent if this address is authorised.");}
  }catch{setError("Unable to send a sign-in code. Try again shortly.");}
  finally{setBusy(false);}
 }
 async function signIn(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");
  try{
   const result=await authClient.signIn.emailOtp({email,otp});
   if(result.error)setError(result.error.message??"Sign-in failed");
   else router.push("/");
  }catch{setError("The code could not be verified. Request a new code and try again.");}
  finally{setBusy(false);}
 }
 return <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
  <section className="panel w-full p-8">
   <p className="text-xs uppercase tracking-[.2em] text-lime-200">Private workspace</p>
   <h1 className="mt-3 text-3xl font-semibold">AI Trading Desk</h1>
   <p className="muted mt-2 text-sm">Sign in with your authorised email address.</p>
   {!sent?<form onSubmit={sendCode} className="mt-7 space-y-4">
    <label className="block text-sm">Email address<input autoComplete="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 outline-none focus:border-lime-300"/></label>
    {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
    <button disabled={busy} className="w-full rounded-lg bg-lime-300 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy?"Sending…":"Send sign-in code"}</button>
   </form>:<form onSubmit={signIn} className="mt-7 space-y-4">
    <p className="text-sm text-slate-300">Code sent to <strong>{email}</strong></p>
    <label className="block text-sm">One-time code<input autoComplete="one-time-code" inputMode="numeric" required minLength={6} maxLength={8} value={otp} onChange={e=>setOtp(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 tracking-[.25em] outline-none focus:border-lime-300"/></label>
    {message&&<p className="text-sm text-lime-200">{message}</p>}
    {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
    <button disabled={busy} className="w-full rounded-lg bg-lime-300 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy?"Verifying…":"Verify and sign in"}</button>
    <button type="button" onClick={()=>{setSent(false);setOtp("");setError("");}} className="w-full text-sm text-slate-400 hover:text-white">Use a different email</button>
   </form>}
   <p className="muted mt-5 text-xs">Registration is disabled. Only provisioned users can access this workspace.</p>
  </section>
 </main>;
}
