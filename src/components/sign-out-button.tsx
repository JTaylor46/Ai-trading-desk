"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
export function SignOutButton(){
 const router=useRouter();
 const [busy,setBusy]=useState(false);
 return <button disabled={busy} onClick={async()=>{setBusy(true);try{await authClient.signOut();router.push("/auth/sign-in");}finally{setBusy(false);}}} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-lime-300/60">{busy?"Signing out…":"Sign out"}</button>;
}
