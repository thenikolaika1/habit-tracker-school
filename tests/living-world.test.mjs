import {test} from "node:test";
import assert from "node:assert/strict";
import {worldPeriod,worldStage} from "../js/logic/livingWorld.js";
test("local scenery boundaries are independent of interface theme",()=>{
 for(const [h,expected] of [[0,"night"],[4,"night"],[5,"morning"],[9,"morning"],[10,"day"],[16,"day"],[17,"evening"],[20,"evening"],[21,"night"],[23,"night"]])
   assert.equal(worldPeriod(new Date(2026,11,26,h)),expected);
});
test("five exact ascent stages without rounding up",()=>{
 for(const [n,s] of [[0,0],[.2499,0],[.25,1],[.5,2],[.75,3],[.9999,3],[1,4],[-1,0],[2,4],[NaN,0]])assert.equal(worldStage(n),s);
});
