import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { evaluateWithBrain } from "@/lib/brain/evaluate";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.symbol!=="string"||typeof body.timeframe!=="string"||!body.signal)return NextResponse.json({error:"symbol, timeframe and signal are required"},{status:400});
 try{
  const result=await evaluateWithBrain({symbol:body.symbol,timeframe:body.timeframe,signal:body.signal,marketContext:body.marketContext??{},portfolioContext:body.portfolioContext??{},riskContext:body.riskContext??{}},typeof body.signalId==="string"?body.signalId:undefined,typeof body.accountId==="string"?body.accountId:undefined);
  return NextResponse.json({advisoryOnly:true,...result});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"BRAIN evaluation failed"},{status:503});}
}
