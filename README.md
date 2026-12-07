# AI Trading Desk

Private, AI-assisted crypto research and paper-trading workspace. The application separates advisory strategy intelligence (BRAIN) from deterministic portfolio and execution controls (REFLEX).

**Safety boundary:** live exchange order execution is not implemented. The Vercel environment is configured with APP_MODE=paper and LIVE_TRADING_ENABLED=false. No exchange credentials are required or accepted by the current paper execution routes.

## Asset universe

Primary focus: XRP, XLM, HBAR and XDC. BTC, ETH and SOL are supported as reference assets.

## Architecture

- **Neon Managed Better Auth** — private email/password login; public registration disabled.
- **TradingView Pine Script v6** — confirmed-candle signal contract and authenticated URL-token webhook.
- **Neon PostgreSQL** — durable signal, webhook delivery, market candle, portfolio, risk, decision and backtest records.
- **BRAIN** — structured advisory decision output through a configurable OpenAI-compatible or Vercel AI Gateway endpoint.
- **REFLEX** — deterministic trade sizing, portfolio exposure, symbol exposure, daily-loss, drawdown and kill-switch validation.
- **Active trading** — signal-driven paper order workflow gated by REFLEX.
- **Accumulation** — separate long-term allocation and contribution planning workflow.
- **Replay/backtesting** — chronological candle evaluation, next-bar-open entries, fees, slippage and conservative stop-before-target handling.
- **Market data** — Binance Spot public market-data endpoints only; the symbol is checked against exchange metadata before candles are accepted.

## Implemented capabilities

| Capability | Status |
|---|---|
| Private sign-in and protected application routes | Implemented; owner account still needs provisioning |
| Public sign-up | Disabled |
| Neon database schema | Applied to the dedicated main branch; 16 tables |
| Versioned/idempotent SQL migration files | Committed under drizzle/ |
| TradingView signal persistence and delivery audit | Implemented; deployed synthetic POST, duplicate idempotency, persistent readback and cleanup verified; real TradingView alert still needs setup |
| BRAIN structured decision contract and provider adapter | Implemented; provider key/model still need configuring |
| REFLEX portfolio risk and kill switch | Implemented as deterministic validation |
| Active paper order API | Implemented; requires a funded paper account and stored market candles |
| Accumulation plans and contribution planning | Implemented; proposals remain planned for review |
| Historical candle ingestion | Implemented for verified Binance Spot symbols, up to 1,000 candles per request |
| Backtest API | Implemented with a baseline SMA crossover strategy, chronological execution and cost assumptions |
| Exchange integration / live orders | Not implemented and disabled |

## Private access

The application uses Neon Managed Better Auth. Sign-up is disabled at the identity provider. The /auth/sign-in page is public; the dashboard and operational APIs require a valid session. TradingView webhook access is separately protected by a high-entropy URL token. The health endpoint is read-only.

The first owner account must be provisioned by an administrator. Do not enable public sign-up to work around this requirement.

## Environment variables

See .env.example.

| Variable | Purpose |
|---|---|
| DATABASE_URL | Neon pooled application connection (provided by Vercel Neon integration) |
| DATABASE_URL_UNPOOLED | Direct connection for schema migrations |
| NEON_AUTH_BASE_URL | Neon Managed Auth branch endpoint |
| NEON_AUTH_COOKIE_SECRET | App cookie-signing secret |
| TRADINGVIEW_WEBHOOK_SECRET | High-entropy secret in the TradingView webhook URL |
| BRAIN_PROVIDER | disabled, openai-compatible or vercel-ai-gateway |
| BRAIN_API_BASE_URL | OpenAI-compatible API base URL (without /chat/completions) |
| BRAIN_API_KEY | Provider key; may use AI_GATEWAY_API_KEY |
| BRAIN_MODEL | Exact provider model identifier |
| APP_MODE | Keep set to paper |
| LIVE_TRADING_ENABLED | Keep set to false |

Do not commit secrets, API keys, database URLs, portfolio data or webhook URLs.

## API routes

| Route | Access | Purpose |
|---|---|---|
| GET /api/health | Public | Integration readiness; no secret values |
| POST /api/webhooks/tradingview/{token} | URL token | Validate and persist a confirmed signal and delivery audit |
| GET /api/signals | Bearer token | Read-only signal feed |
| GET /api/market/candles?symbol=XRP&interval=1h&limit=500 | Session | Verify source symbol and ingest closed candles |
| POST /api/brain/evaluate | Session | Generate and persist an advisory structured decision |
| GET /api/portfolio/accounts | Session | List the two paper ledgers and their balances |
| POST /api/portfolio/bootstrap | Session | Create separate active and accumulation paper accounts |
| POST /api/paper/execute | Session | Create a REFLEX-approved paper order from a stored signal |
| POST /api/accumulation/plans | Session | Configure long-term allocation targets |
| POST /api/accumulation/run | Session | Calculate contribution proposals; no automatic fill |
| POST /api/backtests | Session | Run a stored-candle SMA baseline backtest |
| GET/PATCH /api/risk/settings | Session | Read and update bounded REFLEX limits |
| GET/POST /api/risk/kill-switch | Session | Read or operate the global paper-trading kill switch |

## Market data and backtesting

Binance's market-data-only host exposes public REST market data without an API key: https://github.com/binance/binance-spot-api-docs/blob/master/faqs/market_data_only.md. The app checks exchangeInfo for each requested pair and accepts only symbols reported as TRADING. Pair availability can change; a missing pair is rejected rather than substituted. The endpoint excludes the still-open candle.

The market route ingests at most 1,000 candles per request. Use startTime and endTime to page historical windows. Backtests run only on stored candles. The baseline strategy is a simple moving-average cross, not a validated profitable strategy. Open paper positions are marked to market when candle sync runs, and stop/target exits are simulated conservatively (stop first if both are touched). Results are simulations, not predictions. Fees and slippage are explicit parameters; liquidity, spread, market impact, survivorship bias and source gaps remain important limitations.

## Paper account setup

After the owner account is provisioned and signed in, create the two isolated paper ledgers with:

~~~json
POST /api/portfolio/bootstrap
{
  "activeEquity": 10000,
  "accumulationEquity": 10000
}
~~~

The values above are an example only. Choose your own starting balances and quote currency before running it. Bootstrap is one-time and refuses to create duplicate accounts. Active account risk settings are initialized conservatively. Accumulation contributions are planned for review; they are not automatically purchased.

## Local development

Node.js 22 is the repository baseline.

~~~bash
git clone https://github.com/JTaylor46/Ai-trading-desk.git
cd Ai-trading-desk
npm install
cp .env.example .env.local
npm run dev
~~~

Then run:

~~~bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run db:generate
npm run db:migrate
~~~

The committed SQL migrations are idempotent to support reconciliation with the already-provisioned Neon main branch.

## Operational caveats

- BRAIN is advisory only. REFLEX is the final deterministic risk gate.
- No AI output can directly create an order or override REFLEX.
- Backtest and market-data quality must be reviewed before drawing conclusions.
- The owner login and model provider are not provisioned/configured until the owner email and provider choice are supplied.
- No exchange API keys, withdrawals or live order endpoints are part of this build.
- Do not treat paper results as evidence of live profitability.
