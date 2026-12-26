// One period ledger, one result per habit and period. No incremental awards.
// A started obligation remains planned through its deadline even if the user
// pauses/completes/deletes it; dates before first activation never weigh in.
import {addDaysToKey, dateKeyFromDate, daysInMonth, formatDateKey, habitBreakFilter, isGlobalPauseDay, todayKey} from "./dateUtils.js";
import {flexibleResult,validDate,periodForDay} from "./flexibleGoals.js";

export function flexContext(state,asOf=todayKey()){
 return {habits:state.flexHabits??[],entries:state.flexEntries??{},pauses:state.meta.globalPauses??[],asOf};
}
function accepts(h,day,ctx){
 const last=h.deletedAt?dateKeyFromDate(new Date(h.deletedAt)):null;
 return (!h.archived||h.archivedOn&&day<=h.archivedOn)&&(!last||day<=last)&&
  !habitBreakFilter(h)(day)&&!(h.deletionGaps??[]).some(g=>g.after<day&&day<g.before)&&
  !isGlobalPauseDay(ctx.pauses,day,ctx.asOf);
}
export function flexPeriod(h,day,ctx){
 const asOf=ctx.asOf??todayKey(),r=flexibleResult(h,ctx.entries[h.id]??{},day,asOf);
 if(!r)return null;
 let first=r.settled?.first??null;
 for(let d=r.start;!first&&d<=r.end;d=addDaysToKey(d,1)){
  if(accepts(h,d,ctx)){first=d;break;}
 }
 if(!first)return null;
 const ratio=t=>r.actual>=t?1:Math.min(1-Number.EPSILON,r.actual/t);
 const q=ratio(r.goal.target),rewardQ=ratio(r.rewardTarget);
 const closed=Boolean(r.settled)||r.end<asOf;
 // Counts earn ten per genuine completion. Value goals earn up to ten
 // proportional points per period, never per entry. Bonuses only after
 // midnight following the deadline; reduction alone cannot earn a bonus.
 const base=r.goal.kind==="count"?10*Math.min(r.actual,r.goal.target):Math.floor(10*q);
 const bonus=closed&&rewardQ===1?(r.goal.period==="week"?30:100):0;
 return {...r,habit:h,first,q,rewardQ,closed,base,bonus,points:base+bonus};
}
export function flexPeriodsInRange(start,end,ctx){
 const periods=[];
 for(const h of ctx.habits){
  let day=start;
  while(day<=end){
   const r=flexPeriod(h,day,ctx);
   if(r){if(r.first<=end)periods.push(r);day=addDaysToKey(r.end,1);}
   else {const range=periodForDay(h,day,ctx.asOf);day=addDaysToKey(range?.end??day,1);}
  }
 }
 return periods;
}
export function flexMonth(year,month,ctx,firstAscentStart){
 const start=formatDateKey(year,month,1),end=formatDateKey(year,month,daysInMonth(year,month));
 const from=start; // flex exposure begins on its own activation date, not the first daily habit
 const periods=flexPeriodsInRange(from,end,ctx),deadlines=new Map(),planDays=new Set();
 let weight=0,earned=0,rewardEarned=0,monthPoints=0,unsettled=false,reducedPlan=0;
 for(const r of periods){
  let w=0,l=0;
  for(let d=r.first;d<=r.end;d=addDaysToKey(d,1)){
   if(d<from||d>end)continue;
   w++;planDays.add(d);if(d<=ctx.asOf)l++;
  }
  if(!w)continue;
  weight+=w;earned+=l*r.q;rewardEarned+=l*r.rewardQ;
  if(!r.closed)unsettled=true;
  if(r.end>=from&&r.end<=end){
   if(!deadlines.has(r.end))deadlines.set(r.end,[]);
   deadlines.get(r.end).push(r);
   if(r.end<=ctx.asOf)monthPoints+=r.points;
  }
 }
 // In-progress base points belong to the month of the deadline, once,
 // including a cross-month week. No bonus is booked before closure.
 for(const r of periods)if(r.end>ctx.asOf&&r.end<=end&&r.end>=from)monthPoints+=r.base;
 for(const h of ctx.habits){
  const active=periods.some(r=>r.habit.id===h.id&&r.first<=ctx.asOf);
  if(!active)continue;
  const stopDates=[...(h.completionBreaks??[]).map(b=>b.completedOn),...(h.deletionGaps??[]).map(g=>g.after),h.deletedAt?dateKeyFromDate(new Date(h.deletedAt)):null,h.archivedOn].filter(d=>d&&d>=from&&d<=end&&d<=ctx.asOf);
  if(!stopDates.length)continue;
  // The reward denominator retains dates of removed future obligations
  // in the month of voluntary cessation, but the visual plan reflects
  // actual active duration. A resumed obligation can restore those dates.
  for(let d=addDaysToKey(stopDates.sort()[0],1);d<=end;d=addDaysToKey(d,1)){
   if(!periods.some(r=>r.habit.id===h.id&&r.first<=d&&r.end>=d))reducedPlan++;
  }
 }
 return {weight,earned,rewardEarned,monthPoints,unsettled,deadlines,periods,reducedPlan,planDays};
}
export function flexLifetime(ctx){
 let points=0,marks=0;const streaks={};
 for(const h of ctx.habits){
  const start=h.revisions[0]?.effectiveOn;if(!validDate(start)||start>ctx.asOf)continue;
  const ps=flexPeriodsInRange(start,ctx.asOf,{...ctx,habits:[h]});
  let series=0,best=0,last=null;
  for(const r of ps){
   if(r.first>ctx.asOf)continue;
   points+=r.points;
   if(r.closed){
    if(last){
     let realGap=false;
     for(let d=addDaysToKey(last.end,1);d<r.start;d=addDaysToKey(d,1))if(!isGlobalPauseDay(ctx.pauses,d,ctx.asOf)){realGap=true;break;}
     const resumed=(h.completionBreaks??[]).some(b=>b.resumedOn&&b.resumedOn>last.end&&b.resumedOn<=r.end);
     if(last.goal.period!==r.goal.period||realGap||resumed)series=0;
    }
    series=r.reached?series+1:0;best=Math.max(best,series);
    if(r.rewardQ===1)marks++;
    last=r;
   }
  }
  streaks[h.id]={series,best};
 }
 return {points,marks,streaks};
}

// Persist closed period results once. A deterministic key, not a balance
// increment, means repeated loads, saves, and identical imports cannot
// pay the same bonus twice.
export function settleFlexState(state,asOf=todayKey()){
 if(!state.flexHabits?.length)return state;
 const ctx=flexContext(state,asOf);
 let changed=false;
 const flexHabits=state.flexHabits.map(h=>{
  const start=h.revisions[0]?.effectiveOn;
  if(!validDate(start)||start>=asOf)return h;
  const settlements={...h.settlements};
  let edited=false;
  for(const r of flexPeriodsInRange(start,addDaysToKey(asOf,-1),{...ctx,habits:[h]})){
   if(!r.closed||settlements[r.start])continue;
   settlements[r.start]={end:r.end,first:r.first,target:r.goal.target,rewardTarget:r.rewardTarget,actual:r.actual};
   edited=true;
  }
  if(!edited)return h;
  changed=true;return {...h,settlements};
 });
 return changed?{...state,flexHabits}:state;
}
