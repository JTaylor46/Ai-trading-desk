import { createHash } from "node:crypto";
import { and,asc,eq } from "drizzle-orm";
import { NextRequest,NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db/client";
import { marketCandles } from "@/lib/db/schema";
import { refreshPaperPortfolio } from "@/lib/portfolio/mark-to-market";
export const runtime="nodejs";
const pairs:Record<string,string>={XRP:"XRPUSDT",XLM:"XLMUSDT",HBAR:"HBARUSDT",XDC:"XDCUSDT",BTC:"BTCUSDT",ETH:"ETHUSDT",SOL:"SOLUSDT"};
const intervals=["1m","5m","15m","30m","1h","4h","1d"];
type Kline=[number,string,string,string,string,string,number];
export async function GET(request:NextRequest){
 const gate=await requireSession();if(!gate.user)return gate.response!;
 const params=request.nextUrl.searchParams,symbol=(params.get("symbol")??"XRP").toUpperCase(),interval=params.get("interval")??"1h";
 const limit=Math.min(1000,Math.max(10,Number(params.get("limit")??500))),start=params.get("startTime"),end=params.get("endTime");
 const pair=pairs[symbol];
 if(!pair||!intervals.includes(interval)||!Number.isFinite(limit))return NextResponse.json({error:"Unsupported symbol, interval or limit"},{status:400});
 if(start&&(!Number.isFinite(Date.parse(start))))return NextResponse.json({error:"startTime must be an ISO date"},{status:400});
 if(end&&(!Number.isFinite(Date.parse(end))))return NextResponse.json({error:"endTime must be an ISO date"},{status:400});
 try{
  const infoRes=await fetch(`https://data-api.binance.vision/api/v3/exchangeInfo?symbol=${pair}`,{cache:"no-store"});
  if(!infoRes.ok)return NextResponse.json({error:"Market source exchange metadata unavailable"},{status:502});
  const info=await infoRes.json() as {symbols?:Array<{symbol:string;status:string}>};
  if(!info.symbols?.some(s=>s.symbol===pair&&s.status==="TRADING"))return NextResponse.json({error:`${pair} is not confirmed as a trading market on this source`,source:"Binance Spot public market data"},{status:422});
  const query=new URLSearchParams({symbol:pair,interval,limit:String(limit)});
  if(start)query.set("startTime",String(Date.parse(start)));
  if(end)query.set("endTime",String(Date.parse(end)));
  const response=await fetch(`https://data-api.binance.vision/api/v3/klines?${query}`,{cache:"no-store"});
  if(!response.ok)return NextResponse.json({error:"Market candle request failed",upstreamStatus:response.status},{status:502});
  const rows=await response.json() as Kline[],now=Date.now(),closed=rows.filter(k=>k[6]<now),db=getDb();
  for(const k of closed){
   const openTime=new Date(k[0]),closeTime=new Date(k[6]),id=createHash("sha256").update(`binance:${pair}:${interval}:${k[0]}`).digest("hex");
   await db.insert(marketCandles).values({id,source:"binance-spot-public",symbol,timeframe:interval,openTime,closeTime,open:k[1],high:k[2],low:k[3],close:k[4],volume:k[5],isFinal:true})
    .onConflictDoUpdate({target:[marketCandles.source,marketCandles.symbol,marketCandles.timeframe,marketCandles.openTime],set:{closeTime,open:k[1],high:k[2],low:k[3],close:k[4],volume:k[5],isFinal:true}});
  }
  await refreshPaperPortfolio(symbol,closed.map(k=>({high:Number(k[2]),low:Number(k[3]),close:Number(k[4]),closeTime:new Date(k[6])})));
  const stored=await db.select().from(marketCandles).where(and(eq(marketCandles.source,"binance-spot-public"),eq(marketCandles.symbol,symbol),eq(marketCandles.timeframe,interval))).orderBy(asc(marketCandles.openTime)).limit(10000);
  return NextResponse.json({source:"Binance Spot public market data",symbol,pair,interval,received:closed.length,stored:stored.length,latestCandleAt:stored.at(-1)?.closeTime??null,candles:stored,quality:{closedCandlesOnly:true,exchangeInfoVerified:true,marketDataOnly:true,historyPageLimit:1000}});
 }catch{return NextResponse.json({error:"Market data source unavailable"},{status:503});}
}
