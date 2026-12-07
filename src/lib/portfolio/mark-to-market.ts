import { randomUUID } from "node:crypto";
import { and,eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { auditEvents,killSwitch,paperOrders,paperPositions,portfolioAccounts,riskEvents,riskSettings } from "@/lib/db/schema";

export async function refreshPaperPortfolio(symbol:string,bar:{high:number;low:number;close:number;closeTime:Date}) {
 const db=getDb(),accounts=await db.select().from(portfolioAccounts).where(eq(portfolioAccounts.enabled,true));
 const today=new Date().toISOString().slice(0,10),slippageRate=5/10000,feeRate=10/10000;
 for(const account of accounts){
  const positions=await db.select().from(paperPositions).where(and(eq(paperPositions.accountId,account.id),eq(paperPositions.status,"open")));
  let cash=Number(account.cashBalance),realizedToday=account.dailyPnlDate===today?Number(account.dailyRealizedPnl):0;
  for(const position of positions){
   if(position.symbol!==symbol)continue;
   const side=position.side as "long"|"short",stop=position.stopLoss===null?null:Number(position.stopLoss),target=position.takeProfit1===null?null:Number(position.takeProfit1);
   const stopHit=stop!==null&&(side==="long"?bar.low<=stop:bar.high>=stop);
   const targetHit=target!==null&&(side==="long"?bar.high>=target:bar.low<=target);
   const exitReason=stopHit?"stop_loss":targetHit?"take_profit":null;
   const rawExit=stopHit?stop:targetHit?target:bar.close,qty=Number(position.quantity),entry=Number(position.averageEntry);
   if(exitReason){
    const exit=side==="long"?rawExit*(1-slippageRate):rawExit*(1+slippageRate);
    const gross=(exit-entry)*qty*(side==="long"?1:-1),exitFee=Math.abs(exit*qty)*feeRate;
    const opening=await db.select().from(paperOrders).where(and(eq(paperOrders.positionId,position.id),eq(paperOrders.orderType,"market"))).limit(1);
    const entryFee=Number(opening[0]?.fee??0),realized=gross-entryFee-exitFee;
    cash+=gross-exitFee;realizedToday+=realized;
    const closeId=randomUUID();
    await db.insert(paperOrders).values({id:closeId,accountId:account.id,positionId:position.id,clientOrderId:`close:${position.id}:${bar.closeTime.toISOString()}`,symbol:position.symbol,orderType:exitReason==="stop_loss"?"stop":"take_profit",side:side==="long"?"sell":"buy",quantity:String(qty),requestedPrice:String(rawExit),fillPrice:String(exit),fee:String(exitFee),slippage:String(Math.abs(exit-rawExit)*qty),status:"filled",filledAt:bar.closeTime});
    await db.update(paperPositions).set({status:"closed",realizedPnl:String(realized),unrealizedPnl:"0",closedAt:bar.closeTime}).where(eq(paperPositions.id,position.id));
    await db.insert(auditEvents).values({id:randomUUID(),eventType:"PAPER_POSITION_CLOSED",actor:"system",entityId:position.id,details:{reason:exitReason,rawExit,fillPrice:exit,realizedPnl:realized}});
   }else{
    const pnl=(bar.close-entry)*qty*(side==="long"?1:-1);
    await db.update(paperPositions).set({unrealizedPnl:String(pnl)}).where(eq(paperPositions.id,position.id));
   }
  }
  const refreshed=await db.select().from(paperPositions).where(and(eq(paperPositions.accountId,account.id),eq(paperPositions.status,"open")));
  const unrealized=refreshed.reduce((sum,p)=>sum+Number(p.unrealizedPnl),0),equity=cash+unrealized;
  const dayStart=account.dailyPnlDate===today?Number(account.dayStartEquity):equity;
  const peak=Math.max(Number(account.peakEquity),equity);
  await db.update(portfolioAccounts).set({cashBalance:String(cash),equity:String(equity),peakEquity:String(peak),dayStartEquity:String(dayStart),dailyPnlDate:today,dailyRealizedPnl:String(realizedToday),updatedAt:new Date()}).where(eq(portfolioAccounts.id,account.id));
  const settings=(await db.select().from(riskSettings).where(eq(riskSettings.accountId,account.id)).limit(1))[0];
  if(settings&&dayStart>0&&peak>0){
   const dailyLoss=Math.max(0,(dayStart-equity)/dayStart),drawdown=Math.max(0,(peak-equity)/peak);
   const reason=dailyLoss>=Number(settings.maxDailyLossPct)?"AUTOMATIC_DAILY_LOSS_LIMIT":drawdown>=Number(settings.maxDrawdownPct)?"AUTOMATIC_MAX_DRAWDOWN":null;
   if(reason){
    await db.update(killSwitch).set({enabled:true,reason:`${reason} for ${account.name}`,activatedBy:"system",activatedAt:new Date(),updatedAt:new Date()}).where(eq(killSwitch.id,"global"));
    await db.insert(riskEvents).values({id:randomUUID(),accountId:account.id,eventType:reason,severity:"critical",reason,metrics:{dailyLossPct:dailyLoss,drawdownPct:drawdown,equity}});
   }
  }
 }
}
