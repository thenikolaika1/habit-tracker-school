import {flexMonth, flexLifetime} from "./flexibleAscent.js";
import { computeHabitStats } from "./points.js";
import { computeCurrentStreak, computeOverallCurrentStreak } from "./streaks.js";
import { isDayComplete } from "./completion.js";
import { daysInMonth, formatDateKey, todayParts, completedOn, habitBreakFilter, habitDayFilter, isGlobalPauseDay, todayKey, addDaysToKey } from "./dateUtils.js";

/**
 * Walks every day of a calendar month once, returning per-day results:
 * how many habits were completed that day (out of how many had even been
 * created by then), and whether that's enough to count toward the
 * mountain (more than half of THAT day's habits — e.g. 4 habits -> need
 * at least 3). This is the single scan that both
 * computeMonthMountainProgress() and computeMonthStats() (used by the
 * monthly Challenges) build on, so the majority-rule loop and its
 * date-key math exist in exactly one place.
 *
 * A habit added mid-month (or mid-history) is excluded from every day
 * before earliestRelevantDateKey() (its createdAt, or an earlier
 * backfilled entry — see dateUtils.js) — otherwise a habit the user
 * could not possibly have logged yet would count as "not completed" on
 * every day before it even existed, unfairly dragging down the mountain,
 * the month's stats, and every challenge built on them.
 */
export function computeMonthDayResults(year, month, habits, entriesByHabit, pauses = habits[0]?.globalPauses ?? [], flex=null) {
  const total = daysInMonth(year, month);
  // Computed once per habit, not per day -- earliestRelevantDateKey() does
  // its own small scan of that habit's entries.
  const acceptsDay = new Map(habits.map((h) => [h.id, habitDayFilter(h, entriesByHabit[h.id] || {})]));

  const breakFilters = habits.map(habitBreakFilter);
  const days = [];
  for (let day = 1; day <= total; day++) {
    const dateKey = formatDateKey(year, month, day);
    const paused = isGlobalPauseDay(pauses,dateKey);
    const eligibleHabits = paused ? [] : habits.filter((h) => acceptsDay.get(h.id)(dateKey));
    const deadlines = paused?[]:flex?.deadlines.get(dateKey)??[];
    const count = eligibleHabits.length + deadlines.length;
    const threshold = count / 2;
    let completedCount = 0;
    for (const habit of eligibleHabits) {
      const entries = entriesByHabit[habit.id] || {};
      if (isDayComplete(habit, entries[dateKey])) completedCount++;
    }
    const dailyCompleted=completedCount;
    if(flex){
      if(dateKey>flex.asOf)completedCount=0;
      else completedCount+=deadlines.filter(r=>r.reached).length;
    }
    const rewardCount=flex&&dateKey<=flex.asOf?dailyCompleted+deadlines.filter(r=>r.closed&&r.rewardQ===1).length:completedCount;
    days.push({
      ...(flex?{dailyCount:eligibleHabits.length,rewardCount,rewardCounted:count>0&&rewardCount>threshold,rewardPerfect:count>0&&rewardCount===count,deadlines:deadlines.map(r=>({id:r.habit.id,name:r.habit.name,actual:r.actual,target:r.goal.target,unit:r.goal.unit,reached:r.reached&&dateKey<=flex.asOf}))}:{}),
      day,
      dateKey,
      completedCount,
      paused,
      neutral: paused || (count===0 && (Boolean(flex) || breakFilters.some((isOnBreak) => isOnBreak(dateKey)))),
      // How many habits actually existed on this day -- NOT the same as
      // habits.length once a habit has been added mid-month. Callers that
      // turn completedCount into a percentage (e.g. mountainView.js's
      // calendar-day progress ring) must divide by this, not by the
      // current total habit count, or an early day would look like it
      // fell short even though every habit that existed then was done.
      habitsCount: count,
      counted: count > 0 && completedCount > threshold,
      // Every eligible habit done that day, not just the majority — the
      // bar "Безупречный месяц" (js/logic/challenges.js) needs. Same
      // no-special-casing-future-days behavior as `counted`: a day with no
      // entries yet simply isn't perfect until it's actually lived through.
      perfect: count > 0 && completedCount === count,
    });
  }
  return days;
}

function getAscentDays(days, firstAscentStart) {
  const startIndex = days.findIndex((day) => day.dateKey === firstAscentStart);
  const ascentDays = startIndex > 0 ? days.slice(startIndex) : days;
  return ascentDays.some((day) => day.neutral) ? ascentDays.filter((day) => !day.neutral) : ascentDays;
}

function mountainTotals(days, ascentDays) {
  const earned = ascentDays.filter((day) => day.counted).length;
  return {
    progress: ascentDays.length ? earned / ascentDays.length : 0,
    ascentDaysCount: ascentDays.length,
    remainingDays: ascentDays.length - earned,
    shortened: ascentDays !== days,
  };
}

export function computeMonthMountainProgress(year, month, habits, entriesByHabit, firstAscentStart) {
  const days = computeMonthDayResults(year, month, habits, entriesByHabit);
  return mountainTotals(days, getAscentDays(days, firstAscentStart)).progress;
}

/**
 * Month-scoped stats for the current month, used by the Challenges pool
 * (js/logic/challenges.js) — deliberately separate from computeAppStats'
 * lifetime totals (totalPoints, bestStreakOverall, ...), since challenges
 * are meant to be achievable within a single month, not by lifetime
 * accumulation.
 */
export function computeMonthStats(year, month, habits, entriesByHabit, firstAscentStart, pauses = habits[0]?.globalPauses ?? [], ctx=null) {
  const flex = ctx?.habits.length?flexMonth(year,month,ctx,firstAscentStart):null;
  const mixed = flex?.weight>0?{...flex,asOf:ctx.asOf}:null;
  const days = computeMonthDayResults(year, month, habits, entriesByHabit, pauses, mixed);
  const countedDays = days.filter((d) => d.counted).length;
  const totalMarks = days.reduce((sum, d) => sum + d.completedCount, 0);

  // Longest run of consecutive qualifying ("counted") days within the
  // month, and separately the longest run of consecutive days with at
  // least one habit done (a much easier bar) — two different challenge
  // difficulty tiers read off the same scan.
  let bestCountedStreak = 0;
  let runCounted = 0;
  let bestAnyStreak = 0;
  let runAny = 0;
  for (const d of days) {
    if (d.paused || mixed && d.neutral) continue;
    if (d.counted) {
      runCounted++;
      bestCountedStreak = Math.max(bestCountedStreak, runCounted);
    } else {
      runCounted = 0;
    }
    if (d.completedCount > 0) {
      runAny++;
      bestAnyStreak = Math.max(bestAnyStreak, runAny);
    } else {
      runAny = 0;
    }
  }

  const ascentDays = getAscentDays(days, mixed?null:firstAscentStart);
  const startIndex = days.findIndex((day) => day.dateKey === firstAscentStart);
  const firstDay = Math.max(startIndex, 0);
  // Pauses defer the initial challenge's dates; never reduce its work requirement.
  const initial = days.slice(firstDay);
  const startDays = initial.filter(d => !d.paused).slice(0,3).filter(d => !d.neutral);
  const startRequired = Math.min(3,initial.length) - initial.slice(0,3).filter(d=>d.neutral && !d.paused).length;
  const latestEarned = ascentDays.filter(d=>d.counted).at(-1)?.dateKey ?? "";
  // A pause by itself cannot award a milestone: only the qualifying days
  // preceding a real earned day may shorten the reward denominator.
  const trailingPauses = initial.filter(d=>d.paused && d.dateKey>latestEarned).length;
  const rewardProgress = ascentDays.filter(d=>d.counted).length / Math.max(1, ascentDays.length + trailingPauses);

  const mountain = mountainTotals(days, ascentDays);
  if(mixed){
    // Daily contour counts qualifying daily-plan dates, not individual
    // marks. Deadline votes affect majority, but no extra daily weight.
    const daily=ascentDays.filter(d=>d.dailyCount>0);
    const wD=daily.reduce((n,d)=>n+d.dailyCount,0);
    const pD=daily.length?daily.filter(d=>d.counted).length/daily.length:0;
    const denominator=wD+mixed.weight;
    const exact=mixed.periods.every(r=>r.q===1)&&mixed.earned>=mixed.weight&&pD===(wD?1:0);
    const progress=exact?1:Math.min(1-Number.EPSILON,(wD*pD+mixed.earned)/denominator);
    // A completed plan still cannot unlock a reward before every deadline
    // touching this month has closed or by relying on a lower target.
    const rewardD=daily.length?daily.filter(d=>d.rewardCounted).length/daily.length:0;
    let reward=(wD*rewardD+mixed.rewardEarned)/(denominator+mixed.reducedPlan);
    const rewardDays=days.map(d=>({...d,completedCount:d.rewardCount,counted:d.rewardCounted,perfect:d.rewardPerfect}));
    let rewardBest=0,rewardAnyBest=0,run=0,any=0;
    for(const d of rewardDays){if(d.neutral)continue;run=d.counted?run+1:0;any=d.completedCount>0?any+1:0;rewardBest=Math.max(rewardBest,run);rewardAnyBest=Math.max(rewardAnyBest,any);}
    const rewardStats={days:rewardDays,countedDays:rewardDays.filter(d=>d.counted).length,totalMarks:rewardDays.reduce((n,d)=>n+d.completedCount,0),bestCountedStreak:rewardBest,bestAnyStreak:rewardAnyBest,startDays:startDays.map(d=>rewardDays[d.day-1])};
    const pending=mixed.unsettled||ctx.asOf<=days.at(-1).dateKey;
    const exactReward=!pending&&!trailingPauses&&!mixed.reducedPlan&&mixed.periods.every(r=>r.rewardQ===1)&&mixed.rewardEarned>=mixed.weight&&rewardD===(wD?1:0);
    reward=exactReward?1:Math.min(reward,1-Number.EPSILON);
    return {days,countedDays,totalMarks,bestCountedStreak,bestAnyStreak,startDays,startRequired,
      ...mountain,progress,rewardProgress:Math.min(progress,reward),trailingPauses,
      flexible:true,flexWeight:mixed.weight,dailyWeight:wD,flexPoints:mixed.monthPoints,
      provisional:mixed.unsettled,hasPlan:true,annualPlanDays:new Set([...mixed.planDays,...daily.map(d=>d.dateKey)]).size,rewardStats};
  }

  return { days, countedDays, totalMarks, bestCountedStreak, bestAnyStreak, startDays, startRequired, rewardProgress: Math.min(mountain.progress, rewardProgress), trailingPauses, ...mountain };
}

/**
 * One-stop aggregator: derives every number the UI needs (points, streaks,
 * mountain progress, achievement-eligible stats) from raw habits + entries.
 * Nothing here is persisted — it's recomputed on every render so it can
 * never drift from the source-of-truth data.
 */
export function computeAppStats(habits, entriesByHabit, firstAscentStart, ctx=null) {
  // Active lists hide deleted habits; historical totals include their saved work.
  const activeHabits = habits.filter((h) => !h.archived && !h.deletedAt && !completedOn(h));

  const historyHabits = habits.filter((h) => !h.archived);
  const historyPerHabit = historyHabits.map((habit) => {
    const entries = entriesByHabit[habit.id] || {};
    const stats = computeHabitStats(habit, entries);
    return {
      habit,
      entries,
      ...stats,
      currentStreak: computeCurrentStreak(habit, entries),
    };
  });

  const perHabit = historyPerHabit.filter(({ habit }) => !habit.deletedAt && !completedOn(habit));
  const flexible=ctx?.habits.length?flexLifetime(ctx):null;
  const totalPoints = historyPerHabit.reduce((sum, p) => sum + p.totalPoints, 0)+(flexible?.points??0);
  const totalCompletedDays = historyPerHabit.reduce((sum, p) => sum + p.completedDays, 0)+(flexible?.marks??0);
  const bestStreakOverall = historyPerHabit.reduce((max, p) => Math.max(max, p.bestStreak), 0);
  const overallCurrentStreak = combinedStreak(historyHabits, entriesByHabit, firstAscentStart, ctx);
  const today = todayParts();
  const currentMonthStats = computeMonthStats(today.year, today.month, historyHabits, entriesByHabit, firstAscentStart, ctx?.pauses??historyHabits[0]?.globalPauses??[], ctx);
  const overallProgress = currentMonthStats.rewardProgress;

  return {
    ...(flexible?{flexible,rewardPerfectStreak:combinedStreak(historyHabits,entriesByHabit,firstAscentStart,ctx,todayKey(),true)}:{}),
    activeHabits,
    historyHabits,
    historyPerHabit,
    perHabit,
    totalPoints,
    totalCompletedDays,
    bestStreakOverall,
    overallCurrentStreak,
    overallProgress,
    currentMonthStats,
    perfectWithThree: currentMonthStats.days.some(d=>(d.rewardPerfect??d.perfect) && d.habitsCount>=3),
  };
}

// Preserve the exact legacy daily-only series. With flexible goals, majority
// defines a qualifying day; no-obligation dates are neutral.
export function combinedStreak(habits,entries,firstAscentStart,ctx,asOf=todayKey(),perfect=false){
 if(!ctx?.habits.length)return computeOverallCurrentStreak(habits,entries,asOf);
 const first=ctx.habits.map(h=>h.revisions[0]?.effectiveOn).filter(Boolean).sort()[0];
 if(!first||first>asOf)return computeOverallCurrentStreak(habits,entries,asOf);
 let cursor=asOf,streak=0,cache=new Map();
 while(cursor>=first){
  const key=cursor.slice(0,7);
  if(!cache.has(key)){const [y,m]=key.split("-").map(Number);cache.set(key,computeMonthStats(y,m-1,habits,entries,firstAscentStart,ctx.pauses,ctx));}
  const d=cache.get(key).days[Number(cursor.slice(-2))-1];
  if(perfect?(d.rewardPerfect??d.perfect):cache.get(key).flexible?d.counted:d.perfect)streak++;
  else if(!d.neutral&&cursor!==asOf)return streak;cursor=addDaysToKey(cursor,-1);
 }
 // A mixed streak can extend into the existing daily history, using its
 // legacy interpretation before the first flexible habit existed.
 const prior=habits.filter(h=>habitDayFilter(h,entries[h.id]??{})(cursor));
 if(!isGlobalPauseDay(ctx.pauses,cursor)&&(!prior.length||!prior.every(h=>isDayComplete(h,entries[h.id]?.[cursor]))))return streak;
 return streak+computeOverallCurrentStreak(habits,entries,cursor);
}

const STAGES = [
  { key: "base", threshold: 0, label: "Подножие" },
  { key: "forest", threshold: 0.25, label: "Лес" },
  { key: "rocks", threshold: 0.55, label: "Скалы" },
  { key: "summit", threshold: 0.85, label: "Вершина" },
];

export function stageForProgress(progress) {
  let current = STAGES[0];
  for (const stage of STAGES) {
    if (progress >= stage.threshold) current = stage;
  }
  return current;
}
