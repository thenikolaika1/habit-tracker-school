// A summit record is a snapshot, not a second points ledger. We only grant
// it using the existing rewardProgress gate, never rounded display progress.
import { computeMonthStats } from "./progress.js";
import { monthKey, todayKey, dateKeyFromDate } from "./dateUtils.js";
import { POINTS_PER_DAY } from "./points.js";
export function summitResult(year, month, habits, entries, firstAscentStart, pauses, asOf = todayKey(),ctx=null) {
  const key=monthKey(year,month);
  if(key>asOf.slice(0,7))return null;
  const stats=computeMonthStats(year,month,habits,entries,firstAscentStart,pauses,ctx);
  if(stats.rewardProgress<1 || (!stats.countedDays && !stats.flexible) || stats.days.some(d=>d.completedCount>0 && d.dateKey>asOf))return null;
  const days=stats.days.filter(d=>d.dateKey<=asOf);
  const dailyMarks=days.reduce((n,d)=>n+d.completedCount-(d.deadlines?.filter(r=>r.reached).length??0),0);
  return {month:key, conqueredOn:stats.flexible?days.at(-1).dateKey:days.filter(d=>d.counted).at(-1).dateKey, percent:100,
    ...(stats.flexible?{flexible:true,dailyMarks,flexPoints:stats.flexPoints}:{}),
    marks:stats.totalMarks, perfect:days.filter(d=>d.perfect).length, points:dailyMarks*POINTS_PER_DAY+(stats.flexPoints??0),
    bestCounted:stats.bestCountedStreak,bestAny:stats.bestAnyStreak};
}
export function migrateSummits(value) {
  const result={};
  if(!value || typeof value!=="object" || Array.isArray(value))return result;
  for(const [key,r] of Object.entries(value)){
    if(!/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(key)||!r||r.month!==key||r.percent!==100||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.conqueredOn)||r.conqueredOn.slice(0,7)!==key||
      dateKeyFromDate(new Date(r.conqueredOn+"T12:00:00"))!==r.conqueredOn||
      !["marks","perfect","points","bestCounted","bestAny"].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)||
      r.perfect>31||r.bestCounted>31||r.bestAny>31||
      (r.flexible===true?(!Number.isSafeInteger(r.dailyMarks)||r.dailyMarks<0||r.dailyMarks>r.marks||!Number.isSafeInteger(r.flexPoints)||r.flexPoints<0||r.points!==r.dailyMarks*POINTS_PER_DAY+r.flexPoints):(r.marks===0||r.bestCounted<1||r.points!==r.marks*POINTS_PER_DAY)))continue;
    const {month,conqueredOn,percent,marks,perfect,points,bestCounted,bestAny}=r;
    result[key]={month,conqueredOn,percent,marks,perfect,points,bestCounted,bestAny,...(r.flexible===true?{flexible:true,dailyMarks:r.dailyMarks,flexPoints:r.flexPoints}:{})};
  }
  return result;
}

// Historical awards are reconstructed only from months containing actual
// recorded marks and satisfying the unrounded full-month reward rule.
// An existing snapshot is never overwritten by later edits or migration.
export function recoverPastSummits(records,habits,entries,firstAscentStart,pauses,asOf=todayKey(),ctx=null){
 const current=asOf.slice(0,7),months=new Set();
 const ids=new Set(habits.filter(h=>!h.archived).map(h=>h.id));
 for(const [id,days] of Object.entries(entries))if(ids.has(id))for(const [key,value] of Object.entries(days??{})){
  if(value!==null&&value!==false&&/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(key)&&key.slice(0,7)<current)months.add(key.slice(0,7));
 }
 if(ctx)for(const h of ctx.habits){
  const start=h.revisions[0]?.effectiveOn;if(!start)continue;
  for(let d=start.slice(0,7)+"-01";d.slice(0,7)<current;){
   months.add(d.slice(0,7));const [y,m]=d.split("-").map(Number);
   d=monthKey(y,m)+"-01";if(m===12)d=monthKey(y+1,0)+"-01";
  }
 }
 const next={...records};
 for(const key of months){
  if(next[key])continue;
  const [year,month]=key.split("-").map(Number);
  const record=summitResult(year,month-1,habits,entries,firstAscentStart,pauses,asOf,ctx);
  if(record)next[key]=record;
 }
 return next;
}
export function yearCollection(year,records,habits,entries,firstAscentStart,pauses,asOf=todayKey(),ctx=null){
 let earned=0,planned=0,best=null,mixedYear=false;
 const actualEntries=Object.fromEntries(Object.entries(entries).map(([id,days])=>[id,Object.fromEntries(Object.entries(days??{}).filter(([key])=>key<=asOf))]));
 const months=Array.from({length:12},(_,month)=>{
  const key=monthKey(year,month),record=records[key]??null,future=key>asOf.slice(0,7);
  let progress=null;
  if(!future){
   const stats=computeMonthStats(year,month,habits,actualEntries,firstAscentStart,pauses,ctx);
   if(stats.flexible||stats.days.some(d=>d.dateKey<=asOf&&d.habitsCount>0)&&stats.ascentDaysCount){
    if(stats.flexible)mixedYear=true;
    const plan=stats.flexible?stats.annualPlanDays:stats.ascentDaysCount;
   const actual=stats.flexible?stats.progress*plan:Math.round(stats.progress*plan);
    // Preserve the mountain's own denominator, including today's month
    // plan. Keep snapshot awards distinct from editable live progress.
    earned+=Math.min(plan,actual);planned+=plan;
    progress=stats.progress===1?100:Math.min(99,Math.round(stats.progress*100));
   }
  }
  if(record||progress!==null){
   const score=record?100:progress;
   if(!best||score>best.percent)best={month:key,percent:score};
  }
  return {key,record,progress,future};
 });
 return {months,earned,planned,percent:planned?(mixedYear&&earned<planned?Math.min(99,Math.round(100*earned/planned)):Math.round(100*earned/planned)):null,best,count:months.filter(m=>m.record).length};
}
