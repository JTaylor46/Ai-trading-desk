import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    application: "ai-trading-desk",
    mode: process.env.APP_MODE ?? "paper",
    liveExecutionEnabled: false,
    integrations: {
      database: Boolean(process.env.DATABASE_URL),
      tradingViewWebhook: Boolean(process.env.TRADINGVIEW_WEBHOOK_SECRET),
      aiProvider: Boolean(process.env.AI_GATEWAY_API_KEY && process.env.AI_MODEL)
    },
    timestamp: new Date().toISOString()
  });
}
