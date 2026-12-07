"use client";
import { FormEvent,useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
export default function ResetPasswordPage(){
 const router=useRouter(),[token,setToken]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{setToken(new URLSearchParams(window.location.search).get("token")??"");},[]);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");try{if(!token)throw new Error("The reset link is missing or expired.");const r=await authClient.resetPassword({newPassword:password,token});if(r.error)setError(r.error.message??"Password reset failed");else router.push("/auth/sign-in");}catch(err){setError(err instanceof Error?err.message:"Password reset failed");}finally{setBusy(false);}}
 return <main className="mx-auto flex min-h-screen max-w-md items-center px-6"><section className="panel w-full p-8"><h1 className="text-2xl font-semibold">Choose a new password</h1><p className="muted mt-2 text-sm">Use at least 12 characters.</p><form onSubmit={submit} className="mt-6 space-y-4"><input type="password" required minLength={12} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="New password" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3"/>{error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}<button disabled={busy||!token} className="w-full rounded-lg bg-lime-300 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy?"Updating…":"Update password"}</button></form><Link href="/auth/sign-in" className="mt-5 inline-block text-sm text-lime-200">Back to sign in</Link></section></main>;
}
