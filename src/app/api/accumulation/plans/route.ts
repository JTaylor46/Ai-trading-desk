import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { accumulationPlans,portfolioAccounts } from "@/lib/db/schema";
export const runtime="nodejs";
export async function GET(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const accountId=request.nextUrl.searchParams.get("accountId");if(!accountId)return NextResponse.json({error:"accountId required"},{status:400});
 const rows=await getDb().select().from(accumulationPlans).where(eq(accumulationPlans.accountId,accountId));
 return NextResponse.json({plans:rows});
}
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null),accountId=body?.accountId;
 const items:Record<string,unknown>[] = Array.isArray(body?.plans) ? body.plans.filter((p:unknown):p is Record<string,unknown>=>typeof p==="object"&&p!==null) : [];
 if(typeof accountId!=="string"||items.length<1||items.length>7)return NextResponse.json({error:"accountId and 1-7 plans are required"},{status:400});
 const account=(await getDb().select().from(portfolioAccounts).where(eq(portfolioAccounts.id,accountId)).limit(1))[0];
 if(!account||account.workflow!=="accumulation"||account.mode!=="paper")return NextResponse.json({error:"Accumulation paper account not found"},{status:404});
 const total=items.reduce((s,p)=>s+Number(p.targetWeightPct),0);
 if(Math.abs(total-1)>0.0001)return NextResponse.json({error:"Target weights must sum to 1.0"},{status:400});
 const allowed=["XRP","XLM","HBAR","XDC"];
 const values=items.map((p)=>({id:randomUUID(),accountId,symbol:String(p.symbol).toUpperCase(),targetWeightPct:String(p.targetWeightPct),cadence:p.cadence,contributionAmount:String(p.contributionAmount),enabled:true}));
 if(values.some(v=>!allowed.includes(v.symbol)||!["daily","weekly","monthly","manual"].includes(v.cadence)||!Number.isFinite(Number(v.targetWeightPct))||Number(v.targetWeightPct)<=0||!Number.isFinite(Number(v.contributionAmount))||Number(v.contributionAmount)<0))return NextResponse.json({error:"Invalid asset, cadence, target weight or contribution amount"},{status:400});
 await getDb().insert(accumulationPlans).values(values);
 return NextResponse.json({created:true,plans:values},{status:201});
}
