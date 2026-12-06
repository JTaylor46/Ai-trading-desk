# Architecture

TradingView Pine Script calculates indicator values on confirmed candle closes. Alerts send structured JSON to the authenticated webhook. The API validates the event, rejects stale or duplicated events and persists normalized signals.

BRAIN will interpret signals and market context. REFLEX remains a deterministic risk gate and cannot be overridden by BRAIN. The dashboard reads persisted state. Replay consumes historical candles chronologically and exposes only the current candle and its past.

## Trust boundaries
- TradingView webhook: untrusted network input; authenticate, validate and check freshness.
- AI provider: advisory output; validate structured output.
- REFLEX: deterministic application code.
- Database: server-side only; never expose connection strings to browsers.
- Exchange integration: not implemented; live order execution disabled.

## Initial implementation boundary
This initial foundation includes dashboard, signal schema, webhook route, Neon persistence adapter, risk validator and chronological replay primitive. A connected market-data provider, AI decision agent, exchange adapter, portfolio ledger and scheduler are not yet implemented.
