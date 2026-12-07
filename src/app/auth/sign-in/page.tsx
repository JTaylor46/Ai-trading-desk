"use client";

import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function SignInPage() {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) setError(result.error.message ?? "Sign-in failed");
      else window.location.assign("/");
    } catch { setError("Unable to sign in. Check your details and try again."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
    <section className="panel w-full p-8">
      <p className="text-xs uppercase tracking-[.2em] text-lime-200">Private workspace</p>
      <h1 className="mt-3 text-3xl font-semibold">AI Trading Desk</h1>
      <p className="muted mt-2 text-sm">Sign in to access your paper-trading environment.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <label className="block text-sm">Email<input autoComplete="username" type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 outline-none focus:border-lime-300" /></label>
        <label className="block text-sm">Password<input autoComplete="current-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 outline-none focus:border-lime-300" /></label>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-lime-300 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="muted mt-5 text-xs">Account registration is disabled. Access is invitation-only.</p>
    </section>
  </main>;
}
