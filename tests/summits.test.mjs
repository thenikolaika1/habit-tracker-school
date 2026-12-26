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
