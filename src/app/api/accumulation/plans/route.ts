import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { accumulationPlans,portfolioAccounts } from "@/lib/db/schema";
export const runtime="nodejs";
const planInput=z.object({symbol:z.enum(["XRP","XLM","HBAR","XDC"]),targetWeightPct:z.number().positive().max(1),cadence:z.enum(["daily","weekly","monthly","manual"]),contributionAmount:z.number().nonnegative()});
export async function GET(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const accountId=request.nextUrl.searchParams.get("accountId");if(!accountId)return NextResponse.json({error:"accountId required"},{status:400});
 const rows=await getDb().select().from(accumulationPlans).where(eq(accumulationPlans.accountId,accountId));
 return NextResponse.json({plans:rows});
}
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null),accountId=body?.accountId;
 if(typeof accountId!=="string")return NextResponse.json({error:"accountId is required"},{status:400});
 const parsed=z.array(planInput).min(1).max(7).safeParse(body?.plans);
 if(!parsed.success)return NextResponse.json({error:"Invalid accumulation plans",issues:parsed.error.flatten()},{status:400});
 const account=(await getDb().select().from(portfolioAccounts).where(eq(portfolioAccounts.id,accountId)).limit(1))[0];
 if(!account||account.workflow!=="accumulation"||account.mode!=="paper")return NextResponse.json({error:"Accumulation paper account not found"},{status:404});
 const total=parsed.data.reduce((s,p)=>s+p.targetWeightPct,0);
 if(Math.abs(total-1)>0.0001)return NextResponse.json({error:"Target weights must sum to 1.0"},{status:400});
 const values=parsed.data.map(p=>({id:randomUUID(),accountId,symbol:p.symbol,targetWeightPct:String(p.targetWeightPct),cadence:p.cadence,contributionAmount:String(p.contributionAmount),enabled:true}));
 await getDb().insert(accumulationPlans).values(values);
 return NextResponse.json({created:true,plans:values},{status:201});
}
