import { createHash,randomUUID } from "node:crypto";
import { and,desc,eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { auditEvents,killSwitch,marketCandles,paperOrders,paperPositions,portfolioAccounts,riskEvents,riskSettings,tradingSignals } from "@/lib/db/schema";
import { validateTrade,validatePortfolioRisk } from "@/lib/risk/reflex";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 if(process.env.APP_MODE!=="paper"||process.env.LIVE_TRADING_ENABLED==="true")return NextResponse.json({error:"Paper execution is not safely configured"},{status:503});
 const body=await request.json().catch(()=>null);
 if(typeof body?.accountId!=="string"||typeof body?.signalId!=="string")return NextResponse.json({error:"accountId and signalId are required"},{status:400});
 const db=getDb();
 const [accounts,signals,switchRows]=await Promise.all([
  db.select().from(portfolioAccounts).where(eq(portfolioAccounts.id,body.accountId)).limit(1),
  db.select().from(tradingSignals).where(eq(tradingSignals.id,body.signalId)).limit(1),
  db.select().from(killSwitch).where(eq(killSwitch.id,"global")).limit(1)
 ]);
 const account=accounts[0],signal=signals[0];
 if(!account||account.workflow!=="active"||account.mode!=="paper"||!account.enabled)return NextResponse.json({error:"Active paper account not found or disabled"},{status:404});
 if(!signal||signal.direction==="WAIT"||!signal.stopLoss||!signal.takeProfit1)return NextResponse.json({error:"Signal is not an executable directional setup"},{status:422});
 const existing=await db.select().from(paperOrders).where(eq(paperOrders.clientOrderId,`signal:${signal.id}:${account.id}`)).limit(1);
 if(existing.length)return NextResponse.json({accepted:true,duplicate:true,order:existing[0]});
 const intervalMap:Record<string,string>={"1":"1m","5":"5m","15":"15m","30":"30m","60":"1h","240":"4h","D":"1d","1D":"1d"};
 const signalInterval=intervalMap[signal.timeframe]??signal.timeframe;
 const [settingsRows,positions,latestCandles,signalCandles]=await Promise.all([
  db.select().from(riskSettings).where(eq(riskSettings.accountId,account.id)).limit(1),
  db.select().from(paperPositions).where(and(eq(paperPositions.accountId,account.id),eq(paperPositions.status,"open"))),
  db.select().from(marketCandles).orderBy(desc(marketCandles.openTime)).limit(1000),
  db.select().from(marketCandles).where(and(eq(marketCandles.symbol,signal.symbol),eq(marketCandles.timeframe,signalInterval),eq(marketCandles.isFinal,true))).orderBy(desc(marketCandles.openTime)).limit(1)
 ]);
 const settings=settingsRows[0];if(!settings)return NextResponse.json({error:"REFLEX risk settings are missing"},{status:409});
 const markBySymbol=new Map<string,number>();for(const c of latestCandles)if(!markBySymbol.has(c.symbol))markBySymbol.set(c.symbol,Number(c.close));
 const signalBar=signalCandles[0],mark=signalBar?Number(signalBar.close):markBySymbol.get(signal.symbol);
 if(!mark||!Number.isFinite(mark)||!signalBar)return NextResponse.json({error:"No verified market price is stored for this asset and timeframe. Sync market candles first."},{status:409});
 if(Date.now()-signalBar.closeTime.getTime()>24*60*60*1000)return NextResponse.json({error:"Market price is stale. Refresh the market feed before paper execution."},{status:409});
 const equity=Number(account.equity),entry=mark,stop=Number(signal.stopLoss),target=Number(signal.takeProfit1);
 const trade=validateTrade({direction:signal.direction as "LONG"|"SHORT",entry,stopLoss:stop,takeProfit1:target,riskBudget:equity*0.0025,equity,maxRiskPercent:0.25,minRewardRisk:1.5});
 const openExposure=positions.map(p=>({symbol:p.symbol,notional:Number(p.quantity)*(markBySymbol.get(p.symbol)??Number(p.averageEntry))}));
 const portfolio=validatePortfolioRisk({
  killSwitchEnabled:switchRows[0]?.enabled??true,equity,peakEquity:Number(account.peakEquity),dayStartEquity:Number(account.dayStartEquity),currentEquity:equity,
  proposedNotional:trade.approved?trade.quantity*entry:0,symbol:signal.symbol,openPositions:openExposure,
  maxPositionPct:Number(settings.maxPositionPct),maxGrossExposurePct:Number(settings.maxGrossExposurePct),maxSymbolExposurePct:Number(settings.maxSymbolExposurePct),
  maxDailyLossPct:Number(settings.maxDailyLossPct),maxDrawdownPct:Number(settings.maxDrawdownPct),maxConcurrentPositions:settings.maxConcurrentPositions
 });
 if(!trade.approved||!portfolio.approved){
  const reason=!trade.approved?trade.reason:("reason" in portfolio?portfolio.reason:"PORTFOLIO_RISK_REJECTED");
  await db.insert(riskEvents).values({id:randomUUID(),accountId:account.id,eventType:"PAPER_ORDER_BLOCKED",severity:"blocked",reason,metrics:("metrics" in portfolio)?portfolio.metrics:{}});
  return NextResponse.json({approved:false,reason,stage:!trade.approved?"trade_validation":"portfolio_reflex"},{status:409});
 }
 const slippageBps=5,feeBps=10,fill=signal.direction==="LONG"?entry*(1+slippageBps/10000):entry*(1-slippageBps/10000);
 const quantity=trade.quantity,notional=quantity*fill,fee=notional*feeBps/10000,positionId=randomUUID(),orderId=randomUUID();
 const side=signal.direction==="LONG"?"buy":"sell";
 await db.insert(paperPositions).values({id:positionId,accountId:account.id,strategyId:signal.strategyId,symbol:signal.symbol,side:signal.direction==="LONG"?"long":"short",quantity:String(quantity),averageEntry:String(fill),stopLoss:String(stop),takeProfit1:String(target),takeProfit2:signal.takeProfit2===null?null:signal.takeProfit2===undefined?null:String(signal.takeProfit2),status:"open"});
 await db.insert(paperOrders).values({id:orderId,accountId:account.id,positionId,clientOrderId:`signal:${signal.id}:${account.id}`,symbol:signal.symbol,orderType:"market",side,quantity:String(quantity),requestedPrice:String(entry),fillPrice:String(fill),fee:String(fee),slippage:String(Math.abs(fill-entry)*quantity),status:"filled",sourceSignalId:signal.id,filledAt:new Date()});
 await db.update(portfolioAccounts).set({cashBalance:String(Number(account.cashBalance)-fee),equity:String(equity-fee),updatedAt:new Date()}).where(eq(portfolioAccounts.id,account.id));
 await db.insert(riskEvents).values({id:randomUUID(),accountId:account.id,eventType:"PAPER_ORDER_APPROVED",severity:"info",reason:"REFLEX approved the paper order",metrics:{notional,fee,quantity}});
 await db.insert(auditEvents).values({id:randomUUID(),eventType:"PAPER_ORDER_FILLED",actor:gate.user.id,entityId:orderId,details:{signalId:signal.id,accountId:account.id,symbol:signal.symbol,quantity,fill,fee}});
 return NextResponse.json({accepted:true,mode:"paper",liveExecutionEnabled:false,orderId,positionId,quantity,fillPrice:fill,fee,reflex:{trade,portfolio}},{status:201});
}
