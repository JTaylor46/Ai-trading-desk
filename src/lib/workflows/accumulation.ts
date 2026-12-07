export type AccumulationAllocation={symbol:string;targetWeightPct:number;price:number};
export function planAccumulation(contribution:number,allocations:AccumulationAllocation[]) {
  if(!Number.isFinite(contribution)||contribution<=0)throw new Error("Contribution must be positive");
  const valid=allocations.filter(a=>a.targetWeightPct>0),total=valid.reduce((s,a)=>s+a.targetWeightPct,0);
  if(!valid.length||Math.abs(total-1)>0.0001)throw new Error("Accumulation target weights must sum to 1");
  return valid.map(a=>{if(!Number.isFinite(a.price)||a.price<=0)throw new Error(`Missing valid price for ${a.symbol}`);const amount=contribution*a.targetWeightPct;return {symbol:a.symbol,amount,units:amount/a.price,price:a.price};});
}