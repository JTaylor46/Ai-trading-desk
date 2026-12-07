import { randomUUID } from "node:crypto";
import { and,desc,eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { accumulationContributions,accumulationPlans,marketCandles,portfolioAccounts } from "@/lib/db/schema";
import { planAccumulation } from "@/lib/workflows/accumulation";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null),accountId=body?.accountId,amount=Number(body?.contributionAmount);
 if(typeof accountId!=="string"||!Number.isFinite(amount)||amount<=0)return NextResponse.json({error:"accountId and positive contributionAmount required"},{status:400});
 const db=getDb(),account=(await db.select().from(portfolioAccounts).where(eq(portfolioAccounts.id,accountId)).limit(1))[0];
 if(!account||account.workflow!=="accumulation"||account.mode!=="paper")return NextResponse.json({error:"Accumulation paper account not found"},{status:404});
 const plans=await db.select().from(accumulationPlans).where(and(eq(accumulationPlans.accountId,accountId),eq(accumulationPlans.enabled,true)));
 if(!plans.length)return NextResponse.json({error:"No enabled accumulation plans configured"},{status:409});
 const latest=await db.select().from(marketCandles).orderBy(desc(marketCandles.openTime)).limit(1000),priceMap=new Map<string,number>();
 for(const c of latest)if(!priceMap.has(c.symbol))priceMap.set(c.symbol,Number(c.close));
 try{
  const allocations=plans.map(p=>({symbol:p.symbol,targetWeightPct:Number(p.targetWeightPct),price:priceMap.get(p.symbol)??0}));
  const proposal=planAccumulation(amount,allocations);
  const records=proposal.map(p=>({id:randomUUID(),planId:plans.find(x=>x.symbol===p.symbol)!.id,symbol:p.symbol,amount:String(p.amount),units:String(p.units),executionPrice:String(p.price),status:"planned"} as const));
  await db.insert(accumulationContributions).values(records);
  return NextResponse.json({created:true,mode:"paper",status:"planned_for_review",contributions:proposal,execution:"No purchase is made automatically. Review and approve each paper contribution."},{status:201});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Unable to plan accumulation"},{status:422});}
}
