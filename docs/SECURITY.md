# Security

- Keep credentials in local environment files or deployment secret stores.
- Never commit .env.local, database URLs, webhook secrets, AI keys or exchange credentials.
- Use least-privilege database credentials.
- Use an isolated Neon project; do not share CVE-Hunter infrastructure.
- Rotate webhook secrets if exposed. The native TradingView endpoint uses a tokenized URL path because TradingView webhook configuration does not support custom headers; treat the full URL as a bearer credential, restrict source IPs at the WAF where supported, and suppress full-path logging.
- Validate external payloads and enforce request-size limits at the edge or hosting layer.
- Add rate limiting and monitoring before exposing webhook ingestion to production traffic.
- Never grant exchange withdrawal permissions to a future trading integration.
- Keep live order execution disabled until independent security and trading-system reviews are complete.
