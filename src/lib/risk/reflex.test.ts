import { describe, expect, it } from "vitest";
import { validateTrade } from "./reflex";
describe("REFLEX risk validation",()=>{
 it("approves a valid long",()=>{const r=validateTrade({direction:"LONG",entry:100,stopLoss:95,takeProfit1:107.5,riskBudget:100,equity:10000,maxRiskPercent:1});expect(r.approved).toBe(true);if(r.approved)expect(r.quantity).toBe(20);});
 it("rejects an invalid long stop",()=>{const r=validateTrade({direction:"LONG",entry:100,stopLoss:101,takeProfit1:110,riskBudget:100,equity:10000,maxRiskPercent:1});expect(r).toEqual({approved:false,reason:"INVALID_LONG_PRICE_STRUCTURE"});});
 it("rejects insufficient reward/risk",()=>{const r=validateTrade({direction:"SHORT",entry:100,stopLoss:105,takeProfit1:95,riskBudget:100,equity:10000,maxRiskPercent:1});expect(r).toEqual({approved:false,reason:"MINIMUM_REWARD_RISK_NOT_MET"});});
});
