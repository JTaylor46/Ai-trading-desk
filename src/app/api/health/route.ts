import { NextResponse } from "next/server";
export const runtime="nodejs";
export async function GET(){
 return NextResponse.json({
  status:"ok",application:"ai-trading-desk",mode:process.env.APP_MODE??"paper",
  liveExecutionEnabled:process.env.LIVE_TRADING_ENABLED==="true",
  integrations:{database:Boolean(process.env.DATABASE_URL),neonAuth:Boolean(process.env.NEON_AUTH_BASE_URL&&process.env.NEON_AUTH_COOKIE_SECRET),tradingViewWebhook:Boolean(process.env.TRADINGVIEW_WEBHOOK_SECRET),brainProvider:Boolean(process.env.BRAIN_PROVIDER&&process.env.BRAIN_PROVIDER!=="disabled"&&process.env.BRAIN_API_BASE_URL&&process.env.BRAIN_MODEL),marketData:"Binance Spot public market-data endpoint (verified per symbol at request time)"},
  timestamp:new Date().toISOString()
 });
}
