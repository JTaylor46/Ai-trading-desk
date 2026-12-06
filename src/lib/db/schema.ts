import { pgTable, text, timestamp, numeric, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";

export const tradingSignals = pgTable("trading_signals", {
  id: text("id").primaryKey(),
  eventId: text("event_id").notNull(),
  schemaVersion: text("schema_version").notNull(),
  indicatorVersion: text("indicator_version").notNull(),
  strategyId: text("strategy_id").notNull(),
  symbol: text("symbol").notNull(),
  timeframe: text("timeframe").notNull(),
  candleTime: timestamp("candle_time", { withTimezone: true }).notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  direction: text("direction").notNull(),
  longScore: numeric("long_score", { precision: 5, scale: 2 }).notNull(),
  shortScore: numeric("short_score", { precision: 5, scale: 2 }).notNull(),
  entry: numeric("entry", { precision: 24, scale: 10 }),
  stopLoss: numeric("stop_loss", { precision: 24, scale: 10 }),
  takeProfit1: numeric("take_profit_1", { precision: 24, scale: 10 }),
  takeProfit2: numeric("take_profit_2", { precision: 24, scale: 10 }),
  atr: numeric("atr", { precision: 24, scale: 10 }),
  indicators: jsonb("indicators").$type<Record<string, number>>().notNull().default({})
}, (table) => [
  uniqueIndex("trading_signals_event_id_uq").on(table.eventId),
  index("trading_signals_symbol_candle_idx").on(table.symbol, table.candleTime)
]);

export const auditEvents = pgTable("audit_events", {
  id: text("id").primaryKey(),
  eventType: text("event_type").notNull(),
  actor: text("actor").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});
