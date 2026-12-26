// Pure calendar/goal calculations. No dependency on daily mountain logic.
// Structural revisions start at a period boundary; numeric changes take
// effect immediately without rewriting closed periods.
import {addDaysToKey, dateKeyFromDate, daysInMonth, formatDateKey, todayKey, habitBreakFilter, completedOn, isGlobalPauseDay, isDateEditable} from "./dateUtils.js";
export const PERIODS={day:"день",week:"неделю",month:"месяц"};
export function validDate(key){
 if(typeof key!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(key))return false;
 return dateKeyFromDate(new Date(key+"T12:00:00"))===key;
}
export function validateGoal(input){
 if(!input||typeof input!=="object")return null;
 const {period,kind,target,unit}=input;
 const n=Number(target);
 if(!Object.hasOwn(PERIODS,period)||!["count","value"].includes(kind)||!Number.isFinite(n)||n<=0||n>1e9||kind==="count"&&!Number.isSafeInteger(n))return null;
 if(kind==="value"&&(!String(unit??"").trim()||String(unit).trim().length>30))return null;
 return {period,kind,target:n,unit:kind==="count"?"раз":String(unit).trim()};
}
export function calendarPeriod(day,period){
 if(!validDate(day))throw Error("Invalid local date");
 const [y,m]=day.split("-").map(Number);
 if(period==="week"){
  const dow=(new Date(day+"T12:00:00").getDay()+6)%7,start=addDaysToKey(day,-dow);
  return {start,end:addDaysToKey(start,6)};
 }
 if(period==="month")return {start:formatDateKey(y,m-1,1),end:formatDateKey(y,m-1,daysInMonth(y,m-1))};
 return {start:day,end:day};
}
export function revisionAt(habit,day){
 return habit.revisions?.filter(r=>r.effectiveOn<=day).at(-1)??null;
}
export function periodForDay(habit,day,asOf=todayKey()){
 const revision=revisionAt(habit,day);if(!revision)return null;
 const range=calendarPeriod(day,revision.period),next=habit.revisions.find(r=>r.effectiveOn>day);
 const start=range.start<revision.effectiveOn?revision.effectiveOn:range.start;
 const end=next&&next.effectiveOn<=range.end?addDaysToKey(next.effectiveOn,-1):range.end;
 const changes=(habit.targetChanges??[]).filter(c=>c.date>=revision.effectiveOn&&c.date<=end&&c.date<=asOf);
 const inherited=changes.filter(c=>c.date<start).at(-1)?.to??revision.target;
 const during=changes.filter(c=>c.date>=start);
 const target=during.at(-1)?.to??inherited;
 return {start,end,goal:{...revision,target},rewardTarget:Math.max(inherited,...during.map(c=>c.to))};
}
export function dayTotal(value){
 if(typeof value==="number"&&Number.isFinite(value)&&value>=0)return value;
 return 0;
}
export function flexibleResult(habit,entries,day=todayKey(),asOf=todayKey()){
 const period=periodForDay(habit,day,asOf);if(!period)return null;
 const settled=habit.settlements?.[period.start];
 if(settled)return {...period,goal:{...period.goal,target:settled.target},rewardTarget:settled.rewardTarget,
  actual:settled.actual,percent:settled.actual>=settled.target?100:Math.min(99,Math.round(settled.actual/settled.target*100)),
  reached:settled.actual>=settled.target,remaining:0,settled};
 let actual=0;
 for(const [key,value] of Object.entries(entries??{}))if(validDate(key)&&key>=period.start&&key<=period.end&&key<=asOf)actual+=dayTotal(value);
 // Avoid binary rounding in display/completion for decimal values.
 actual=Math.round(actual*1e9)/1e9;
 let remaining=0;for(let key=asOf>period.start?asOf:period.start;key<=period.end;key=addDaysToKey(key,1))remaining++;
 return {...period,actual,percent:actual>=period.goal.target?100:Math.min(99,Math.round(actual/period.goal.target*100)),reached:actual>=period.goal.target,remaining};
}
export function canEditFlexDay(habit,day,pauses=[],asOf=todayKey()){
 if(!validDate(day)||day>asOf||day.slice(0,7)!==asOf.slice(0,7)||!revisionAt(habit,day)||periodForDay(habit,day,asOf)?.end<asOf||habit.settlements?.[periodForDay(habit,day,asOf)?.start]||habit.archived||habit.deletedAt||completedOn(habit)||habitBreakFilter(habit)(day)||isGlobalPauseDay(pauses,day,asOf))return false;
 if((habit.deletionGaps??[]).some(g=>g.after<day&&day<g.before))return false;
 return true;
}
export function newRevision(habit,input,asOf=todayKey()){
 const goal=validateGoal(input),current=periodForDay(habit,asOf);if(!goal||!current)return null;
 if(goal.period===current.goal.period&&goal.kind===current.goal.kind&&goal.target===current.goal.target&&goal.unit===current.goal.unit)
  return habit.revisions.filter(r=>r.effectiveOn<=asOf);
 const effectiveOn=addDaysToKey(current.end,1);
 return [...habit.revisions.filter(r=>r.effectiveOn<=asOf),{...goal,effectiveOn}];
}
export function monthPeriods(habit,year,month,entries,asOf=todayKey()){
 const start=formatDateKey(year,month,1),end=formatDateKey(year,month,daysInMonth(year,month));
 const periods=new Map();
 for(let day=start;day<=end&&day<=asOf;day=addDaysToKey(day,1)){
  if(habitBreakFilter(habit)(day)||(habit.deletionGaps??[]).some(g=>g.after<day&&day<g.before)||(habit.deletedAt&&day>dateKeyFromDate(new Date(habit.deletedAt))))continue;
  const result=flexibleResult(habit,entries,day,asOf);
  if(result)periods.set(result.start,result);
 }
 return [...periods.values()];
}

// Daily goal history is a presentation layer on top of the legacy marks.
// The global daily interpretation (boolean / positive numeric) is unchanged.
export function dailyGoalAt(habit,day=todayKey()){
 if(Array.isArray(habit.goalHistory)){
  const revision=habit.goalHistory.filter(r=>r.effectiveOn<=day).at(-1);if(revision)return revision;
 }
 return {period:"day",kind:habit.goalKind??(habit.type==="boolean"?"count":"value"),target:habit.type==="boolean"?1:habit.target??null,unit:habit.unit||"раз"};
}
export function dailyGoalRevision(habit,input,day=todayKey()){
 const goal=validateGoal(input);if(!goal)return null;
 const current=dailyGoalAt(habit,day);
 const history=habit.goalHistory?.filter(r=>r.effectiveOn<=day)??[{...current,effectiveOn:dateKeyFromDate(new Date(habit.createdAt))}];
 if(current.kind===goal.kind&&current.target===goal.target&&current.unit===goal.unit)return history;
 // Existing daily entries keep their original goal. A revised target
 // becomes effective tomorrow; the legacy analytics target is not rewritten.
 return [...history,{...goal,effectiveOn:addDaysToKey(day,1)}];
}
