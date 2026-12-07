"use client";
import { FormEvent,useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";
export default function ForgotPasswordPage(){
 const [email,setEmail]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");setMessage("");try{const r=await authClient.requestPasswordReset({email,redirectTo:`${window.location.origin}/auth/reset-password`});if(r.error)setError(r.error.message??"Unable to request a reset");else setMessage("If this address has an account, a password reset email will arrive shortly.");}catch{setError("Unable to request a reset. Try again shortly.");}finally{setBusy(false);}}
 return <main className="mx-auto flex min-h-screen max-w-md items-center px-6"><section className="panel w-full p-8"><h1 className="text-2xl font-semibold">Reset password</h1><p className="muted mt-2 text-sm">Enter your authorised email address.</p><form onSubmit={submit} className="mt-6 space-y-4"><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3"/>{message&&<p className="text-sm text-lime-200">{message}</p>}{error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}<button disabled={busy} className="w-full rounded-lg bg-lime-300 px-4 py-3 font-semibold text-slate-950">{busy?"Sending…":"Send reset link"}</button></form><Link href="/auth/sign-in" className="mt-5 inline-block text-sm text-lime-200">Back to sign in</Link></section></main>;
}
