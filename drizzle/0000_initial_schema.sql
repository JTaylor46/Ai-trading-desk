CREATE TABLE IF NOT EXISTS trading_signals (id text PRIMARY KEY,event_id text NOT NULL UNIQUE,schema_version text NOT NULL,indicator_version text NOT NULL,strategy_id text NOT NULL,symbol text NOT NULL,timeframe text NOT NULL,candle_time timestamptz NOT NULL,received_at timestamptz NOT NULL DEFAULT now(),direction text NOT NULL CHECK(direction IN ('LONG','SHORT','WAIT')),long_score numeric(7,3) NOT NULL,short_score numeric(7,3) NOT NULL,entry numeric(28,12),stop_loss numeric(28,12),take_profit_1 numeric(28,12),take_profit_2 numeric(28,12),atr numeric(28,12),indicators jsonb NOT NULL DEFAULT '{}'::jsonb);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS trading_signals_event_id_uq ON trading_signals(event_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS trading_signals_symbol_candle_idx ON trading_signals(symbol,candle_time DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS audit_events (id text PRIMARY KEY,event_type text NOT NULL,actor text NOT NULL,entity_id text,details jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS audit_events_created_idx ON audit_events(created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS market_candles (id text PRIMARY KEY,source text NOT NULL,symbol text NOT NULL,timeframe text NOT NULL,open_time timestamptz NOT NULL,close_time timestamptz NOT NULL,open numeric(28,12) NOT NULL,high numeric(28,12) NOT NULL,low numeric(28,12) NOT NULL,close numeric(28,12) NOT NULL,volume numeric(32,12) NOT NULL DEFAULT 0,is_final boolean NOT NULL DEFAULT true,ingested_at timestamptz NOT NULL DEFAULT now(),UNIQUE(source,symbol,timeframe,open_time),CHECK(high>=low),CHECK(volume>=0));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS market_candles_source_symbol_timeframe_open_time_uq ON market_candles(source,symbol,timeframe,open_time);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS market_candles_replay_idx ON market_candles(symbol,timeframe,open_time);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS portfolio_accounts (id text PRIMARY KEY,name text NOT NULL,workflow text NOT NULL CHECK(workflow IN ('active','accumulation')),mode text NOT NULL DEFAULT 'paper' CHECK(mode IN ('paper','research')),quote_currency text NOT NULL DEFAULT 'USD',cash_balance numeric(28,12) NOT NULL DEFAULT 0,equity numeric(28,12) NOT NULL DEFAULT 0,peak_equity numeric(28,12) NOT NULL DEFAULT 0,day_start_equity numeric(28,12) NOT NULL DEFAULT 0,daily_realized_pnl numeric(28,12) NOT NULL DEFAULT 0,daily_pnl_date date,enabled boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS paper_positions (id text PRIMARY KEY,account_id text NOT NULL REFERENCES portfolio_accounts(id),strategy_id text NOT NULL,symbol text NOT NULL,side text NOT NULL CHECK(side IN ('long','short')),quantity numeric(28,12) NOT NULL CHECK(quantity>0),average_entry numeric(28,12) NOT NULL CHECK(average_entry>0),stop_loss numeric(28,12),take_profit_1 numeric(28,12),take_profit_2 numeric(28,12),status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','partially_closed','closed','cancelled')),realized_pnl numeric(28,12) NOT NULL DEFAULT 0,unrealized_pnl numeric(28,12) NOT NULL DEFAULT 0,opened_at timestamptz NOT NULL DEFAULT now(),closed_at timestamptz);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS paper_positions_open_idx ON paper_positions(account_id,status,symbol);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS paper_orders (id text PRIMARY KEY,account_id text NOT NULL REFERENCES portfolio_accounts(id),position_id text REFERENCES paper_positions(id),client_order_id text NOT NULL UNIQUE,symbol text NOT NULL,order_type text NOT NULL CHECK(order_type IN ('market','limit','stop','take_profit')),side text NOT NULL CHECK(side IN ('buy','sell')),quantity numeric(28,12) NOT NULL CHECK(quantity>0),requested_price numeric(28,12),fill_price numeric(28,12),fee numeric(28,12) NOT NULL DEFAULT 0,slippage numeric(28,12) NOT NULL DEFAULT 0,status text NOT NULL CHECK(status IN ('pending','filled','partially_filled','cancelled','rejected')),source_signal_id text REFERENCES trading_signals(id),created_at timestamptz NOT NULL DEFAULT now(),filled_at timestamptz);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS paper_orders_client_order_id_uq ON paper_orders(client_order_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS paper_orders_account_created_idx ON paper_orders(account_id,created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS risk_settings (id text PRIMARY KEY,account_id text NOT NULL UNIQUE REFERENCES portfolio_accounts(id),max_position_pct numeric(8,5) NOT NULL DEFAULT 0.20 CHECK(max_position_pct>0 AND max_position_pct<=1),max_gross_exposure_pct numeric(8,5) NOT NULL DEFAULT 0.50 CHECK(max_gross_exposure_pct>0 AND max_gross_exposure_pct<=5),max_daily_loss_pct numeric(8,5) NOT NULL DEFAULT 0.02 CHECK(max_daily_loss_pct>0 AND max_daily_loss_pct<=1),max_drawdown_pct numeric(8,5) NOT NULL DEFAULT 0.10 CHECK(max_drawdown_pct>0 AND max_drawdown_pct<=1),max_concurrent_positions integer NOT NULL DEFAULT 4 CHECK(max_concurrent_positions>0),max_symbol_exposure_pct numeric(8,5) NOT NULL DEFAULT 0.15 CHECK(max_symbol_exposure_pct>0 AND max_symbol_exposure_pct<=1),updated_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS risk_settings_account_id_uq ON risk_settings(account_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS risk_events (id text PRIMARY KEY,account_id text REFERENCES portfolio_accounts(id),event_type text NOT NULL,severity text NOT NULL CHECK(severity IN ('info','warning','blocked','critical')),reason text NOT NULL,metrics jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS risk_events_created_idx ON risk_events(created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS kill_switch (id text PRIMARY KEY,enabled boolean NOT NULL DEFAULT true,reason text,activated_by text,activated_at timestamptz,updated_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
INSERT INTO kill_switch(id,enabled,reason) VALUES ('global',false,'Initial paper environment with live execution disabled') ON CONFLICT(id) DO NOTHING;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS brain_decisions (id text PRIMARY KEY,signal_id text REFERENCES trading_signals(id),account_id text REFERENCES portfolio_accounts(id),provider text NOT NULL,model text NOT NULL,prompt_version text NOT NULL,decision text NOT NULL CHECK(decision IN ('LONG','SHORT','WAIT','REJECT')),confidence numeric(7,4) NOT NULL CHECK(confidence>=0 AND confidence<=1),rationale text NOT NULL,structured_output jsonb NOT NULL,input_snapshot jsonb NOT NULL,latency_ms integer,created_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS brain_decisions_created_idx ON brain_decisions(created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS backtest_runs (id text PRIMARY KEY,name text NOT NULL,strategy_id text NOT NULL,symbol text NOT NULL,timeframe text NOT NULL,start_time timestamptz NOT NULL,end_time timestamptz NOT NULL,initial_equity numeric(28,12) NOT NULL,final_equity numeric(28,12),fee_bps numeric(10,4) NOT NULL DEFAULT 10,slippage_bps numeric(10,4) NOT NULL DEFAULT 5,status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','running','completed','failed','cancelled')),metrics jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now(),completed_at timestamptz);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS backtest_trades (id text PRIMARY KEY,run_id text NOT NULL REFERENCES backtest_runs(id) ON DELETE CASCADE,symbol text NOT NULL,side text NOT NULL CHECK(side IN ('long','short')),entry_time timestamptz NOT NULL,exit_time timestamptz,entry_price numeric(28,12) NOT NULL,exit_price numeric(28,12),quantity numeric(28,12) NOT NULL,fees numeric(28,12) NOT NULL DEFAULT 0,slippage numeric(28,12) NOT NULL DEFAULT 0,pnl numeric(28,12),exit_reason text);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS backtest_trades_run_idx ON backtest_trades(run_id,entry_time);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS accumulation_plans (id text PRIMARY KEY,account_id text NOT NULL REFERENCES portfolio_accounts(id),symbol text NOT NULL,target_weight_pct numeric(8,5) NOT NULL CHECK(target_weight_pct>=0 AND target_weight_pct<=1),cadence text NOT NULL CHECK(cadence IN ('daily','weekly','monthly','manual')),contribution_amount numeric(28,12) NOT NULL CHECK(contribution_amount>=0),enabled boolean NOT NULL DEFAULT true,next_run_at timestamptz,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS accumulation_contributions (id text PRIMARY KEY,plan_id text NOT NULL REFERENCES accumulation_plans(id),symbol text NOT NULL,amount numeric(28,12) NOT NULL CHECK(amount>0),units numeric(28,12) NOT NULL CHECK(units>0),execution_price numeric(28,12) NOT NULL CHECK(execution_price>0),fee numeric(28,12) NOT NULL DEFAULT 0,contributed_at timestamptz NOT NULL DEFAULT now(),status text NOT NULL DEFAULT 'paper_filled' CHECK(status IN ('planned','paper_filled','cancelled')));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS webhook_deliveries (id text PRIMARY KEY,event_id text NOT NULL UNIQUE,source text NOT NULL,payload jsonb NOT NULL,status text NOT NULL CHECK(status IN ('accepted','duplicate','rejected','failed')),signal_id text REFERENCES trading_signals(id),response_code integer NOT NULL,received_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS webhook_deliveries_event_id_uq ON webhook_deliveries(event_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS webhook_deliveries_received_idx ON webhook_deliveries(received_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS market_data_sources (id text PRIMARY KEY,provider text NOT NULL,base_url text NOT NULL,enabled boolean NOT NULL DEFAULT false,symbols text[] NOT NULL DEFAULT '{}',timeframes text[] NOT NULL DEFAULT '{}',last_success_at timestamptz,last_error text,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
ALTER TABLE risk_settings ALTER COLUMN max_position_pct SET DEFAULT 0.20;
--> statement-breakpoint
