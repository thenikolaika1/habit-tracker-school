// A summit record is a snapshot, not a second points ledger. We only grant
// it using the existing rewardProgress gate, never rounded display progress.
import { computeMonthStats } from "./progress.js";
import { monthKey, todayKey, dateKeyFromDate } from "./dateUtils.js";
import { POINTS_PER_DAY } from "./points.js";
export function summitResult(year, month, habits, entries, firstAscentStart, pauses, asOf = todayKey()) {
  const key=monthKey(year,month);
  if(key>asOf.slice(0,7))return null;
  const stats=computeMonthStats(year,month,habits,entries,firstAscentStart,pauses);
  if(stats.rewardProgress<1 || !stats.countedDays || stats.days.some(d=>d.counted && d.dateKey>asOf))return null;
  const days=stats.days.filter(d=>d.dateKey<=asOf);
  return {month:key, conqueredOn:days.filter(d=>d.counted).at(-1).dateKey, percent:100,
    marks:stats.totalMarks, perfect:days.filter(d=>d.perfect).length, points:stats.totalMarks*POINTS_PER_DAY,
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
      r.marks===0||r.bestCounted<1||r.perfect>31||r.bestCounted>31||r.bestAny>31||r.points!==r.marks*POINTS_PER_DAY)continue;
    const {month,conqueredOn,percent,marks,perfect,points,bestCounted,bestAny}=r;
    result[key]={month,conqueredOn,percent,marks,perfect,points,bestCounted,bestAny};
  }
  return result;
}
