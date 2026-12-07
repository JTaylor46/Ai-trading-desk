export type ProposedTrade={direction:"LONG"|"SHORT";entry:number;stopLoss:number;takeProfit1:number;riskBudget:number;equity:number;maxRiskPercent:number;minRewardRisk?:number};
export type RiskResult={approved:true;quantity:number;riskAmount:number;rewardRisk:number}|{approved:false;reason:string};
export function validateTrade(i:ProposedTrade):RiskResult {
 const values=[i.entry,i.stopLoss,i.takeProfit1,i.riskBudget,i.equity,i.maxRiskPercent];
 if(values.some(v=>!Number.isFinite(v)||v<=0))return {approved:false,reason:"INVALID_OR_NON_POSITIVE_INPUT"};
 const riskPerUnit=Math.abs(i.entry-i.stopLoss);
 if(riskPerUnit<=0)return {approved:false,reason:"STOP_DISTANCE_MUST_BE_POSITIVE"};
 if(i.direction==="LONG"&&!(i.stopLoss<i.entry&&i.takeProfit1>i.entry))return {approved:false,reason:"INVALID_LONG_PRICE_STRUCTURE"};
 if(i.direction==="SHORT"&&!(i.stopLoss>i.entry&&i.takeProfit1<i.entry))return {approved:false,reason:"INVALID_SHORT_PRICE_STRUCTURE"};
 const riskAmount=Math.min(i.riskBudget,i.equity*i.maxRiskPercent/100);
 if(riskAmount<=0)return {approved:false,reason:"RISK_BUDGET_EXCEEDED_OR_ZERO"};
 const rewardRisk=Math.abs(i.takeProfit1-i.entry)/riskPerUnit;
 if(rewardRisk<(i.minRewardRisk??1.5))return {approved:false,reason:"MINIMUM_REWARD_RISK_NOT_MET"};
 return {approved:true,quantity:riskAmount/riskPerUnit,riskAmount,rewardRisk};
}
export type OpenExposure={symbol:string;notional:number};
export type PortfolioRiskInput={killSwitchEnabled:boolean;equity:number;peakEquity:number;dayStartEquity:number;currentEquity:number;proposedNotional:number;symbol:string;openPositions:OpenExposure[];maxPositionPct:number;maxGrossExposurePct:number;maxSymbolExposurePct:number;maxDailyLossPct:number;maxDrawdownPct:number;maxConcurrentPositions:number};
export type PortfolioRiskResult={approved:true;grossExposurePct:number;symbolExposurePct:number;dailyLossPct:number;drawdownPct:number}|{approved:false;reason:string;metrics:Record<string,number>};
export function validatePortfolioRisk(i:PortfolioRiskInput):PortfolioRiskResult {
 const n=[i.equity,i.peakEquity,i.dayStartEquity,i.currentEquity,i.proposedNotional,i.maxPositionPct,i.maxGrossExposurePct,i.maxSymbolExposurePct,i.maxDailyLossPct,i.maxDrawdownPct];
 if(n.some(v=>!Number.isFinite(v))||i.equity<=0||i.peakEquity<=0||i.dayStartEquity<=0||i.proposedNotional<=0)return {approved:false,reason:"INVALID_PORTFOLIO_METRICS",metrics:{}};
 const gross=i.openPositions.reduce((s,p)=>s+Math.max(0,p.notional),0),same=i.openPositions.filter(p=>p.symbol===i.symbol).reduce((s,p)=>s+Math.max(0,p.notional),0);
 const metrics={grossExposurePct:(gross+i.proposedNotional)/i.equity,symbolExposurePct:(same+i.proposedNotional)/i.equity,dailyLossPct:Math.max(0,(i.dayStartEquity-i.currentEquity)/i.dayStartEquity),drawdownPct:Math.max(0,(i.peakEquity-i.currentEquity)/i.peakEquity)};
 const reject=(reason:string):PortfolioRiskResult=>({approved:false,reason,metrics});
 if(i.killSwitchEnabled)return reject("KILL_SWITCH_ACTIVE");
 if(i.openPositions.length>=i.maxConcurrentPositions)return reject("MAX_CONCURRENT_POSITIONS");
 if(i.proposedNotional/i.equity>i.maxPositionPct)return reject("MAX_POSITION_EXPOSURE");
 if(metrics.grossExposurePct>i.maxGrossExposurePct)return reject("MAX_GROSS_EXPOSURE");
 if(metrics.symbolExposurePct>i.maxSymbolExposurePct)return reject("MAX_SYMBOL_EXPOSURE");
 if(metrics.dailyLossPct>=i.maxDailyLossPct)return reject("DAILY_LOSS_LIMIT");
 if(metrics.drawdownPct>=i.maxDrawdownPct)return reject("MAX_DRAWDOWN");
 return {approved:true,...metrics};
}