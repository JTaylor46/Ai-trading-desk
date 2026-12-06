# TradingView setup

1. Open Pine Editor and paste pine/ai-trading-indicator.pine.
2. Add the indicator to a chart for a supported asset.
3. Review score inputs and timeframe.
4. Create an alert using the indicator's alert() function.
5. Set the webhook URL to https://YOUR-DEPLOYMENT/api/webhooks/tradingview/YOUR_SECRET_TOKEN. The final path segment must exactly match TRADINGVIEW_WEBHOOK_SECRET configured on the server. Use a long, randomly generated token and keep the full URL private.
6. TradingView sends the alert message as the POST body. Its webhook configuration does not provide custom request headers, so use the tokenized URL endpoint rather than the header-authenticated base endpoint.
7. Restrict ingress to TradingView's published webhook IP addresses at the hosting/WAF layer where supported, and avoid logging full request paths. Rotate the token if the URL is exposed.
8. Verify the health endpoint and confirm the event appears in the authenticated signals API.

TradingView's official guidance: https://www.tradingview.com/support/solutions/43000529348-how-to-configure-webhook-alerts/

This baseline indicator is a research starting point. Its weights and thresholds require validation against quality historical data. It is not evidence of profitability.
