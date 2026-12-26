import { computeHabitStats } from "./points.js";
import { computeCurrentStreak, computeOverallCurrentStreak } from "./streaks.js";
import { isDayComplete } from "./completion.js";
import { daysInMonth, formatDateKey, todayParts, completedOn, habitBreakFilter, habitDayFilter, isGlobalPauseDay } from "./dateUtils.js";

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
export function computeMonthDayResults(year, month, habits, entriesByHabit, pauses = habits[0]?.globalPauses ?? []) {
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
    const threshold = eligibleHabits.length / 2;
    let completedCount = 0;
    for (const habit of eligibleHabits) {
      const entries = entriesByHabit[habit.id] || {};
      if (isDayComplete(habit, entries[dateKey])) completedCount++;
    }
    days.push({
      day,
      dateKey,
      completedCount,
      paused,
      neutral: paused || (eligibleHabits.length === 0 && breakFilters.some((isOnBreak) => isOnBreak(dateKey))),
      // How many habits actually existed on this day -- NOT the same as
      // habits.length once a habit has been added mid-month. Callers that
      // turn completedCount into a percentage (e.g. mountainView.js's
      // calendar-day progress ring) must divide by this, not by the
      // current total habit count, or an early day would look like it
      // fell short even though every habit that existed then was done.
      habitsCount: eligibleHabits.length,
      counted: eligibleHabits.length > 0 && completedCount > threshold,
      // Every eligible habit done that day, not just the majority — the
      // bar "Безупречный месяц" (js/logic/challenges.js) needs. Same
      // no-special-casing-future-days behavior as `counted`: a day with no
      // entries yet simply isn't perfect until it's actually lived through.
      perfect: eligibleHabits.length > 0 && completedCount === eligibleHabits.length,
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
export function computeMonthStats(year, month, habits, entriesByHabit, firstAscentStart, pauses = habits[0]?.globalPauses ?? []) {
  const days = computeMonthDayResults(year, month, habits, entriesByHabit, pauses);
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
    if (d.paused) continue;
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

  const ascentDays = getAscentDays(days, firstAscentStart);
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

  return { days, countedDays, totalMarks, bestCountedStreak, bestAnyStreak, startDays, startRequired, rewardProgress: Math.min(mountain.progress, rewardProgress), trailingPauses, ...mountain };
}

/**
 * One-stop aggregator: derives every number the UI needs (points, streaks,
 * mountain progress, achievement-eligible stats) from raw habits + entries.
 * Nothing here is persisted — it's recomputed on every render so it can
 * never drift from the source-of-truth data.
 */
export function computeAppStats(habits, entriesByHabit, firstAscentStart) {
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
  const totalPoints = historyPerHabit.reduce((sum, p) => sum + p.totalPoints, 0);
  const totalCompletedDays = historyPerHabit.reduce((sum, p) => sum + p.completedDays, 0);
  const bestStreakOverall = historyPerHabit.reduce((max, p) => Math.max(max, p.bestStreak), 0);
  const overallCurrentStreak = computeOverallCurrentStreak(historyHabits, entriesByHabit);
  const today = todayParts();
  const currentMonthStats = computeMonthStats(today.year, today.month, historyHabits, entriesByHabit, firstAscentStart);
  const overallProgress = currentMonthStats.rewardProgress;

  return {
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
    perfectWithThree: currentMonthStats.days.some(d=>d.perfect && d.habitsCount>=3),
  };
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
