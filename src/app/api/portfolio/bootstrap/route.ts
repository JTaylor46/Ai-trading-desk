import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { portfolioAccounts,riskSettings } from "@/lib/db/schema";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null);
 const active=Number(body?.activeEquity),accumulation=Number(body?.accumulationEquity);
 if(!Number.isFinite(active)||!Number.isFinite(accumulation)||active<=0||accumulation<=0)return NextResponse.json({error:"Provide positive activeEquity and accumulationEquity values in the account quote currency."},{status:400});
 const db=getDb(),ids={active:randomUUID(),accumulation:randomUUID()};
 const existing=await db.select().from(portfolioAccounts).limit(1);
 if(existing.length)return NextResponse.json({error:"Paper accounts already exist. Use account settings rather than bootstrapping twice."},{status:409});
 await db.insert(portfolioAccounts).values([
  {id:ids.active,name:"Active trading paper account",workflow:"active",mode:"paper",cashBalance:String(active),equity:String(active),peakEquity:String(active),dayStartEquity:String(active)},
  {id:ids.accumulation,name:"Long-term accumulation paper account",workflow:"accumulation",mode:"paper",cashBalance:String(accumulation),equity:String(accumulation),peakEquity:String(accumulation),dayStartEquity:String(accumulation)}
 ]);
 await db.insert(riskSettings).values({id:randomUUID(),accountId:ids.active});
 return NextResponse.json({created:true,mode:"paper",accounts:ids},{status:201});
}
