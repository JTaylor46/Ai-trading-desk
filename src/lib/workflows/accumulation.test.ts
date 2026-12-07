import { describe,expect,it } from "vitest";
import { planAccumulation } from "./accumulation";
describe("accumulation planner",()=>{
 it("allocates contribution across the target weights",()=>{
  const result=planAccumulation(100,[{symbol:"XRP",targetWeightPct:0.5,price:2},{symbol:"XLM",targetWeightPct:0.5,price:0.1}]);
  expect(result[0].amount).toBe(50);expect(result[0].units).toBe(25);
 });
 it("rejects allocations that do not sum to one",()=>expect(()=>planAccumulation(100,[{symbol:"XRP",targetWeightPct:0.8,price:2}])).toThrow());
});
