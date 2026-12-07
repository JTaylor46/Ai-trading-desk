import { brainDecisionSchema, type BrainDecision } from "./decision-schema";

export type BrainInput = {
  symbol: string; timeframe: string; signal: unknown; marketContext: unknown;
  portfolioContext: unknown; riskContext: unknown;
};

export async function requestBrainDecision(input: BrainInput): Promise<{decision:BrainDecision;provider:string;model:string;latencyMs:number}> {
  const provider = process.env.BRAIN_PROVIDER ?? "disabled";
  const endpoint = process.env.BRAIN_API_BASE_URL;
  const apiKey = process.env.BRAIN_API_KEY ?? process.env.AI_GATEWAY_API_KEY;
  const model = process.env.BRAIN_MODEL;
  if (provider === "disabled" || !endpoint || !apiKey || !model) throw new Error("BRAIN provider is not configured");
  if (provider !== "openai-compatible" && provider !== "vercel-ai-gateway") throw new Error("Unsupported BRAIN provider adapter");
  const started = Date.now();
  const response = await fetch(endpoint.replace(/\/$/,"") + "/chat/completions", {
    method:"POST", headers:{"content-type":"application/json",authorization:`Bearer ${apiKey}`},
    body:JSON.stringify({
      model, temperature:0.1,
      response_format:{type:"json_object"},
      messages:[
        {role:"system",content:"You are BRAIN, an advisory crypto market analyst. Return only JSON matching the requested decision fields. Never invent market data. If evidence is insufficient, output WAIT with abstain=true. You cannot authorize orders. REFLEX independently controls risk. Do not treat a signal as proof."},
        {role:"user",content:JSON.stringify({task:"Evaluate the supplied structured context and return a conservative decision.",...input,requiredShape:{decision:"LONG|SHORT|WAIT|REJECT",confidence:"0..1",rationale:"string",invalidation:"string",catalysts:["string"],risks:["string"],suggestedEntry:"number|null",suggestedStopLoss:"number|null",suggestedTakeProfit:"number|null",timeframe:"string",abstain:"boolean"}})}
      ]
    })
  });
  if (!response.ok) throw new Error(`BRAIN provider returned HTTP ${response.status}`);
  const payload = await response.json() as {choices?:Array<{message?:{content?:string}}>};
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("BRAIN provider returned an empty decision");
  const parsed = brainDecisionSchema.parse(JSON.parse(content));
  return {decision:parsed,provider,model,latencyMs:Date.now()-started};
}
