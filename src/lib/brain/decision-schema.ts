import { z } from "zod";

export const brainDecisionSchema = z.object({
  decision: z.enum(["LONG","SHORT","WAIT","REJECT"]),
  confidence: z.number().min(0).max(1),
  rationale: z.string().min(1).max(2000),
  invalidation: z.string().max(500).default(""),
  catalysts: z.array(z.string().max(300)).max(8).default([]),
  risks: z.array(z.string().max(300)).max(8).default([]),
  suggestedEntry: z.number().positive().nullable().default(null),
  suggestedStopLoss: z.number().positive().nullable().default(null),
  suggestedTakeProfit: z.number().positive().nullable().default(null),
  timeframe: z.string().max(20),
  abstain: z.boolean().default(false)
}).superRefine((decision,ctx)=>{
  if((decision.decision==="LONG"||decision.decision==="SHORT")&&!decision.abstain){
    if(decision.suggestedEntry===null||decision.suggestedStopLoss===null||decision.suggestedTakeProfit===null)ctx.addIssue({code:"custom",message:"Directional decisions require entry, stop and target prices."});
    else if(decision.decision==="LONG"&&!(decision.suggestedStopLoss<decision.suggestedEntry&&decision.suggestedTakeProfit>decision.suggestedEntry))ctx.addIssue({code:"custom",message:"LONG decision prices are inconsistent."});
    else if(decision.decision==="SHORT"&&!(decision.suggestedStopLoss>decision.suggestedEntry&&decision.suggestedTakeProfit<decision.suggestedEntry))ctx.addIssue({code:"custom",message:"SHORT decision prices are inconsistent."});
  }
});
export type BrainDecision = z.infer<typeof brainDecisionSchema>;
