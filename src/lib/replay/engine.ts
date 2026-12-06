export type ReplayCandle = { timestamp: number; open: number; high: number; low: number; close: number; volume: number };
export type ReplayStep = { index: number; candle: ReplayCandle; visibleHistory: ReplayCandle[] };

// The callback receives only candles at or before the current replay index.
// It cannot see future candles through this API.
export function runChronologicalReplay<T>(
  candles: ReplayCandle[],
  evaluate: (step: ReplayStep) => T
): Array<{ index: number; result: T }> {
  const ordered = [...candles].sort((a, b) => a.timestamp - b.timestamp);
  return ordered.map((candle, index) => ({
    index,
    result: evaluate({ index, candle, visibleHistory: ordered.slice(0, index + 1) })
  }));
}
