import {test} from "node:test";
import assert from "node:assert/strict";
import {computeIntelligence,goalReached} from "../js/logic/intelligence.js";
const a={id:"a",name:"Чтение",type:"numeric",target:10,createdAt:"2026-12-01T12:00:00Z"};
const b={id:"b",name:"Вода",type:"boolean",createdAt:"2026-12-21T12:00:00Z"};
test("numeric analytics counts target but preserves legacy marks",()=>{
 assert.equal(goalReached(a,[3,7]),true);assert.equal(goalReached(a,9),false);assert.equal(goalReached({...a,target:null},1),true);
});
test("same weekdays, no future plans, pause and creation boundaries",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2026,11,23,12)});
 const entries={a:{"2026-12-14":10,"2026-12-15":5,"2026-12-16":10,"2026-12-21":10,"2026-12-22":12,"2026-12-23":9},b:{"2026-12-21":true,"2026-12-22":true}};
 const x=computeIntelligence([a,b],entries,[{startedOn:"2026-12-21",resumedOn:"2026-12-23"}]);
 assert.equal(x.week.planned,4);assert.equal(x.week.completed,2);assert.equal(x.week.percent,50);assert.equal(x.previousWeek.planned,3);assert.equal(x.previousWeek.percent,67);assert.equal(x.delta,-17);
 assert.equal(x.weekDays[1].paused,true);assert.equal(x.weekDays[3].future,true);
 assert.equal(x.perHabit.find(p=>p.id==="b").planned,2);
});
test("insufficient evidence, individual breaks and year boundary",t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date(2027,0,2,12)});
 const habit={...a,createdAt:"2026-12-31T12:00:00Z",completionBreaks:[{completedOn:"2026-12-31",resumedOn:"2027-01-02"}]};
 const x=computeIntelligence([habit],{a:{"2026-12-31":10,"2027-01-02":10}},[]);
 assert.equal(x.week.planned,2);assert.equal(x.month.planned,1);assert.equal(x.delta,null);assert.equal(x.stable,null);assert.equal(x.perHabit[0].current,1);
 assert.match(x.insights[0],/недостаточно данных/);
});
