# Build guide

## Prerequisites
Install Node.js 22 and npm (the repository pins major version 22 in .nvmrc). Create a dedicated Neon PostgreSQL project for this application; do not reuse the CVE-Hunter database.

## Local development
```bash
git clone https://github.com/JTaylor46/Ai-trading-desk.git
cd Ai-trading-desk
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. The dashboard runs without external credentials.

## Configure Neon
Set DATABASE_URL in .env.local to the Neon pooled connection string for runtime use. Set DATABASE_URL_UNPOOLED to the direct (non-pooled) Neon connection string for migrations. Drizzle loads .env.local and prefers DATABASE_URL_UNPOOLED for migration commands. Set SIGNALS_READ_TOKEN to a separate high-entropy secret before using the private signals API.
```bash
npm run db:generate
npm run db:migrate
npm run typecheck
npm run lint
npm run test
npm run build
```
Do not migrate until the target database and environment are verified.

## Configure TradingView
Set TRADINGVIEW_WEBHOOK_SECRET in the server environment. Configure the TradingView alert webhook URL as https://YOUR-DEPLOYMENT/api/webhooks/tradingview/YOUR_SECRET_TOKEN, where the final path segment exactly matches the configured secret. TradingView sends the JSON message as the POST body and does not offer custom headers in its webhook configuration. Keep the URL private, restrict ingress to TradingView's published source IPs at the WAF where supported, and avoid logging full request paths. Never put the secret in Pine source or the alert JSON body.

## Verify
- GET /api/health reports configured integration flags.
- GET /api/signals returns persisted records once Neon is configured.
- POST /api/webhooks/tradingview rejects missing/incorrect authentication.
- Valid events are stored once; duplicate event IDs are idempotent.

## Deployment
Import the repository into Vercel. Add environment variables through Vercel project settings, never Git. Configure a dedicated Neon project and run migrations as a controlled deployment step. Keep APP_MODE=paper. Live order execution is not implemented.
