import {test} from "node:test";
import assert from "node:assert/strict";
import {datePickerRules,yearBlock} from "../js/components/monthYearPicker.js";
test("progress picker excludes future months without changing the past",()=>{
 const r=datePickerRules({maxYear:2027,maxMonth:{year:2027,month:0}});
 assert.equal(r.monthAllowed(2026,11),true);
 assert.equal(r.monthAllowed(2027,0),true);
 assert.equal(r.monthAllowed(2027,1),false);
 assert.equal(r.yearAllowed(2028),false);
 assert.equal(r.adjacentYear(2027,1),null);
});
test("habit picker preserves future read-only browsing and valid month bounds",()=>{
 const r=datePickerRules();
 assert.equal(r.monthAllowed(2028,11),true);
 assert.equal(r.monthAllowed(2028,12),false);
 assert.equal(r.monthAllowed(2028,-1),false);
 assert.equal(r.monthAllowed(2028.5,1),false);
});
test("collection respects only years already present in the source set",()=>{
 const r=datePickerRules({minYear:2020,maxYear:2027,allowedYears:[2020,2024,2027]});
 assert.equal(r.yearAllowed(2025),false);
 assert.equal(r.adjacentYear(2027,-1),2024);
 assert.equal(r.adjacentYear(2024,-1),2020);
 assert.equal(r.adjacentYear(2020,-1),null);
 assert.equal(r.adjacentYear(2024,1),2027);
 for(const year of [2020,2024,2027])assert.ok(year>=yearBlock(year)&&year<=yearBlock(year)+11);
});
