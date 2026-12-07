import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { auditEvents,killSwitch } from "@/lib/db/schema";
export const runtime="nodejs";
export async function GET(){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const rows=await getDb().select().from(killSwitch).where(eq(killSwitch.id,"global")).limit(1);
 return NextResponse.json({killSwitch:rows[0]??{id:"global",enabled:false}});
}
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null);
 if(typeof body?.enabled!=="boolean")return NextResponse.json({error:"enabled must be a boolean"},{status:400});
 const now=new Date(),reason=typeof body.reason==="string"?body.reason.slice(0,500):"Operator action";
 const db=getDb();
 await db.insert(killSwitch).values({id:"global",enabled:body.enabled,reason:body.enabled?reason:null,activatedBy:body.enabled?gate.user.id:null,activatedAt:body.enabled?now:null,updatedAt:now}).onConflictDoUpdate({target:killSwitch.id,set:{enabled:body.enabled,reason:body.enabled?reason:null,activatedBy:body.enabled?gate.user.id:null,activatedAt:body.enabled?now:null,updatedAt:now}});
 await db.insert(auditEvents).values({id:randomUUID(),eventType:body.enabled?"KILL_SWITCH_ENABLED":"KILL_SWITCH_DISABLED",actor:gate.user.id,entityId:"global",details:{reason}});
 return NextResponse.json({updated:true,enabled:body.enabled,liveExecutionEnabled:false});
}
