import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { portfolioAccounts } from "@/lib/db/schema";
export const runtime="nodejs";
export async function GET(){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const rows=await getDb().select({id:portfolioAccounts.id,name:portfolioAccounts.name,workflow:portfolioAccounts.workflow,mode:portfolioAccounts.mode,equity:portfolioAccounts.equity,enabled:portfolioAccounts.enabled}).from(portfolioAccounts);
 return NextResponse.json({accounts:rows});
}
