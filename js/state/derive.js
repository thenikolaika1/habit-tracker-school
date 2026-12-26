import {flexContext} from "../logic/flexibleAscent.js";
// Glue between persisted state and the pure derivation logic: gathers
// habits + all their entries, computes every derived stat fresh, and runs
// the achievement ratchet. This is the single entry point views should use
// to get "current numbers" — nothing here is cached or persisted itself
// (aside from achievement unlocks, which evaluateAndUnlock persists).

import { loadState } from "./storage.js";
import { getHabits } from "./habits.js";
import { getEntriesForHabit } from "./entries.js";
import { computeAppStats } from "../logic/progress.js";
import { evaluateAndUnlock } from "../logic/achievements.js";
import { evaluateAndUnlockChallenges } from "../logic/challenges.js";
import { todayParts, monthKey } from "../logic/dateUtils.js";

export function getEntriesByHabit(habits) {
  const map = {};
  for (const habit of habits) {
    map[habit.id] = getEntriesForHabit(habit.id);
  }
  return map;
}

/**
 * Returns { stats, newlyUnlocked, newlyCompletedChallenges, monthStats,
 * entriesByHabit }. Call this once per render pass rather than mixing
 * individual getters, so achievement/challenge evaluation always sees the
 * same numbers the UI is about to show.
 */
export function getAppStats() {
  const habits = getHabits({ includeDeleted: true, includeCompleted: true });
  const entriesByHabit = getEntriesByHabit(habits);
  const { firstAscentStart } = loadState().meta;
  const stats = computeAppStats(habits, entriesByHabit, firstAscentStart,flexContext(loadState()));
  const newlyUnlocked = evaluateAndUnlock({...stats,overallCurrentStreak:stats.rewardPerfectStreak??stats.overallCurrentStreak});

  const t = todayParts();
  const currentMonthKey = monthKey(t.year, t.month);
  const monthStats = stats.currentMonthStats;
  const newlyCompletedChallenges = evaluateAndUnlockChallenges({...monthStats,...monthStats.rewardStats}, currentMonthKey);

  return { stats, firstAscentStart, newlyUnlocked, newlyCompletedChallenges, monthStats, entriesByHabit };
}
