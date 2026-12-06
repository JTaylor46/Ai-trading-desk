import { z } from "zod";

export const signalSchema = z.object({
  eventId: z.string().min(8).max(160),
  schemaVersion: z.literal("1.0"),
  indicatorVersion: z.string().min(1).max(40),
  strategyId: z.string().min(1).max(80),
  symbol: z.enum(["XRP", "XLM", "HBAR", "XDC", "BTC", "ETH", "SOL"]),
  timeframe: z.string().min(1).max(12),
  candleTime: z.string().datetime({ offset: true }),
  receivedAt: z.string().datetime({ offset: true }).optional(),
  confirmed: z.literal(true),
  direction: z.enum(["LONG", "SHORT", "WAIT"]),
  longScore: z.number().min(0).max(100),
  shortScore: z.number().min(0).max(100),
  entry: z.number().positive().optional(),
  stopLoss: z.number().positive().optional(),
  takeProfit1: z.number().positive().optional(),
  takeProfit2: z.number().positive().optional(),
  atr: z.number().positive().optional(),
  indicators: z.record(z.string(), z.number()).default({})
}).superRefine((signal, ctx) => {
  const prices = [signal.entry, signal.stopLoss, signal.takeProfit1, signal.takeProfit2];
  if (prices.some((value) => value !== undefined) && prices.some((value) => value === undefined)) {
    ctx.addIssue({ code: "custom", message: "Entry, stop-loss and both targets must be supplied together." });
  }
  if (signal.entry !== undefined && signal.stopLoss !== undefined) {
    if (signal.direction === "LONG" && signal.stopLoss >= signal.entry) ctx.addIssue({ code: "custom", path: ["stopLoss"], message: "LONG stop-loss must be below entry." });
    if (signal.direction === "SHORT" && signal.stopLoss <= signal.entry) ctx.addIssue({ code: "custom", path: ["stopLoss"], message: "SHORT stop-loss must be above entry." });
  }
});

export type TradingSignal = z.infer<typeof signalSchema>;
