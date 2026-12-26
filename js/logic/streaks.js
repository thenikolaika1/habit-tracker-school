import { addDaysToKey, completedOn, completionBreaks, todayKey, habitDayFilter, isGlobalPauseDay, earliestRelevantDateKey } from "./dateUtils.js";
import { computeHabitStats } from "./points.js";
import { isDayComplete } from "./completion.js";

/**
 * Current streak for a single habit: consecutive completed days ending
 * today. If today isn't logged yet, we still count a real streak that ended
 * yesterday (so it doesn't flicker to 0 before the user logs today).
 */
export function computeCurrentStreak(habit, entries) {
  if (completedOn(habit)) return 0;
  const resumedOn = completionBreaks(habit).at(-1)?.resumedOn;
  const tKey = todayKey();
  const first = earliestRelevantDateKey(habit, entries);
  let cursor = isDayComplete(habit, entries[tKey]) || isGlobalPauseDay(habit.globalPauses,tKey) ? tKey : addDaysToKey(tKey, -1);
  let streak = 0;
  while (cursor >= first && (!resumedOn || cursor >= resumedOn)) {
    if (!isGlobalPauseDay(habit.globalPauses,cursor)) {
      if (!isDayComplete(habit,entries[cursor])) break;
      streak++;
    }
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

/**
 * Best (longest ever) streak for a single habit, scanning from the habit's
 * creation date through today.
 */
export function computeBestStreak(habit, entries) {
  return computeHabitStats(habit, entries).bestStreak;
}

/**
 * Combined streak across ALL active habits: a day counts only if every
 * active habit was completed that day. Used for "perfect day/week"
 * achievements and as a bonus signal for mountain progress.
 *
 * `asOfKey` defaults to today (every existing caller gets the exact same
 * behavior as before) but lets mountainView.js's month-history browsing ask
 * "what did this streak stand at by the end of month X" instead — pass the
 * viewed month's last day (or today, if that month is still in progress)
 * and the same backward walk just starts from there. A day past `asOfKey`
 * is never looked at, so a streak that's still running today doesn't leak
 * into a past month's "as of" reading.
 */
export function computeOverallCurrentStreak(habits, entriesByHabit, asOfKey = todayKey()) {
  if (habits.length === 0) return 0;

  // A habit added mid-history must not count as "not completed" (and so
  // break the streak) on a day before it even existed — only habits
  // already created by `dateKey` (per earliestRelevantDateKey(), same
  // rule progress.js's computeMonthDayResults uses) count toward that
  // day. A day with zero such habits isn't a "perfect day" either (there
  // was nothing to complete) — this both keeps the streak from vacuously
  // extending into days before the user's very first habit existed, and
  // gives the backward walk below a natural stopping point.
  const acceptsDay = habits.map((h) => habitDayFilter(h, entriesByHabit[h.id] || {}));
  const allCompleteOn = (dateKey) => {
    const eligible = habits.filter((_, i) => acceptsDay[i](dateKey));
    return eligible.length > 0 && eligible.every((h) => isDayComplete(h, (entriesByHabit[h.id] || {})[dateKey]));
  };

  const paused = key => isGlobalPauseDay(habits[0]?.globalPauses,key);
  const first = habits.map(h=>earliestRelevantDateKey(h, entriesByHabit[h.id] || {})).sort()[0];
  let cursor = allCompleteOn(asOfKey) || paused(asOfKey) ? asOfKey : addDaysToKey(asOfKey,-1);
  let streak = 0;
  while (cursor >= first) {
    if (!paused(cursor)) {
      if (!allCompleteOn(cursor)) break;
      streak++;
    }
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}
