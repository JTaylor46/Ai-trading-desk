import { validateTrade,validatePortfolioRisk,type PortfolioRiskInput,type ProposedTrade } from "@/lib/risk/reflex";
export function approveActiveTrade(trade:ProposedTrade,portfolio:PortfolioRiskInput) {
 const sizing=validateTrade(trade);
 if(!sizing.approved)return {approved:false as const,stage:"trade_validation",reason:sizing.reason};
 const check=validatePortfolioRisk({...portfolio,proposedNotional:sizing.quantity*trade.entry});
 if(!check.approved)return {approved:false as const,stage:"portfolio_reflex",reason:check.reason,metrics:check.metrics};
 return {approved:true as const,quantity:sizing.quantity,riskAmount:sizing.riskAmount,rewardRisk:sizing.rewardRisk,portfolio:check};
}