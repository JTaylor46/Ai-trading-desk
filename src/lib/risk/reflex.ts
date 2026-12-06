export type ProposedTrade = {
  direction: "LONG" | "SHORT";
  entry: number;
  stopLoss: number;
  takeProfit1: number;
  riskBudget: number;
  equity: number;
  maxRiskPercent: number;
  minRewardRisk?: number;
};

export type RiskResult = { approved: true; quantity: number; riskAmount: number; rewardRisk: number } | { approved: false; reason: string };

export function validateTrade(input: ProposedTrade): RiskResult {
  const values = [input.entry, input.stopLoss, input.takeProfit1, input.riskBudget, input.equity, input.maxRiskPercent];
  if (values.some((value) => !Number.isFinite(value) || value <= 0)) return { approved: false, reason: "INVALID_OR_NON_POSITIVE_INPUT" };
  const riskPerUnit = Math.abs(input.entry - input.stopLoss);
  if (riskPerUnit <= 0) return { approved: false, reason: "STOP_DISTANCE_MUST_BE_POSITIVE" };
  if (input.direction === "LONG" && !(input.stopLoss < input.entry && input.takeProfit1 > input.entry)) return { approved: false, reason: "INVALID_LONG_PRICE_STRUCTURE" };
  if (input.direction === "SHORT" && !(input.stopLoss > input.entry && input.takeProfit1 < input.entry)) return { approved: false, reason: "INVALID_SHORT_PRICE_STRUCTURE" };
  const riskAmount = Math.min(input.riskBudget, input.equity * input.maxRiskPercent / 100);
  if (riskAmount <= 0) return { approved: false, reason: "RISK_BUDGET_EXCEEDED_OR_ZERO" };
  const reward = Math.abs(input.takeProfit1 - input.entry);
  const rewardRisk = reward / riskPerUnit;
  if (rewardRisk < (input.minRewardRisk ?? 1.5)) return { approved: false, reason: "MINIMUM_REWARD_RISK_NOT_MET" };
  return { approved: true, quantity: riskAmount / riskPerUnit, riskAmount, rewardRisk };
}
