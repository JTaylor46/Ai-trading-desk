import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import { brainDecisions } from "@/lib/db/schema";
import { requestBrainDecision,type BrainInput } from "./provider";
export async function evaluateWithBrain(input:BrainInput,signalId?:string,accountId?:string){
 const result=await requestBrainDecision(input);
 await getDb().insert(brainDecisions).values({
  id:randomUUID(),signalId:signalId??null,accountId:accountId??null,provider:result.provider,model:result.model,promptVersion:"brain-v1",
  decision:result.decision.decision,confidence:String(result.decision.confidence),rationale:result.decision.rationale,
  structuredOutput:result.decision as unknown as Record<string,unknown>,inputSnapshot:input as unknown as Record<string,unknown>,latencyMs:result.latencyMs
 });
 return result;
}
