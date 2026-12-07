import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { auditEvents,portfolioAccounts,riskSettings } from "@/lib/db/schema";
export const runtime="nodejs";
const limits=z.object({
 maxPositionPct:z.number().min(0.001).max(1).optional(),
 maxGrossExposurePct:z.number().min(0.01).max(1).optional(),
 maxDailyLossPct:z.number().min(0.001).max(0.2).optional(),
 maxDrawdownPct:z.number().min(0.01).max(0.5).optional(),
 maxConcurrentPositions:z.number().int().min(1).max(20).optional(),
 maxSymbolExposurePct:z.number().min(0.001).max(1).optional()
}).refine(v=>Object.keys(v).length>0,"At least one risk limit is required");
export async function GET(){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const rows=await getDb().select({accountId:riskSettings.accountId,maxPositionPct:riskSettings.maxPositionPct,maxGrossExposurePct:riskSettings.maxGrossExposurePct,maxDailyLossPct:riskSettings.maxDailyLossPct,maxDrawdownPct:riskSettings.maxDrawdownPct,maxConcurrentPositions:riskSettings.maxConcurrentPositions,maxSymbolExposurePct:riskSettings.maxSymbolExposurePct,updatedAt:riskSettings.updatedAt}).from(riskSettings);
 return NextResponse.json({settings:rows});
}
export async function PATCH(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null),accountId=body?.accountId;
 if(typeof accountId!=="string")return NextResponse.json({error:"accountId is required"},{status:400});
 const parsed=limits.safeParse(body?.limits);if(!parsed.success)return NextResponse.json({error:"Invalid risk limits",issues:parsed.error.flatten()},{status:400});
 const db=getDb(),account=(await db.select().from(portfolioAccounts).where(eq(portfolioAccounts.id,accountId)).limit(1))[0];
 if(!account||account.workflow!=="active"||account.mode!=="paper")return NextResponse.json({error:"Active paper account not found"},{status:404});
 const current=(await db.select().from(riskSettings).where(eq(riskSettings.accountId,accountId)).limit(1))[0];
 if(!current)return NextResponse.json({error:"Risk settings not initialized"},{status:409});
 const next={...current,...parsed.data};
 if(Number(next.maxPositionPct)>Number(next.maxGrossExposurePct)||Number(next.maxSymbolExposurePct)>Number(next.maxGrossExposurePct))return NextResponse.json({error:"Position and symbol exposure caps cannot exceed gross exposure cap"},{status:400});
 const update={
  ...(parsed.data.maxPositionPct!==undefined?{maxPositionPct:String(parsed.data.maxPositionPct)}:{}),
  ...(parsed.data.maxGrossExposurePct!==undefined?{maxGrossExposurePct:String(parsed.data.maxGrossExposurePct)}:{}),
  ...(parsed.data.maxDailyLossPct!==undefined?{maxDailyLossPct:String(parsed.data.maxDailyLossPct)}:{}),
  ...(parsed.data.maxDrawdownPct!==undefined?{maxDrawdownPct:String(parsed.data.maxDrawdownPct)}:{}),
  ...(parsed.data.maxConcurrentPositions!==undefined?{maxConcurrentPositions:parsed.data.maxConcurrentPositions}:{}),
  ...(parsed.data.maxSymbolExposurePct!==undefined?{maxSymbolExposurePct:String(parsed.data.maxSymbolExposurePct)}:{})
 };
 await db.update(riskSettings).set({...update,updatedAt:new Date()}).where(eq(riskSettings.accountId,accountId));
 await db.insert(auditEvents).values({id:randomUUID(),eventType:"REFLEX_RISK_SETTINGS_UPDATED",actor:gate.user.id,entityId:accountId,details:parsed.data});
 const updated=(await db.select().from(riskSettings).where(eq(riskSettings.accountId,accountId)).limit(1))[0];
 return NextResponse.json({updated:true,settings:updated});
}
