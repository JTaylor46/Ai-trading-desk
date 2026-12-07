"use client";
import { FormEvent,useEffect,useState } from "react";
type Account={id:string;name:string;workflow:string;mode:string;equity:string;enabled:boolean};
type Status={message:string;error:boolean};
type BacktestSummary={returnPct:number;maxDrawdownPct:number;winRate:number;profitFactor:number|null;candleCount:number;trades:unknown[]};
const symbols=["XRP","XLM","HBAR","XDC","BTC","ETH","SOL"];
const intervals=["15m","1h","4h","1d"];
export function TradingControls(){
 const [accounts,setAccounts]=useState<Account[]>([]),[switchOn,setSwitchOn]=useState(false),[loading,setLoading]=useState(true);
 const [symbol,setSymbol]=useState("XRP"),[interval,setInterval]=useState("1h"),[syncBusy,setSyncBusy]=useState(false),[syncStatus,setSyncStatus]=useState<Status|null>(null);
 const [activeEquity,setActiveEquity]=useState(""),[accumulationEquity,setAccumulationEquity]=useState(""),[setupBusy,setSetupBusy]=useState(false),[setupStatus,setSetupStatus]=useState<Status|null>(null);
 const [btSymbol,setBtSymbol]=useState("XRP"),[btInterval,setBtInterval]=useState("1h"),[start,setStart]=useState(""),[end,setEnd]=useState(""),[initial,setInitial]=useState("10000"),[btBusy,setBtBusy]=useState(false),[btStatus,setBtStatus]=useState<Status|null>(null),[btResult,setBtResult]=useState<BacktestSummary|null>(null);
 async function refresh(){
  setLoading(true);
  try{const [a,k]=await Promise.all([fetch("/api/portfolio/accounts"),fetch("/api/risk/kill-switch")]);if(a.ok){const j=await a.json();setAccounts(j.accounts??[]);}if(k.ok){const j=await k.json();setSwitchOn(Boolean(j.killSwitch?.enabled));}}
  finally{setLoading(false);}
 }
 useEffect(()=>{let active=true;void (async()=>{try{const [a,k]=await Promise.all([fetch("/api/portfolio/accounts"),fetch("/api/risk/kill-switch")]);const [aj,kj]=await Promise.all([a.ok?a.json():Promise.resolve({accounts:[]}),k.ok?k.json():Promise.resolve({killSwitch:{enabled:false}})]);if(active){setAccounts(aj.accounts??[]);setSwitchOn(Boolean(kj.killSwitch?.enabled));}}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[]);
 async function syncMarket(){
  setSyncBusy(true);setSyncStatus(null);
  try{const r=await fetch(`/api/market/candles?symbol=${symbol}&interval=${interval}&limit=500`);const j=await r.json();if(!r.ok)throw new Error(j.error??"Market sync failed");setSyncStatus({message:`Stored ${j.received} closed candles for ${j.symbol} · ${j.pair}. Total stored: ${j.stored}.`,error:false});}
  catch(e){setSyncStatus({message:e instanceof Error?e.message:"Market sync failed",error:true});}
  finally{setSyncBusy(false);}
 }
 async function bootstrap(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setSetupBusy(true);setSetupStatus(null);
  try{const r=await fetch("/api/portfolio/bootstrap",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({activeEquity:Number(activeEquity),accumulationEquity:Number(accumulationEquity)})});const j=await r.json();if(!r.ok)throw new Error(j.error??"Account setup failed");setSetupStatus({message:"Separate paper accounts created. No funds or exchange accounts are connected.",error:false});await refresh();}
  catch(e){setSetupStatus({message:e instanceof Error?e.message:"Account setup failed",error:true});}
  finally{setSetupBusy(false);}
 }
 async function toggleKill(){
  const next=!switchOn;
  try{const r=await fetch("/api/risk/kill-switch",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({enabled:next,reason:"Dashboard operator action"})});const j=await r.json();if(!r.ok)throw new Error(j.error??"Kill switch update failed");setSwitchOn(next);}
  catch(e){setSyncStatus({message:e instanceof Error?e.message:"Kill switch update failed",error:true});}
 }
 async function runBacktest(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setBtBusy(true);setBtStatus(null);setBtResult(null);
  try{const r=await fetch("/api/backtests",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({symbol:btSymbol,timeframe:btInterval,startTime:new Date(start+"T00:00:00Z").toISOString(),endTime:new Date(end+"T23:59:59Z").toISOString(),initialEquity:Number(initial)})});const j=await r.json();if(!r.ok)throw new Error(j.error??"Backtest failed");setBtResult(j.result as BacktestSummary);setBtStatus({message:`Completed ${j.result.candleCount} candles and ${j.result.trades.length} trades.`,error:false});}
  catch(e){setBtStatus({message:e instanceof Error?e.message:"Backtest failed",error:true});}
  finally{setBtBusy(false);}
 }
 const active=accounts.find(a=>a.workflow==="active"),accumulation=accounts.find(a=>a.workflow==="accumulation");
 return <section className="mt-7 grid gap-5 xl:grid-cols-2">
  <div className="panel p-5">
   <div className="flex items-center justify-between"><div><h2 className="font-semibold">Market data ingestion</h2><p className="muted mt-1 text-xs">Verified Binance Spot public candles · closed bars only</p></div><span className="rounded-full border border-slate-700 px-2 py-1 text-[10px] text-slate-300">READ-ONLY FEED</span></div>
   <div className="mt-4 grid grid-cols-[1fr_1fr_auto] gap-2">
    <select value={symbol} onChange={e=>setSymbol(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">{symbols.map(s=><option key={s}>{s}</option>)}</select>
    <select value={interval} onChange={e=>setInterval(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">{intervals.map(s=><option key={s}>{s}</option>)}</select>
    <button onClick={syncMarket} disabled={syncBusy} className="rounded-lg bg-lime-300 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{syncBusy?"Syncing…":"Sync"}</button>
   </div>
   {syncStatus&&<p className={`mt-3 text-xs ${syncStatus.error?"text-rose-300":"text-lime-200"}`}>{syncStatus.message}</p>}
   <p className="muted mt-3 text-xs">XDC and other pairs are rejected if the source does not report an active market. Historical windows can be paged with the API startTime/endTime parameters.</p>
  </div>
  <div className="panel p-5">
   <div className="flex items-center justify-between"><div><h2 className="font-semibold">REFLEX kill switch</h2><p className="muted mt-1 text-xs">Blocks new active paper orders when enabled</p></div><span className={`rounded-full px-2 py-1 text-xs ${switchOn?"bg-rose-400/10 text-rose-300":"bg-lime-300/10 text-lime-200"}`}>{switchOn?"ACTIVE":"INACTIVE"}</span></div>
   <button onClick={toggleKill} className={`mt-5 rounded-lg px-4 py-2 text-sm font-semibold ${switchOn?"border border-slate-600 text-slate-200":"bg-rose-400 text-slate-950"}`}>{switchOn?"Disable kill switch":"Activate kill switch"}</button>
   <p className="muted mt-3 text-xs">Automatic daily-loss and drawdown breaches activate this switch. It does not enable live trading.</p>
  </div>
  <div className="panel p-5">
   <h2 className="font-semibold">Paper portfolio setup</h2><p className="muted mt-1 text-xs">Two isolated paper ledgers. Choose the starting balances; nothing is funded externally.</p>
   {loading?<p className="muted mt-4 text-sm">Loading accounts…</p>:active&&accumulation?<div className="mt-4 space-y-2 text-sm"><p>Active trading: <strong>{Number(active.equity).toLocaleString(undefined,{maximumFractionDigits:2})} { "USD" }</strong></p><p>Long-term accumulation: <strong>{Number(accumulation.equity).toLocaleString(undefined,{maximumFractionDigits:2})} USD</strong></p><p className="muted text-xs">Account setup is complete. Use the API to configure allocation plans and risk thresholds.</p></div>:<form onSubmit={bootstrap} className="mt-4 space-y-3">
    <label className="block text-xs text-slate-300">Active trading starting equity (USD)<input required type="number" min="1" step="0.01" value={activeEquity} onChange={e=>setActiveEquity(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"/></label>
    <label className="block text-xs text-slate-300">Accumulation starting equity (USD)<input required type="number" min="1" step="0.01" value={accumulationEquity} onChange={e=>setAccumulationEquity(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"/></label>
    <button disabled={setupBusy} className="rounded-lg bg-lime-300 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{setupBusy?"Creating…":"Create paper accounts"}</button>
   </form>}
   {setupStatus&&<p className={`mt-3 text-xs ${setupStatus.error?"text-rose-300":"text-lime-200"}`}>{setupStatus.message}</p>}
  </div>
  <div className="panel p-5">
   <h2 className="font-semibold">Historical backtest</h2><p className="muted mt-1 text-xs">SMA crossover baseline · next-bar execution · fees and slippage included</p>
   <form onSubmit={runBacktest} className="mt-4 grid grid-cols-2 gap-3">
    <label className="text-xs text-slate-300">Asset<select value={btSymbol} onChange={e=>setBtSymbol(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">{symbols.map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="text-xs text-slate-300">Timeframe<select value={btInterval} onChange={e=>setBtInterval(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">{intervals.map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="text-xs text-slate-300">Start date<input required type="date" value={start} onChange={e=>setStart(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"/></label>
    <label className="text-xs text-slate-300">End date<input required type="date" value={end} onChange={e=>setEnd(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"/></label>
    <label className="col-span-2 text-xs text-slate-300">Starting equity (USD)<input required type="number" min="1" step="0.01" value={initial} onChange={e=>setInitial(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"/></label>
    <button disabled={btBusy} className="col-span-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">{btBusy?"Running…":"Run backtest"}</button>
   </form>
   {btStatus&&<p className={`mt-3 text-xs ${btStatus.error?"text-rose-300":"text-lime-200"}`}>{btStatus.message}</p>}
   {btResult&&<div className="mt-4 grid grid-cols-2 gap-2 text-xs"><p>Return <strong>{btResult.returnPct.toFixed(2)}%</strong></p><p>Max drawdown <strong>{btResult.maxDrawdownPct.toFixed(2)}%</strong></p><p>Win rate <strong>{btResult.winRate.toFixed(1)}%</strong></p><p>Profit factor <strong>{btResult.profitFactor!==null&&Number.isFinite(btResult.profitFactor)?btResult.profitFactor.toFixed(2):"∞"}</strong></p></div>}
  </div>
 </section>;
}
