import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { tradingSignals } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET() {
  try {
    const rows = await getDb().select().from(tradingSignals).orderBy(desc(tradingSignals.candleTime)).limit(100);
    return NextResponse.json({ signals: rows });
  } catch {
    return NextResponse.json({ error: "Signal database unavailable", signals: [] }, { status: 503 });
  }
}
