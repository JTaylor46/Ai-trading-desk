"use client";
import { FormEvent,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
export default function SignInPage(){
 const router=useRouter(),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");
  try{const result=await authClient.signIn.email({email,password,rememberMe:true});if(result.error)setError(result.error.message??"Sign-in failed");else router.push("/");}
  catch{setError("Unable to sign in. Check your details and try again.");}
  finally{setBusy(false);}
 }
 return <main className="mx-auto flex min-h-screen max-w-md items-center px-6"><section className="panel w-full p-8">
  <p className="text-xs uppercase tracking-[.2em] text-lime-200">Private workspace</p><h1 className="mt-3 text-3xl font-semibold">AI Trading Desk</h1><p className="muted mt-2 text-sm">Sign in with your authorised account.</p>
  <form onSubmit={submit} className="mt-7 space-y-4">
   <label className="block text-sm">Email address<input autoComplete="username" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 outline-none focus:border-lime-300"/></label>
   <label className="block text-sm">Password<input autoComplete="current-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 outline-none focus:border-lime-300"/></label>
   {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
   <button disabled={busy} className="w-full rounded-lg bg-lime-300 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy?"Signing in…":"Sign in"}</button>
  </form>
  <div className="mt-4 flex justify-between text-sm"><Link href="/auth/forgot-password" className="text-lime-200 hover:underline">Forgot password?</Link><span className="text-slate-500">Invited users only</span></div>
  <p className="muted mt-5 text-xs">Registration is disabled. Only provisioned users can access this workspace.</p>
 </section></main>;
}
