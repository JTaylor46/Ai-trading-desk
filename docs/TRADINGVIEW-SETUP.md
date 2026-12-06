# TradingView setup

1. Open Pine Editor and paste pine/ai-trading-indicator.pine.
2. Add the indicator to a chart for a supported asset.
3. Review score inputs and timeframe.
4. Create an alert using the indicator's alert() function.
5. Configure the webhook destination to the deployed /api/webhooks/tradingview endpoint.
6. Confirm whether TradingView can send the required x-tradingview-secret header. If not, use a separate authenticated gateway; never embed the secret in Pine source or alert JSON.
7. Verify the health endpoint and confirm the event appears in the signals API.

This baseline indicator is a research starting point. Its weights and thresholds require validation against quality historical data. It is not evidence of profitability.
