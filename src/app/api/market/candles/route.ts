import { createHash } from "node:crypto";
import { and,asc,eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { marketCandles } from "@/lib/db/schema";
export const runtime="nodejs";
const pairs:Record<string,string>={XRP:"XRPUSDT",XLM:"XLMUSDT",HBAR:"HBARUSDT",XDC:"XDCUSDT",BTC:"BTCUSDT",ETH:"ETHUSDT",SOL:"SOLUSDT"};
const intervals=["1m","5m","15m","30m","1h","4h","1d"];
type Kline=[number,string,string,string,string,string,number];
export async function GET(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const symbol=(request.nextUrl.searchParams.get("symbol")??"XRP").toUpperCase(),interval=request.nextUrl.searchParams.get("interval")??"1h";
 const limit=Math.min(1000,Math.max(10,Number(request.nextUrl.searchParams.get("limit")??500)));
 const pair=pairs[symbol];if(!pair||!intervals.includes(interval)||!Number.isFinite(limit))return NextResponse.json({error:"Unsupported symbol, interval or limit"},{status:400});
 try{
  const infoRes=await fetch(`https://data-api.binance.vision/api/v3/exchangeInfo?symbol=${pair}`,{cache:"no-store"});
  if(!infoRes.ok)return NextResponse.json({error:"Market source exchange metadata unavailable"},{status:502});
  const info=await infoRes.json() as {symbols?:Array<{symbol:string;status:string}>};
  if(!info.symbols?.some(s=>s.symbol===pair&&s.status==="TRADING"))return NextResponse.json({error:`${pair} is not confirmed as a trading market on this source`,source:"Binance Spot public market data"},{status:422});
  const response=await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=${interval}&limit=${limit}`,{cache:"no-store"});
  if(!response.ok)return NextResponse.json({error:"Market candle request failed",upstreamStatus:response.status},{status:502});
  const rows=await response.json() as Kline[],now=Date.now();
  const closed=rows.filter(k=>k[6]<now);
  const db=getDb();
  for(const k of closed){
   const openTime=new Date(k[0]),closeTime=new Date(k[6]),id=createHash("sha256").update(`binance:${pair}:${interval}:${k[0]}`).digest("hex");
   await db.insert(marketCandles).values({id,source:"binance-spot-public",symbol,timeframe:interval,openTime,closeTime,open:k[1],high:k[2],low:k[3],close:k[4],volume:k[5],isFinal:true})
    .onConflictDoUpdate({target:[marketCandles.source,marketCandles.symbol,marketCandles.timeframe,marketCandles.openTime],set:{closeTime,open:k[1],high:k[2],low:k[3],close:k[4],volume:k[5],isFinal:true}});
  }
  const stored=await db.select().from(marketCandles).where(and(eq(marketCandles.source,"binance-spot-public"),eq(marketCandles.symbol,symbol),eq(marketCandles.timeframe,interval))).orderBy(asc(marketCandles.openTime)).limit(limit);
  return NextResponse.json({source:"Binance Spot public market data",symbol,pair,interval,count:stored.length,latestCandleAt:stored.at(-1)?.closeTime??null,candles:stored,quality:{closedCandlesOnly:true,exchangeInfoVerified:true,marketDataOnly:true}});
 }catch{return NextResponse.json({error:"Market data source unavailable"},{status:503});}
}
