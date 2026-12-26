import {test} from "node:test";
import assert from "node:assert/strict";
import {computeMonthStats,computeAppStats,combinedStreak} from "../js/logic/progress.js";
import {flexMonth,flexPeriod,flexLifetime,flexContext,settleFlexState} from "../js/logic/flexibleAscent.js";
import {flexibleResult,canEditFlexDay} from "../js/logic/flexibleGoals.js";
import {summitResult,recoverPastSummits,migrateSummits} from "../js/logic/summits.js";
import {migrate,saveState,loadState} from "../js/state/storage.js";
import {addFlexHabit,updateFlexHabit,setFlexEntry,getFlexHabit,getFlexEntries} from "../js/state/flexibleHabits.js";

const week=(start="2027-02-01",target=3)=>({id:"flex_week",name:"Тренировки",createdAt:start+"T12:00:00",revisions:[{effectiveOn:start,period:"week",kind:"count",unit:"раз",target}],completionBreaks:[],deletionGaps:[]});
const month=(start="2027-02-01",target=300)=>({id:"flex_month",name:"Страницы",createdAt:start+"T12:00:00",revisions:[{effectiveOn:start,period:"month",kind:"value",unit:"стр",target}],completionBreaks:[],deletionGaps:[]});
const days=(n,start="2027-02-01")=>Array.from({length:n},(_,i)=>({id:"d"+i,name:"D"+i,createdAt:start+"T12:00:00",type:"boolean"}));
const ctx=(asOf,habits,entries={},pauses=[])=>({asOf,habits,entries,pauses});
const stat=(c,habits=[],entries={},y=2027,m=1)=>computeMonthStats(y,m,habits,entries,null,c.pauses,c);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} !== ${b}`);
test("legacy daily-only majority, points, and series are identical with empty context",()=>{
 const h=days(5),entries=Object.fromEntries(h.map((v,i)=>[v.id,i<3?{"2027-02-01":true}:{}]));
 assert.deepEqual(computeMonthStats(2027,1,h,entries,null),stat(ctx("2027-02-01",[]),h,entries));
 assert.deepEqual(computeAppStats(h,entries,null),computeAppStats(h,entries,null,ctx("2027-02-01",[])));
});
test("five daily habits: Monday perfect, Sunday 5/6 counted not perfect, then 6/6 perfect",()=>{
 const h=days(5),daily=Object.fromEntries(h.map(v=>[v.id,{"2027-02-01":true,"2027-02-07":true}]));
 const w=week();
 let c=ctx("2027-02-07",[w],{[w.id]:{"2027-02-01":2}});
 let s=stat(c,h,daily);
 assert.deepEqual([s.days[0].completedCount,s.days[0].habitsCount,s.days[0].perfect],[5,5,true]);
 assert.deepEqual([s.days[6].completedCount,s.days[6].habitsCount,s.days[6].counted,s.days[6].perfect],[5,6,true,false]);
 c.entries[w.id]["2027-02-07"]=1;s=stat(c,h,daily);
 assert.deepEqual([s.days[6].completedCount,s.days[6].habitsCount,s.days[6].counted,s.days[6].perfect],[6,6,true,true]);
 assert.equal(s.days[6].rewardPerfect,false); // closes tomorrow
});
test("strict majority includes Sunday and the simultaneous monthly deadline",()=>{
 const h=days(2),w=week(),m=month(),e={d0:{"2027-02-28":true},d1:{"2027-02-28":true}};
 let c=ctx("2027-02-28",[w,m],{[w.id]:{},[m.id]:{}});
 let d=stat(c,h,e).days.at(-1);
 assert.deepEqual([d.completedCount,d.habitsCount,d.counted,d.perfect],[2,4,false,false]);
 c.entries[w.id]["2027-02-28"]=3;d=stat(c,h,e).days.at(-1);assert.deepEqual([d.completedCount,d.habitsCount,d.counted,d.perfect],[3,4,true,false]);
 c.entries[m.id]["2027-02-28"]=300;d=stat(c,h,e).days.at(-1);assert.equal(d.perfect,true);
});
test("partial contribution, full month planned exposure, future dates never credited",()=>{
 const w=week(),m=month(),h=days(2),e={d0:{},d1:{}};
 for(let d=1;d<=20;d++){const key="2027-02-"+String(d).padStart(2,"0");e.d0[key]=true;e.d1[key]=true;}
 for(let d=21;d<=24;d++)e.d0["2027-02-"+String(d).padStart(2,"0")]=true;
 const c=ctx("2027-03-01",[w,m],{[w.id]:{"2027-02-01":3,"2027-02-08":2,"2027-02-15":4,"2027-02-22":3},[m.id]:{"2027-02-01":180}});
 const s=stat(c,h,e);
 // Sundays Feb 7,14,21,28 -> counted 7,14,21; 28 fails.
 assert.equal(s.countedDays,21);assert.equal(s.dailyWeight,56);assert.equal(s.flexWeight,56);
 near(s.progress,(56*(21/28)+7*(1+2/3+1+1)+28*.6)/112);
 const f=ctx("2027-02-01",[w],{[w.id]:{"2027-02-01":100,"2027-02-07":100}});
 near(stat(f).progress,1/28);assert.equal(stat(f).days[6].completedCount,0);
 assert.equal(flexPeriod(w,"2027-02-01",f).actual,100);
});
test("week on December/January boundary carries total, distributes 4+3 exposure, settles once",()=>{
 const h=week("2026-12-28"),entries={[h.id]:{"2026-12-28":2,"2027-01-02":1}};
 const c=ctx("2027-01-01",[h],entries);
 const dec=flexMonth(2026,11,c);assert.equal(dec.weight,4);near(dec.earned,4*2/3);assert.equal(dec.unsettled,true);
 c.asOf="2027-01-04";const d=flexMonth(2026,11,c),jan=flexMonth(2027,0,c);
 assert.equal(d.weight,4);assert.equal(d.earned,4);assert.equal(d.unsettled,false);
 assert.equal(jan.periods[0].first,"2026-12-28");assert.equal(jan.periods[0].actual,3);
 assert.equal(jan.earned,3);assert.equal(jan.monthPoints,60);
 const record=summitResult(2026,11,[],{},null,[],c.asOf,c);
 assert.equal(record.percent,100);assert.equal(record.conqueredOn,"2026-12-31");
 assert.deepEqual(migrateSummits({"2026-12":record}),{"2026-12":record});
});
test("mid-period goals keep full target, only activation days contribute",()=>{
 const w=week("2027-02-05"),m=month("2027-02-20");
 const c=ctx("2027-02-20",[w,m],{[w.id]:{"2027-02-05":2},[m.id]:{"2027-02-20":100}});
 const p=flexPeriod(w,"2027-02-05",c);assert.equal(p.first,"2027-02-05");assert.equal(p.goal.target,3);near(p.q,2/3);
 assert.equal(flexMonth(2027,1,{...c,habits:[m]}).weight,9);
 near(flexMonth(2027,1,{...c,habits:[m]}).earned,1/3);
});
test("numeric target changes apply now, backwards history unchanged, bonus conservative",()=>{
 const h=week("2027-02-01"),entries={[h.id]:{"2027-02-01":3}};
 h.targetChanges=[{date:"2027-02-03",from:3,to:5},{date:"2027-02-05",from:5,to:2}];
 let c=ctx("2027-02-04",[h],entries);
 let r=flexPeriod(h,"2027-02-04",c);assert.equal(r.goal.target,5);assert.equal(r.actual,3);assert.equal(r.reached,false);near(r.q,.6);
 c.asOf="2027-02-08";r=flexPeriod(h,"2027-02-06",c);
 assert.equal(r.goal.target,2);assert.equal(r.reached,true);assert.equal(r.rewardTarget,5);assert.equal(r.bonus,0);assert.equal(r.base,20);
 assert.equal(flexibleResult(h,entries[h.id],"2027-02-08",c.asOf).goal.target,2);
 entries[h.id]["2027-02-06"]=2;r=flexPeriod(h,"2027-02-07",c);assert.equal(r.points,50);
 assert.equal(flexLifetime(c).points,50);assert.equal(flexLifetime(c).points,50);
});
test("accumulation points independent of number of records, bounded, bonus after deadline",()=>{
 const h=month(),one=ctx("2027-02-28",[h],{[h.id]:{"2027-02-01":600}}),
 split=ctx("2027-02-28",[h],{[h.id]:{"2027-02-01":100,"2027-02-02":200,"2027-02-03":300}});
 assert.equal(flexLifetime(one).points,10);assert.equal(flexLifetime(split).points,10);
 one.asOf=split.asOf="2027-03-01";assert.equal(flexLifetime(one).points,110);assert.equal(flexLifetime(split).points,110);
 assert.equal(flexLifetime(one).streaks[h.id].series,1);
});
test("separate weekly streaks break on missed goal, full pause is neutral",()=>{
 const h=week(),entries={[h.id]:{"2027-02-01":3,"2027-02-15":3}};
 let c=ctx("2027-02-22",[h],entries);
 assert.equal(flexLifetime(c).streaks[h.id].series,1);
 c.pauses=[{startedOn:"2027-02-07",resumedOn:"2027-02-15"}];
 assert.equal(flexLifetime(c).streaks[h.id].series,2);
});
test("pausing or completing cannot cancel a started obligation or produce a summit",()=>{
 const h=week("2027-02-01"),entries={[h.id]:{"2027-02-01":3}};
 const c=ctx("2027-03-01",[h],entries);
 h.completionBreaks=[{completedOn:"2027-02-02",resumedOn:null}];
 let s=stat(c);assert.equal(s.flexWeight,7);assert.equal(s.progress,1);assert.ok(s.rewardProgress<1);
 assert.equal(summitResult(2027,1,[],{},null,[],c.asOf,c),null);
 c.pauses=[{startedOn:"2027-02-02",resumedOn:"2027-02-08"}];
 assert.equal(stat(c).flexWeight,7);
});
test("settlement locks period history and survives import idempotently",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2027,1,8,12)});
 let raw;globalThis.localStorage={getItem:()=>raw,setItem:(_,v)=>raw=v};
 const h=week(),original=migrate({flexHabits:[h],flexEntries:{[h.id]:{"2027-02-02":3}},meta:{onboardingCompleted:true}});
 saveState(original);const saved=loadState(),settled=saved.flexHabits[0].settlements["2027-02-01"];
 assert.deepEqual(settled,{first:"2027-02-01",end:"2027-02-07",target:3,rewardTarget:3,actual:3});
 assert.equal(canEditFlexDay(saved.flexHabits[0],"2027-02-02",[],"2027-02-08"),false);
 assert.equal(setFlexEntry(h.id,"2027-02-02",1),false);
 const a=flexLifetime(flexContext(saved));assert.equal(a.points,60);
 saveState(migrate(JSON.parse(raw)));saveState(migrate(JSON.parse(raw)));
 assert.deepEqual(flexLifetime(flexContext(loadState())),a);
 assert.deepEqual(loadState().flexHabits[0].settlements["2027-02-01"],settled);
 assert.equal(updateFlexHabit(h.id,{name:h.name,period:"week",kind:"count",target:5,unit:"раз"}),true);
 assert.equal(setFlexEntry(h.id,"2027-02-08",2),true);
 assert.equal(flexibleResult(getFlexHabit(h.id),getFlexEntries(h.id)).actual,2);
 assert.equal(flexibleResult(getFlexHabit(h.id),getFlexEntries(h.id),"2027-02-02").goal.target,3);
 assert.equal(flexLifetime(flexContext(loadState())).points,80);
});
test("perfect full flex month awards only after closure; historical medal immutable",()=>{
 const h=month(),c=ctx("2027-02-28",[h],{[h.id]:{"2027-02-01":300}});
 assert.equal(stat(c).progress,1);assert.ok(stat(c).rewardProgress<1);
 assert.equal(summitResult(2027,1,[],{},null,[],c.asOf,c),null);
 c.asOf="2027-03-01";const records=recoverPastSummits({},[],{},null,[],c.asOf,c);
 assert.equal(records["2027-02"].percent,100);assert.equal(records["2027-02"].points,110);
 c.entries[h.id]["2027-02-01"]=1;
 assert.deepEqual(recoverPastSummits(records,[],{},null,[],c.asOf,c),records);
});
test("daily majority streak in mixed plan skips free days, does not ignore a failed Sunday",()=>{
 const h=days(3),w=week(),entries={d0:{},d1:{},d2:{}};
 for(let i=1;i<=7;i++){const d="2027-02-0"+i;entries.d0[d]=true;entries.d1[d]=true;}
 const c=ctx("2027-02-08",[w],{[w.id]:{}});
 assert.equal(stat(c,h,entries).days[6].counted,false);
 assert.equal(combinedStreak(h,entries,null,c,"2027-02-08"),0);
 c.entries[w.id]["2027-02-07"]=3;
 assert.equal(combinedStreak(h,entries,null,c,"2027-02-08"),7);
});

test("near-100 never rounds into a medal; goal reduction cannot grant bonus or summit",()=>{
 const h=month("2027-02-01",1000000),c=ctx("2027-03-01",[h],{[h.id]:{"2027-02-01":999999.999999}});
 assert.ok(stat(c).progress<1);assert.ok(stat(c).rewardProgress<1);
 assert.equal(summitResult(2027,1,[],{},null,[],c.asOf,c),null);
 h.targetChanges=[{date:"2027-02-20",from:1000000,to:999999}];
 assert.equal(stat(c).progress,1);assert.ok(stat(c).rewardProgress<1);
 assert.equal(flexLifetime(c).points,10);
 assert.equal(summitResult(2027,1,[],{},null,[],c.asOf,c),null);
});
test("weekly goal edit on January side adjusts unfinished December share and leaves settled history intact",()=>{
 const h=week("2026-12-28"),c=ctx("2027-01-02",[h],{[h.id]:{"2026-12-28":2}});
 near(flexMonth(2026,11,c).earned,4*2/3);
 h.targetChanges=[{date:"2027-01-02",from:3,to:5}];
 near(flexMonth(2026,11,c).earned,4*2/5);
 const s=settleFlexState({flexHabits:[h],flexEntries:c.entries,meta:{globalPauses:[]}},"2027-01-04");
 const after=flexMonth(2026,11,flexContext(s,"2027-01-05"));
 near(after.earned,4*2/5);assert.equal(after.unsettled,false);
 assert.equal(s.flexHabits[0].settlements["2026-12-28"].target,5);
});
