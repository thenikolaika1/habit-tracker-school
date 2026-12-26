import {test} from "node:test";
import assert from "node:assert/strict";
import {summitResult,migrateSummits} from "../js/logic/summits.js";
import {migrate} from "../js/state/storage.js";
const h={id:"h",type:"boolean",createdAt:"2026-12-30T12:00:00Z"};
const entries={h:{"2026-12-30":true,"2026-12-31":true}};
test("summit award uses existing reward gate, exact result and no future dates",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2026,11,31,12)});
 assert.equal(summitResult(2026,11,[h],entries,"2026-12-30",[],"2026-12-30"),null);
 const r=summitResult(2026,11,[h],entries,"2026-12-30",[]);
 assert.deepEqual(r,{month:"2026-12",conqueredOn:"2026-12-31",percent:100,marks:2,perfect:2,points:20,bestCounted:2,bestAny:2});
 assert.deepEqual(migrateSummits({"2026-12":r}),{"2026-12":r});
 assert.deepEqual(migrate({schemaVersion:4,habits:[h],entries,meta:{summits:{"2026-12":r}}}).meta.summits,{"2026-12":r});
});
test("trailing global pause does not grant a summit; invalid import is rejected",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2026,11,31,12)});
 const habit={...h,createdAt:"2026-12-29T12:00:00Z"};
 assert.equal(summitResult(2026,11,[habit],{h:{"2026-12-29":true,"2026-12-30":true}},"2026-12-29",[{startedOn:"2026-12-30",resumedOn:null}]),null);
 assert.deepEqual(migrateSummits({"2026-12":{month:"2026-12",conqueredOn:"2026-12-32",percent:100,marks:1,perfect:1,points:10,bestCounted:1,bestAny:1}}),{});
});
import {recoverPastSummits,yearCollection} from "../js/logic/summits.js";
import {summitMedal} from "../js/components/summitCard.js";
test("previous year recovery only with complete evidence, stable immutable records",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2027,0,2,12)});
 const records=recoverPastSummits({},[h],entries,"2026-12-30",[]);
 assert.equal(records["2026-12"].marks,2);
 assert.deepEqual(recoverPastSummits(records,[h],{},"2026-12-30",[]),records);
 assert.deepEqual(recoverPastSummits({},[h],{h:{"2026-12-30":true}},"2026-12-30",[]),{});
 assert.equal(yearCollection(2026,records,[h],entries,"2026-12-30",[]).count,1);
 assert.equal(yearCollection(2027,records,[h],entries,"2026-12-30",[]).count,0);
});
test("12 distinct original seasonal SVG medals",()=>{
 const arts=Array.from({length:12},(_,i)=>summitMedal("2026-"+String(i+1).padStart(2,"0")).replace(/2026\d\d/g,"month").replace(/>\d\d<\/text>/,">month</text>"));
 assert.equal(new Set(arts).size,12);
});
