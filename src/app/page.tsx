import { Activity, ArrowDownRight, ArrowUpRight, Bot, ChartNoAxesCombined, CircleDot, ShieldCheck, Waves } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { TradingControls } from "@/components/trading-controls";

const assets = [
  { ticker: "XRP", name: "XRP Ledger", score: "—", direction: "WAIT", note: "Awaiting market feed" },
  { ticker: "XLM", name: "Stellar", score: "—", direction: "WAIT", note: "Awaiting market feed" },
  { ticker: "HBAR", name: "Hedera", score: "—", direction: "WAIT", note: "Awaiting market feed" },
  { ticker: "XDC", name: "XDC Network", score: "—", direction: "WAIT", note: "Awaiting market feed" }
];

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="panel p-5"><p className="muted text-xs uppercase tracking-[.16em]">{label}</p><p className="mt-3 text-3xl font-semibold">{value}</p><p className="muted mt-2 text-xs">{detail}</p></div>;
}

export default function Dashboard() {
  return (
    <main className="mx-auto min-h-screen max-w-[1440px] px-5 py-7 md:px-9">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-lime-300/30 bg-lime-300/10 p-3 text-lime-200"><ChartNoAxesCombined size={24} /></div>
          <div><p className="text-xl font-semibold tracking-tight">AI Trading Desk</p><p className="muted text-xs">Signal intelligence · Risk control · Replay</p></div>
        </div>
        <div className="flex items-center gap-3"><div className="flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-300/10 px-3 py-2 text-xs text-amber-200"><CircleDot size={9} /> PAPER / RESEARCH MODE</div><SignOutButton /></div>
      </header>

      <section className="py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="muted text-xs uppercase tracking-[.2em]">Command centre</p><h1 className="mt-2 text-3xl font-semibold md:text-4xl">Market operations</h1><p className="muted mt-2 max-w-2xl text-sm">A transparent view of market signals, agent decisions and portfolio risk. Use the controls below to sync verified market candles and initialize separate paper ledgers.</p></div>
          <div className="muted flex items-center gap-2 text-xs"><Activity size={15} /> System initialized · Data feed disconnected</div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Confirmed signals" value="0" detail="No TradingView events received" />
        <Metric label="Open paper positions" value="0" detail="No simulated positions" />
        <Metric label="BRAIN decisions" value="0" detail="Agent provider not configured" />
        <Metric label="REFLEX risk checks" value="READY" detail="Deterministic rules available in code" />
      </section>

      <TradingControls />

      <section className="mt-7 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="panel p-5">
          <div className="flex items-center justify-between"><div><h2 className="font-semibold">Tracked assets</h2><p className="muted mt-1 text-xs">Primary accumulation and active-trading watchlist</p></div><Waves className="muted" size={19} /></div>
          <div className="mt-5 divide-y divide-slate-800">
            {assets.map((asset) => <div key={asset.ticker} className="grid grid-cols-[70px_1fr_auto] items-center gap-3 py-4">
              <div className="font-semibold">{asset.ticker}</div><div><p className="text-sm">{asset.name}</p><p className="muted mt-1 text-xs">{asset.note}</p></div><span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">{asset.direction}</span>
            </div>)}
          </div>
        </div>

        <div className="grid gap-5">
          <div className="panel p-5">
            <div className="flex items-center gap-2"><Bot className="text-lime-200" size={19} /><h2 className="font-semibold">BRAIN · Strategy intelligence</h2></div>
            <p className="muted mt-3 text-sm">Not connected. The agent will evaluate structured signals and market context once an AI provider and market data sources are configured.</p>
            <div className="mt-4 rounded-lg bg-slate-900/80 p-3 text-xs text-slate-300">Decision authority: advisory only</div>
          </div>
          <div className="panel p-5">
            <div className="flex items-center gap-2"><ShieldCheck className="text-lime-200" size={19} /><h2 className="font-semibold">REFLEX · Risk engine</h2></div>
            <p className="muted mt-3 text-sm">Deterministic risk validation is kept independent from AI. Risk limits must pass before any proposed action can proceed.</p>
            <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-900/80 p-3 text-xs"><span>Live execution</span><span className="text-amber-200">Disabled</span></div>
          </div>
        </div>
      </section>

      <section className="mt-7 grid gap-5 md:grid-cols-2">
        <div className="panel p-5">
          <div className="flex items-center gap-2"><ArrowUpRight className="text-lime-200" size={19} /><h2 className="font-semibold">Active trading engine</h2></div>
          <p className="muted mt-3 text-sm">Signal-driven paper trading, stop-loss validation, targets and portfolio exposure controls.</p>
          <p className="mt-5 text-xs text-slate-400">Status: awaiting TradingView signal</p>
        </div>
        <div className="panel p-5">
          <div className="flex items-center gap-2"><ArrowDownRight className="text-sky-200" size={19} /><h2 className="font-semibold">Long-term accumulation</h2></div>
          <p className="muted mt-3 text-sm">Independent allocation targets, contribution tracking and average acquisition cost for XRP, XLM, HBAR and XDC.</p>
          <p className="mt-5 text-xs text-slate-400">Status: configure target weights after account setup</p>
        </div>
      </section>

      <footer className="muted mt-9 flex flex-wrap justify-between gap-2 border-t border-slate-800 pt-5 text-xs"><span>AI Trading Desk · Initial foundation</span><span>Research and paper mode only · No live orders</span></footer>
    </main>
  );
}
