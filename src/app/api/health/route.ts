import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
export const runtime="nodejs";
export async function GET(){
 let database:"connected"|"unavailable"="unavailable";
 try{await getDb().execute(sql`select 1 as ok`);database="connected";}catch{}
 const body={
  status:database==="connected"?"ok":"degraded",application:"ai-trading-desk",mode:process.env.APP_MODE??"paper",
  liveExecutionEnabled:process.env.LIVE_TRADING_ENABLED==="true",integrations:{
   database,neonAuth:Boolean(process.env.NEON_AUTH_BASE_URL&&process.env.NEON_AUTH_COOKIE_SECRET),
   tradingViewWebhook:Boolean(process.env.TRADINGVIEW_WEBHOOK_SECRET),
   brainProvider:Boolean(process.env.BRAIN_PROVIDER&&process.env.BRAIN_PROVIDER!=="disabled"&&process.env.BRAIN_API_BASE_URL&&process.env.BRAIN_MODEL),
   marketData:"Binance Spot public market-data endpoint (verified per symbol at request time)"
  },timestamp:new Date().toISOString()
 };
 return NextResponse.json(body,{status:database==="connected"?200:503});
}
