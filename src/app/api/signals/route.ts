import { desc } from "drizzle-orm";
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { tradingSignals } from "@/lib/db/schema";

export const runtime = "nodejs";

function tokenMatches(received: string, expected: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const expected = process.env.SIGNALS_READ_TOKEN;
  if (!expected) return NextResponse.json({ error: "Signals API access is not configured" }, { status: 503 });
  const authorization = request.headers.get("authorization") ?? "";
  const received = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!tokenMatches(received, expected)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await getDb().select().from(tradingSignals).orderBy(desc(tradingSignals.candleTime)).limit(100);
    return NextResponse.json({ signals: rows });
  } catch {
    return NextResponse.json({ error: "Signal database unavailable" }, { status: 503 });
  }
}
