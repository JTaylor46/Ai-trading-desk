import { describe,expect,it } from "vitest";
import { runBacktest } from "./backtest";
import type { ReplayCandle } from "./engine";
const candles:ReplayCandle[]=[
 {timestamp:1,open:100,high:101,low:99,close:100,volume:1},
 {timestamp:2,open:100,high:101,low:99,close:100,volume:1},
 {timestamp:3,open:100,high:110,low:99,close:108,volume:1},
 {timestamp:4,open:108,high:109,low:102,close:105,volume:1}
];
describe("chronological backtest",()=>{
 it("exposes no future candles to the strategy evaluator",()=>{
  const lengths:number[]=[];
  runBacktest(candles,{initialEquity:10000,riskPerTradePct:1,feeBps:0,slippageBps:0},history=>{lengths.push(history.length);return {direction:"WAIT"};});
  expect(lengths).toEqual([1,2,3,4]);
 });
 it("executes an intent on the next candle open and charges costs",()=>{
  const result=runBacktest(candles,{initialEquity:10000,riskPerTradePct:1,feeBps:10,slippageBps:5},history=>history.length===2?{direction:"LONG",stopLoss:95,takeProfit:110,confidence:1}:{direction:"WAIT"});
  expect(result.trades.length).toBe(1);
  expect(result.trades[0].entryTime).toBe(3);
  expect(result.trades[0].entryPrice).toBeGreaterThan(100);
  expect(result.trades[0].fees).toBeGreaterThan(0);
 });
});
