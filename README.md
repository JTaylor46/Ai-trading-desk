# AI Trading Desk

AI-assisted trading research and decision-support platform. The first milestone establishes the application foundation, confirmed-candle signal contract, TradingView webhook ingestion, deterministic risk calculations and chronological replay primitives.

**Current operating boundary: research and paper mode only. Live order execution is not implemented.**

## Asset universe

Primary focus: XRP, XLM, HBAR and XDC. BTC, ETH and SOL are supported as additional market-reference assets.

## Architecture

- **TradingView Pine Script v6** — indicator calculations on confirmed candles and structured alert payloads.
- **Webhook API** — authenticated, schema-validated, freshness-checked and idempotent signal ingestion.
- **Neon PostgreSQL** — signal persistence through Drizzle ORM.
- **BRAIN** — planned AI strategy agent for structured signal interpretation; provider integration is not yet connected.
- **REFLEX** — deterministic risk validation independent of AI.
- **Replay** — chronological candle processing with no future-candle access through the replay API.
- **Dashboard** — market operations, tracked assets, agent status and execution-mode visibility.

## Current implementation

| Capability | Status |
|---|---|
| Next.js dashboard foundation | Implemented |
| Signal payload validation | Implemented |
| TradingView webhook endpoint | Implemented; native tokenized-URL route and header-authenticated route; requires configured secret and Neon database |
| Neon persistence adapter and schema | Implemented; database not provisioned |
| Deterministic REFLEX calculation | Implemented as a pure calculation primitive |
| Chronological replay primitive | Implemented |
| Pine Script v6 starter indicator | Implemented; not yet validated for profitability |
| BRAIN AI provider integration | Not connected |
| Historical market data provider | Not connected |
| Full portfolio ledger and accumulation scheduler | Not implemented |
| Exchange integration / live orders | Not implemented; disabled |

## Requirements

- Node.js 22 (see `.nvmrc`)
- npm
- Neon PostgreSQL for persistent signal ingestion

## Local setup

```bash
git clone https://github.com/JTaylor46/Ai-trading-desk.git
cd Ai-trading-desk
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The dashboard starts without external credentials.

## Environment variables

See [`.env.example`](.env.example). Set secrets only in `.env.local` or the deployment provider's secret store. Never commit database URLs, webhook secrets, AI keys, exchange credentials or personal portfolio information.

## Commands

```bash
npm run dev
npm run typecheck
npm run lint
npm run test
npm run build
npm run db:generate
npm run db:migrate
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Build guide](docs/BUILD-GUIDE.md)
- [TradingView setup](docs/TRADINGVIEW-SETUP.md)
- [Risk management](docs/RISK-MANAGEMENT.md)
- [Security](docs/SECURITY.md)

## Safety

- BRAIN is advisory; REFLEX remains the deterministic risk gate.
- No AI component may bypass risk controls.
- Replay and backtest outputs must be labelled simulated and include fees, slippage and data-quality caveats.
- No fabricated market data, trades or performance statistics.
- Do not connect an exchange account with withdrawal permissions.
- Do not enable live trading without independent security, operational and quantitative validation.
