import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { tradingSignals } from "@/lib/db/schema";
import { getDb } from "@/lib/db/client";
import { signalSchema } from "@/lib/signals/schema";

export const runtime = "nodejs";

function safeSecretMatch(received: string, expected: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  const expected = process.env.TRADINGVIEW_WEBHOOK_SECRET;
  if (!expected) return NextResponse.json({ error: "Webhook is not configured" }, { status: 503 });

  const { token } = await context.params;
  if (!safeSecretMatch(token, expected)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 32_768) return NextResponse.json({ error: "Payload too large" }, { status: 413 });

  const body = await request.json().catch(() => null);
  const parsed = signalSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid signal payload", issues: parsed.error.flatten() }, { status: 400 });

  const signal = parsed.data;
  const candleTime = new Date(signal.candleTime);
  const ageMs = Date.now() - candleTime.getTime();
  if (ageMs > 24 * 60 * 60 * 1000 || ageMs < -5 * 60 * 1000) {
    return NextResponse.json({ error: "Signal timestamp outside accepted freshness window" }, { status: 422 });
  }

  try {
    const db = getDb();
    const id = createHash("sha256").update(signal.eventId).digest("hex");
    const inserted = await db.insert(tradingSignals).values({
      id,
      eventId: signal.eventId,
      schemaVersion: signal.schemaVersion,
      indicatorVersion: signal.indicatorVersion,
      strategyId: signal.strategyId,
      symbol: signal.symbol,
      timeframe: signal.timeframe,
      candleTime,
      direction: signal.direction,
      longScore: String(signal.longScore),
      shortScore: String(signal.shortScore),
      entry: signal.entry === undefined ? null : String(signal.entry),
      stopLoss: signal.stopLoss === undefined ? null : String(signal.stopLoss),
      takeProfit1: signal.takeProfit1 === undefined ? null : String(signal.takeProfit1),
      takeProfit2: signal.takeProfit2 === undefined ? null : String(signal.takeProfit2),
      atr: signal.atr === undefined ? null : String(signal.atr),
      indicators: signal.indicators
    }).onConflictDoNothing({ target: tradingSignals.eventId }).returning({ id: tradingSignals.id });

    if (inserted.length === 0) return NextResponse.json({ accepted: true, duplicate: true, eventId: signal.eventId });
    return NextResponse.json({ accepted: true, duplicate: false, eventId: signal.eventId }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Signal persistence unavailable" }, { status: 503 });
  }
}
