import {test} from "node:test";
import assert from "node:assert/strict";
import {calendarPeriod,validateGoal,flexibleResult,newRevision,monthPeriods,canEditFlexDay} from "../js/logic/flexibleGoals.js";
import {loadState,saveState,migrate} from "../js/state/storage.js";
import {getHabits,addHabit} from "../js/state/habits.js";
import {getAppStats} from "../js/state/derive.js";
import {addFlexHabit,getFlexHabit,getFlexEntries,setFlexEntry,updateFlexHabit,completeFlexHabit,resumeFlexHabit,deleteFlexHabit,restoreFlexHabit} from "../js/state/flexibleHabits.js";
const g={period:"week",kind:"count",target:3,unit:"раз"};
const habit={revisions:[{...g,effectiveOn:"2026-12-28"}],completionBreaks:[]};
test("Monday weeks overlap months and years; calendar months roll over",()=>{
 assert.deepEqual(calendarPeriod("2027-01-01","week"),{start:"2026-12-28",end:"2027-01-03"});
 assert.deepEqual(calendarPeriod("2027-01-01","month"),{start:"2027-01-01",end:"2027-01-31"});
 const r=flexibleResult(habit,{"2026-12-28":2,"2027-01-01":3},"2027-01-01","2027-01-01");
 assert.equal(r.actual,5);assert.equal(r.percent,100);assert.equal(r.reached,true);
 assert.equal(flexibleResult(habit,{},"2027-01-04","2027-01-04").actual,0);
 assert.equal(monthPeriods(habit,2026,11,{"2026-12-28":2,"2027-01-01":3},"2027-01-01").at(-1).actual,5);
});
test("both goal types and three periods validate; future revisions keep historical goals",()=>{
 for(const p of ["day","week","month"]){assert.ok(validateGoal({...g,period:p}));assert.ok(validateGoal({period:p,kind:"value",target:15.5,unit:"стр"}));}
 assert.equal(validateGoal({...g,target:2.5}),null);assert.equal(validateGoal({...g,target:0}),null);
 const revisions=newRevision(habit,{...g,period:"month",target:12},"2027-01-01");
 assert.equal(revisions[1].effectiveOn,"2027-01-04");assert.equal(revisions[0].target,3);
 assert.equal(flexibleResult({...habit,revisions},{"2026-12-29":2},"2026-12-29","2027-01-04").goal.target,3);
 assert.equal(flexibleResult({...habit,revisions},{},"2027-01-04","2027-01-04").start,"2027-01-04");
});
test("edit restrictions, pauses and completed habits",()=>{
 assert.equal(canEditFlexDay(habit,"2026-12-31",[],"2027-01-01"),false);
 assert.equal(canEditFlexDay(habit,"2027-01-02",[],"2027-01-01"),false);
 assert.equal(canEditFlexDay(habit,"2027-01-01",[{startedOn:"2026-12-31",resumedOn:null}],"2027-01-01"),false);
 assert.equal(canEditFlexDay(habit,"2027-01-01",[],"2027-01-01"),true);
 assert.equal(canEditFlexDay({...habit,completionBreaks:[{completedOn:"2026-12-31",resumedOn:null}]},"2027-01-01",[],"2027-01-01"),false);
});
test("flex ledger CRUD, immediate revision, migration, legacy data unchanged",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2026,11,26,12)});
 let serialized;
 globalThis.localStorage={getItem:()=>serialized,setItem:(_,v)=>{serialized=v}};
 saveState(migrate({schemaVersion:5,habits:[{id:"old",name:"Старая",type:"boolean",createdAt:"2026-12-01T12:00:00Z"}],entries:{old:{"2026-12-01":true}},meta:{firstAscentStart:"2026-12-01",onboardingCompleted:true,settings:{theme:"dark"}}}));
 const initial=getAppStats(),before=JSON.parse(serialized);
 let h=addFlexHabit({name:"Тренировки",...g});assert.ok(h);
 assert.equal(setFlexEntry(h.id,"2026-12-25",3),false);
 assert.equal(setFlexEntry(h.id,"2026-12-26",1.5),false);
 assert.equal(setFlexEntry(h.id,"2026-12-26",4),true);
 assert.equal(flexibleResult(h,getFlexEntries(h.id)).actual,4);
 assert.equal(setFlexEntry(h.id,"2026-12-26",2),true);
 assert.equal(updateFlexHabit(h.id,{name:"Тренировки",...g,target:5}),true);
 h=getFlexHabit(h.id);assert.equal(h.revisions[0].target,3);assert.deepEqual(h.targetChanges,[{date:"2026-12-26",from:3,to:5}]);assert.equal(flexibleResult(h,getFlexEntries(h.id)).goal.target,5);
 assert.equal(completeFlexHabit(h.id),true);assert.equal(setFlexEntry(h.id,"2026-12-26",5),false);
 assert.equal(resumeFlexHabit(h.id),true);
 assert.equal(setFlexEntry(h.id,"2026-12-26",null),true);assert.equal(setFlexEntry(h.id,"2026-12-26",3),true);
 assert.equal(deleteFlexHabit(h.id),true);assert.equal(restoreFlexHabit(h.id),true);
 const after=getAppStats();assert.deepEqual(after.stats.historyPerHabit,initial.stats.historyPerHabit);assert.ok(after.stats.currentMonthStats.flexible);assert.deepEqual(after.entriesByHabit,initial.entriesByHabit);
 const raw=JSON.parse(serialized);assert.deepEqual(raw.habits,before.habits);assert.deepEqual(raw.entries,before.entries);assert.deepEqual(raw.meta.settings,before.meta.settings);assert.deepEqual(raw.meta.summits,before.meta.summits);
 const migrated=migrate(raw);assert.deepEqual(migrated.flexHabits,raw.flexHabits);assert.deepEqual(migrated.flexEntries,raw.flexEntries);
 assert.equal(migrated.schemaVersion,7);
 assert.equal(getHabits().length,1);
});
import {convertGoal} from "../js/state/goalTransitions.js";
import {dailyGoalAt,dailyGoalRevision} from "../js/logic/flexibleGoals.js";
test("goal revisions preserve the old daily target and effective dates",()=>{
 const h={type:"numeric",target:10,unit:"стр",createdAt:"2026-12-01T12:00:00Z"};
 const goalHistory=dailyGoalRevision(h,{period:"day",kind:"value",target:15,unit:"стр"},"2026-12-26");
 assert.equal(dailyGoalAt({...h,goalHistory},"2026-12-26").target,10);
 assert.equal(dailyGoalAt({...h,goalHistory},"2026-12-27").target,15);
 assert.equal(h.target,10);
});
test("explicit cross-ledger conversion closes the predecessor, preserves raw history",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2026,11,26,12)});
 let raw;globalThis.localStorage={getItem:()=>raw,setItem:(_,v)=>raw=v};
 saveState(migrate({schemaVersion:5,habits:[{id:"old",name:"Чтение",type:"boolean",createdAt:"2026-12-01T12:00:00Z"}],entries:{old:{"2026-12-25":true}},meta:{firstAscentStart:"2026-12-01"}}));
 const h=convertGoal("old",{name:"Чтение",period:"week",kind:"value",target:120,unit:"мин"});
 assert.ok(h);assert.equal(loadState().habits.length,1);assert.equal(loadState().habits[0].completionBreaks[0].completedOn,"2026-12-26");assert.equal(loadState().entries.old["2026-12-25"],true);
 assert.equal(setFlexEntry(h.id,"2026-12-26",20),true);
 const newDaily=convertGoal(h.id,{name:"Чтение ежедневно",period:"day",kind:"value",target:10,unit:"мин"});
 assert.ok(newDaily);assert.equal(loadState().flexEntries[h.id]["2026-12-26"],20);assert.equal(loadState().flexHabits[0].completionBreaks[0].completedOn,"2026-12-26");
 assert.equal(loadState().habits.length,2);assert.equal(loadState().meta.firstAscentStart,"2026-12-01");
});
test("malformed new ledger cannot discard legacy habits",()=>{
 const old={id:"old",name:"A",type:"boolean",createdAt:"2026-12-01T12:00:00Z"};
 const s=migrate({habits:[old],entries:{old:{"2026-12-01":true}},meta:{firstAscentStart:"2026-12-01"},flexHabits:[{id:"flex_bad",name:"B",revisions:[null,{...g,effectiveOn:"2026-12-01"}],completionBreaks:{},deletedAt:17}]});
 assert.equal(s.habits[0].id,"old");assert.equal(s.entries.old["2026-12-01"],true);assert.equal(s.flexHabits.length,1);
});
import {setEntry} from "../js/state/entries.js";
import {computeIntelligence} from "../js/logic/intelligence.js";
test("new daily integer count retains original daily completion predicate and rejects fractional counts",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2026,11,26,12)});
 let raw;globalThis.localStorage={getItem:()=>raw,setItem:(_,v)=>raw=v};
 saveState(migrate({habits:[],entries:{},meta:{onboardingCompleted:true}}));
 const daily=addHabit({name:"Медитация",type:"numeric",target:3,unit:"раз",goalKind:"count"},{requirePersistence:true});
 assert.equal(setEntry(daily.id,"2026-12-26",1.5),false);
 assert.equal(setEntry(daily.id,"2026-12-26",2),true);
 const a=getAppStats();assert.equal(a.stats.currentMonthStats.days.find(d=>d.dateKey==="2026-12-26").completedCount,1);
 const analytics=computeIntelligence(a.stats.historyHabits,a.entriesByHabit,loadState().meta.globalPauses);
 const f=addFlexHabit({name:"Тренировка",...g});setFlexEntry(f.id,"2026-12-26",3);
 const b=getAppStats();assert.deepEqual(computeIntelligence(b.stats.historyHabits,b.entriesByHabit,loadState().meta.globalPauses),analytics);
});
