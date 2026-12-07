import { randomUUID,timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { POST as ingestWebhook } from "@/app/api/webhooks/tradingview/[token]/route";
import { getDb } from "@/lib/db/client";
import { tradingSignals,webhookDeliveries } from "@/lib/db/schema";
export const runtime="nodejs";
function matches(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export async function GET(_request:NextRequest,context:{params:Promise<{token:string}>}){
 const expected=process.env.WEBHOOK_PROBE_TOKEN,{token}=await context.params;
 if(!expected||!matches(token,expected))return NextResponse.json({error:"Not found"},{status:404});
 const eventId=`webhook-probe-${randomUUID()}`,secret=process.env.TRADINGVIEW_WEBHOOK_SECRET;
 if(!secret)return NextResponse.json({error:"Webhook secret missing"},{status:503});
 const payload={eventId,schemaVersion:"1.0",indicatorVersion:"integration-probe",strategyId:"webhook-persistence-test",symbol:"XRP",timeframe:"60",candleTime:new Date().toISOString(),confirmed:true,direction:"WAIT" as const,longScore:0,shortScore:0,indicators:{}};
 const invoke=()=>ingestWebhook(new NextRequest(new URL("/api/webhooks/tradingview/"+secret,_request.url),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)}),{params:Promise.resolve({token:secret})});
 const first=await invoke(),firstBody=await first.json(),second=await invoke(),secondBody=await second.json();
 const db=getDb(),signals=await db.select().from(tradingSignals).where(eq(tradingSignals.eventId,eventId)).limit(1),deliveries=await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.eventId,eventId)).limit(1);
 const persisted=signals.length===1&&deliveries.length===1&&deliveries[0].status==="accepted";
 await db.delete(webhookDeliveries).where(eq(webhookDeliveries.eventId,eventId));
 await db.delete(tradingSignals).where(eq(tradingSignals.eventId,eventId));
 return NextResponse.json({firstStatus:first.status,firstBody,duplicateStatus:second.status,duplicateBody:secondBody,persistedSignal:signals.length===1,persistedDelivery:deliveries.length===1,deliveryStatus:deliveries[0]?.status??null,cleanup:true,passed:first.status===201&&second.status===200&&persisted});
}
