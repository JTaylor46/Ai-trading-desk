import type { ReplayCandle } from "./engine";

export type StrategyIntent={direction:"LONG"|"SHORT"|"WAIT";stopLoss?:number;takeProfit?:number;confidence?:number};
export type BacktestConfig={initialEquity:number;riskPerTradePct:number;feeBps:number;slippageBps:number;minConfidence?:number};
export type BacktestTrade={side:"long"|"short";entryTime:number;exitTime:number;entryPrice:number;exitPrice:number;quantity:number;fees:number;slippage:number;pnl:number;reason:string};
export type BacktestResult={finalEquity:number;returnPct:number;maxDrawdownPct:number;winRate:number;profitFactor:number;trades:BacktestTrade[];equityCurve:Array<{timestamp:number;equity:number}>;candleCount:number};

export function runBacktest(candles:ReplayCandle[],config:BacktestConfig,evaluate:(history:ReplayCandle[])=>StrategyIntent):BacktestResult {
  if(candles.length<3) throw new Error("At least three candles are required");
  if(!Number.isFinite(config.initialEquity)||config.initialEquity<=0) throw new Error("Initial equity must be positive");
  if(!Number.isFinite(config.riskPerTradePct)||config.riskPerTradePct<=0||config.riskPerTradePct>5) throw new Error("Risk per trade must be between 0 and 5 percent");
  if(!Number.isFinite(config.feeBps)||config.feeBps<0||config.feeBps>1000||!Number.isFinite(config.slippageBps)||config.slippageBps<0||config.slippageBps>1000) throw new Error("Fee and slippage assumptions must be between 0 and 1,000 bps");
  if(config.minConfidence!==undefined&&(!Number.isFinite(config.minConfidence)||config.minConfidence<0||config.minConfidence>1)) throw new Error("Minimum confidence must be between 0 and 1");
  const ordered=[...candles].sort((a,b)=>a.timestamp-b.timestamp);
  for(let i=0;i<ordered.length;i++){
    const x=ordered[i];
    if([x.timestamp,x.open,x.high,x.low,x.close,x.volume].some(v=>!Number.isFinite(v))||x.high<Math.max(x.open,x.close)||x.low>Math.min(x.open,x.close)||x.volume<0) throw new Error("Invalid OHLCV candle data");
    if(i>0&&x.timestamp<=ordered[i-1].timestamp) throw new Error("Candle timestamps must be unique and increasing");
  }
  let equity=config.initialEquity,peak=equity,maxDd=0;
  let position:{side:"long"|"short";entry:number;entryTime:number;qty:number;stop:number;target:number;entryFee:number}|null=null;
  let pending:StrategyIntent|null=null;
  const trades:BacktestTrade[]=[],curve:Array<{timestamp:number;equity:number}>=[];
  const feeRate=config.feeBps/10000,slipRate=config.slippageBps/10000;
  const closePosition=(c:ReplayCandle,price:number,reason:string)=>{
    if(!position)return;
    const exit=position.side==="long"?price*(1-slipRate):price*(1+slipRate);
    const gross=(exit-position.entry)*position.qty*(position.side==="long"?1:-1);
    const exitFee=Math.abs(exit*position.qty)*feeRate;
    const pnl=gross-position.entryFee-exitFee;
    equity+=pnl;
    trades.push({side:position.side,entryTime:position.entryTime,exitTime:c.timestamp,entryPrice:position.entry,exitPrice:exit,quantity:position.qty,fees:position.entryFee+exitFee,slippage:Math.abs(price-exit)*position.qty,pnl,reason});
    position=null;
  };
  for(let i=0;i<ordered.length;i++){
    const c=ordered[i];
    if(position){
      const stopHit=position.side==="long"?c.low<=position.stop:c.high>=position.stop;
      const targetHit=position.side==="long"?c.high>=position.target:c.low<=position.target;
      if(stopHit)closePosition(c,position.stop,"stop_loss");
      else if(targetHit)closePosition(c,position.target,"take_profit");
    }
    if(!position&&pending&&i>0){
      const side=pending.direction==="LONG"?"long":"short";
      const raw=c.open,entry=side==="long"?raw*(1+slipRate):raw*(1-slipRate);
      const stop=pending.stopLoss,target=pending.takeProfit;
      if(stop&&target&&((side==="long"&&stop<entry&&target>entry)||(side==="short"&&stop>entry&&target<entry))){
        const qty=(equity*config.riskPerTradePct/100)/Math.abs(entry-stop);
        const entryFee=Math.abs(entry*qty)*feeRate;
        position={side,entry,entryTime:c.timestamp,qty,stop,target,entryFee};
        equity-=entryFee;
      }
      pending=null;
    }
    const intent=evaluate(ordered.slice(0,i+1));
    pending=(intent.confidence??1)>=(config.minConfidence??0.5)?intent:null;
    peak=Math.max(peak,equity);maxDd=Math.max(maxDd,(peak-equity)/peak);
    curve.push({timestamp:c.timestamp,equity});
  }
  if(position)closePosition(ordered[ordered.length-1],ordered[ordered.length-1].close,"end_of_data");
  if(curve.length){curve[curve.length-1].equity=equity;peak=Math.max(peak,equity);maxDd=Math.max(maxDd,(peak-equity)/peak);}
  const wins=trades.filter(t=>t.pnl>0),grossWin=wins.reduce((s,t)=>s+t.pnl,0),grossLoss=Math.abs(trades.filter(t=>t.pnl<0).reduce((s,t)=>s+t.pnl,0));
  return {finalEquity:equity,returnPct:(equity/config.initialEquity-1)*100,maxDrawdownPct:maxDd*100,winRate:trades.length?wins.length/trades.length*100:0,profitFactor:grossLoss?grossWin/grossLoss:grossWin?Infinity:0,trades,equityCurve:curve,candleCount:ordered.length};
}