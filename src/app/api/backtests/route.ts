import { randomUUID } from "node:crypto";
import { and,asc,eq,gte,lte } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { backtestRuns,backtestTrades,marketCandles } from "@/lib/db/schema";
import { runBacktest } from "@/lib/replay/backtest";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const b=await request.json().catch(()=>null);
 const symbol=String(b?.symbol??"").toUpperCase(),timeframe=String(b?.timeframe??"1h"),start=new Date(b?.startTime),end=new Date(b?.endTime);
 const initialEquity=Number(b?.initialEquity),fast=Number(b?.fastPeriod??20),slow=Number(b?.slowPeriod??50);
 if(!["XRP","XLM","HBAR","XDC","BTC","ETH","SOL"].includes(symbol)||!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||start>=end||!Number.isFinite(initialEquity)||initialEquity<=0||fast<2||slow<=fast||slow>500)return NextResponse.json({error:"Invalid backtest configuration"},{status:400});
 const db=getDb(),rows=await db.select().from(marketCandles).where(and(eq(marketCandles.symbol,symbol),eq(marketCandles.timeframe,timeframe),eq(marketCandles.isFinal,true),gte(marketCandles.openTime,start),lte(marketCandles.closeTime,end))).orderBy(asc(marketCandles.openTime)).limit(10000);
 if(rows.length<slow+2)return NextResponse.json({error:"Insufficient stored historical candles. Sync more history first.",availableCandles:rows.length,requiredCandles:slow+2},{status:422});
 const candles=rows.map(c=>({timestamp:c.openTime.getTime(),open:Number(c.open),high:Number(c.high),low:Number(c.low),close:Number(c.close),volume:Number(c.volume)}));
 const result=runBacktest(candles,{initialEquity,riskPerTradePct:Number(b?.riskPerTradePct??1),feeBps:Number(b?.feeBps??10),slippageBps:Number(b?.slippageBps??5)},history=>{
  if(history.length<slow)return {direction:"WAIT" as const};
  const closes=history.map(c=>c.close),avg=(n:number)=>closes.slice(-n).reduce((s,v)=>s+v,0)/n,price=closes.at(-1)!;
  const direction=avg(fast)>avg(slow)?"LONG" as const:avg(fast)<avg(slow)?"SHORT" as const:"WAIT" as const;
  const distance=price*0.02;
  return direction==="LONG"?{direction,stopLoss:price-distance,takeProfit:price+distance*2,confidence:0.65}:direction==="SHORT"?{direction,stopLoss:price+distance,takeProfit:price-distance*2,confidence:0.65}:{direction};
 });
 const runId=randomUUID();
 await db.insert(backtestRuns).values({id:runId,name:String(b?.name??`${symbol} ${fast}/${slow} SMA`),strategyId:"sma-cross-v1",symbol,timeframe,startTime:start,endTime:end,initialEquity:String(initialEquity),finalEquity:String(result.finalEquity),feeBps:String(b?.feeBps??10),slippageBps:String(b?.slippageBps??5),status:"completed",metrics:{returnPct:result.returnPct,maxDrawdownPct:result.maxDrawdownPct,winRate:result.winRate,profitFactor:Number.isFinite(result.profitFactor)?result.profitFactor:null,candleCount:result.candleCount,lookaheadBias:false},completedAt:new Date()});
 if(result.trades.length)await db.insert(backtestTrades).values(result.trades.map(t=>({id:randomUUID(),runId,symbol,side:t.side,entryTime:new Date(t.entryTime),exitTime:new Date(t.exitTime),entryPrice:String(t.entryPrice),exitPrice:String(t.exitPrice),quantity:String(t.quantity),fees:String(t.fees),slippage:String(t.slippage),pnl:String(t.pnl),exitReason:t.reason})));
 return NextResponse.json({runId,strategy:"SMA crossover baseline",assumptions:{feeBps:Number(b?.feeBps??10),slippageBps:Number(b?.slippageBps??5),riskPerTradePct:Number(b?.riskPerTradePct??1),nextBarOpenExecution:true,stopBeforeTargetWhenBothHit:true},result});
}
