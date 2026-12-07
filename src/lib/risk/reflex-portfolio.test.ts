import { describe,expect,it } from "vitest";
import { validatePortfolioRisk } from "./reflex";
const base={killSwitchEnabled:false,equity:10000,peakEquity:10000,dayStartEquity:10000,currentEquity:10000,proposedNotional:1000,symbol:"XRP",openPositions:[],maxPositionPct:0.2,maxGrossExposurePct:0.5,maxSymbolExposurePct:0.15,maxDailyLossPct:0.02,maxDrawdownPct:0.1,maxConcurrentPositions:4};
describe("REFLEX portfolio controls",()=>{
 it("approves a trade within configured exposure limits",()=>expect(validatePortfolioRisk(base).approved).toBe(true));
 it("blocks when the kill switch is active",()=>expect(validatePortfolioRisk({...base,killSwitchEnabled:true})).toMatchObject({approved:false,reason:"KILL_SWITCH_ACTIVE"}));
 it("blocks daily loss limit breaches",()=>expect(validatePortfolioRisk({...base,currentEquity:9700})).toMatchObject({approved:false,reason:"DAILY_LOSS_LIMIT"}));
 it("blocks gross exposure breaches",()=>expect(validatePortfolioRisk({...base,openPositions:[{symbol:"BTC",notional:4500}]})).toMatchObject({approved:false,reason:"MAX_GROSS_EXPOSURE"}));
});
