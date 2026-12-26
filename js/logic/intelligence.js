// Analytics is deliberately separate from mountain/points/award formulas.
// Daily plan follows the existing habit lifecycle and neutral pause days;
// for numeric habits with an explicit positive target, analytics counts
// reaching that target, while legacy habits without a target count >0.
import { addDaysToKey, earliestRelevantDateKey, habitDayFilter, isGlobalPauseDay, todayKey, completionBreaks } from "./dateUtils.js";
import { isDayComplete, getNumericTotal } from "./completion.js";
const pct=(done,planned)=>planned?Math.round(done/planned*100):null;
const weekday=key=>(new Date(key+"T12:00:00").getDay()+6)%7;
const names=["Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"];
export function goalReached(habit,value) {
 return habit.type==="numeric" && Number(habit.target)>0 ? getNumericTotal(value)>=Number(habit.target) : isDayComplete(habit,value);
}
export function computeIntelligence(habits,entries,pauses=[],asOf=todayKey()) {
 const plan=habits.filter(h=>!h.archived).map(habit=>{
  const data=entries[habit.id]??{};
  return {habit,data,first:earliestRelevantDateKey(habit,data),eligible:habitDayFilter({...habit,globalPauses:pauses},data),
   resumed:new Set(completionBreaks(habit).map(b=>b.resumedOn).filter(Boolean))};
 });
 const activeDay=key=>!isGlobalPauseDay(pauses,key,asOf);
 const report=key=>{
  const eligible=key>asOf||!activeDay(key)?[]:plan.filter(p=>p.eligible(key));
  const completed=eligible.filter(p=>goalReached(p.habit,p.data[key])).length;
  return {key,planned:eligible.length,completed,percent:pct(completed,eligible.length),future:key>asOf,paused:!activeDay(key)};
 };
 const range=(start,count)=>Array.from({length:count},(_,i)=>report(addDaysToKey(start,i)));
 const aggregate=days=>{
  const planned=days.reduce((n,d)=>n+d.planned,0),completed=days.reduce((n,d)=>n+d.completed,0);
  return {planned,completed,percent:pct(completed,planned),days:days.filter(d=>d.planned>0).length,perfect:days.filter(d=>d.planned>0&&d.planned===d.completed).length};
 };
 const monday=addDaysToKey(asOf,-weekday(asOf)), elapsed=weekday(asOf)+1;
 const weekDays=range(monday,7),priorDays=range(addDaysToKey(monday,-7),elapsed);
 const week=aggregate(weekDays),previousWeek=aggregate(priorDays);
 const monthStart=asOf.slice(0,7)+"-01",monthDays=range(monthStart,Number(asOf.slice(-2)));
 const previousEnd=addDaysToKey(monthStart,-1),previousMonthDays=range(previousEnd.slice(0,7)+"-01",Math.min(Number(asOf.slice(-2)),Number(previousEnd.slice(-2))));
 const month=aggregate(monthDays),previousMonth=aggregate(previousMonthDays);
 const recent=range(addDaysToKey(asOf,-27),28);
 const weekdayStats=names.map((name,i)=>({name,...aggregate(recent.filter(d=>weekday(d.key)===i))})).filter(d=>d.days>=2);
 const bestDay=weekdayStats.sort((a,b)=>b.percent-a.percent||b.planned-a.planned)[0]??null;
 const perHabit=plan.map(p=>{
  let planned=0,completed=0,run=0,best=0,current=0;
  // The same 20,000-day safety horizon as legacy streaks.
  const minimum=addDaysToKey(asOf,-19999),start=p.first>minimum?p.first:minimum;
  for(let day=start;day<=asOf;day=addDaysToKey(day,1)){
   if(p.resumed.has(day))run=0;
   if(!activeDay(day))continue;
   if(!p.eligible(day)){run=0;continue;}
   const done=goalReached(p.habit,p.data[day]);
   if(day>=recent[0].key){planned++;if(done)completed++;}
   // Today's unmarked goal has not expired. Preserve yesterday's streak
   // in the current metric while retaining the real completion percentage.
   if(day===asOf&&!done){current=run;break;}
   run=done?run+1:0;best=Math.max(best,run);current=run;
  }
  if(!p.eligible(asOf)&&activeDay(asOf))current=0;
  return {id:p.habit.id,name:p.habit.name,planned,completed,percent:pct(completed,planned),current,best};
 });
 const ranked=perHabit.filter(p=>p.planned>=3).sort((a,b)=>b.percent-a.percent||b.planned-a.planned||a.id.localeCompare(b.id));
 const stable=ranked[0]??null, attention=ranked.filter(p=>p.percent<100).at(-1)??null;
 const delta=week.days>=2&&previousWeek.days>=2?week.percent-previousWeek.percent:null;
 const monthDelta=month.days>=2&&previousMonth.days>=2?month.percent-previousMonth.percent:null;
 const insights=[];
 if(delta!==null){
  if(delta===0)insights.push("Темп этой недели совпадает с предыдущей за те же дни.");
  else insights.push(`На этой неделе выполнение ${delta>0?"выше":"ниже"} на ${Math.abs(delta)} п. п., чем за те же дни прошлой недели.`);
 }
 if(stable)insights.push(`${stable.name}: ${stable.completed} из ${stable.planned} целей за последние 28 дней.`);
 if(attention&&attention.id!==stable?.id)insights.push(`${attention.name}: выполнено ${attention.percent}% плана за 28 дней. Стоит уделить внимание.`);
 if(bestDay)insights.push(`${bestDay.name} — лучший день по доле выполненных целей за 28 дней (${bestDay.percent}%).`);
 if(!insights.length)insights.push("Пока недостаточно данных для персональных выводов. Продолжай отмечать привычки.");
 return {week,previousWeek,weekDays,month,previousMonth,monthDays,delta,monthDelta,stable,attention,bestDay,perHabit,insights};
}
