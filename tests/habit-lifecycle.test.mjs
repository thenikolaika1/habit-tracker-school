import assert from "node:assert/strict";
import { test } from "node:test";
import { computeAppStats, computeMonthStats } from "../js/logic/progress.js";
import { CHALLENGE_POOL } from "../js/logic/challenges.js";
import { computeHabitStats } from "../js/logic/points.js";
import { computeCurrentStreak } from "../js/logic/streaks.js";
import { completeHabit, getHabits, resumeHabit } from "../js/state/habits.js";
import { setEntry } from "../js/state/entries.js";
import { loadState, migrate, saveState } from "../js/state/storage.js";

function at(t, year, month, day) {
  t.mock.timers.setTime(new Date(year, month - 1, day, 12).getTime());
}

function useDate(t, year, month, day) {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(year, month - 1, day, 12) });
}

const vitamin = { id: "vitamin", name: "Витамины", type: "boolean", createdAt: "2026-11-28T12:00:00Z" };
const reading = { id: "reading", name: "Чтение", type: "numeric", unit: "стр", createdAt: "2026-12-01T12:00:00Z" };

test("lifecycle preserves entries, supports repeated courses and locks gaps and old months", (t) => {
  useDate(t, 2026, 11, 30);
  let serialized;
  globalThis.localStorage = {
    getItem: () => serialized,
    setItem: (_key, value) => { serialized = value; },
  };
  const oldEntries = { vitamin: { "2026-11-29": true, "2026-11-30": true }, reading: {} };
  saveState(migrate({ schemaVersion: 2, habits: [vitamin, reading], entries: oldEntries }));
  assert.equal(completeHabit(vitamin.id), true);
  assert.equal(completeHabit(vitamin.id), false);
  assert.deepEqual(getHabits().map((h) => h.id), [reading.id]);
  assert.equal(getHabits({ includeCompleted: true }).length, 2);
  setEntry(vitamin.id, "2026-11-30", false);
  assert.equal(loadState().entries.vitamin["2026-11-30"], true);

  at(t, 2026, 12, 4);
  assert.equal(resumeHabit(vitamin.id), true);
  assert.equal(resumeHabit(vitamin.id), false);
  assert.equal(computeCurrentStreak(getHabits()[0], loadState().entries.vitamin), 0);
  setEntry(vitamin.id, "2026-12-03", true);
  setEntry(vitamin.id, "2026-11-30", false);
  setEntry(vitamin.id, "2026-12-04", true);
  setEntry(reading.id, "2026-12-03", [4, 6]);
  assert.equal(computeCurrentStreak(getHabits()[0], loadState().entries.vitamin), 1);

  assert.equal(completeHabit(vitamin.id), true);
  at(t, 2026, 12, 8);
  assert.equal(resumeHabit(vitamin.id), true);
  assert.equal(completeHabit(reading.id), true);
  at(t, 2026, 12, 9);
  assert.equal(resumeHabit(reading.id), true);
  setEntry(reading.id, "2026-12-09", 7);
  const restored = migrate(JSON.parse(serialized));
  assert.deepEqual(restored.habits[0].completionBreaks, [
    { completedOn: "2026-11-30", resumedOn: "2026-12-04" },
    { completedOn: "2026-12-04", resumedOn: "2026-12-08" },
  ]);
  assert.deepEqual(restored.entries, {
    vitamin: { "2026-11-29": true, "2026-11-30": true, "2026-12-04": true },
    reading: { "2026-12-03": [4, 6], "2026-12-09": 7 },
  });
  assert.equal(computeCurrentStreak(restored.habits[0], restored.entries.vitamin), 0);
  assert.equal(computeHabitStats(restored.habits[0], restored.entries.vitamin).bestStreak, 2);
  assert.equal(computeAppStats(restored.habits, restored.entries).totalPoints, 50);

  // A full/blocked store must not apply a transition only in memory.
  globalThis.localStorage.setItem = () => { throw new Error("quota"); };
  assert.equal(completeHabit(vitamin.id), false);
  assert.equal(getHabits().length, 2);
});

test("mountain and month statistics exclude only the finished habit on shared days", (t) => {
  useDate(t, 2026, 12, 9);
  const finished = { ...vitamin, completionBreaks: [{ completedOn: "2026-12-02", resumedOn: null }] };
  const entries = { vitamin: { "2026-12-01": true, "2026-12-02": true }, reading: { "2026-12-05": [4, 6] } };
  const before = computeMonthStats(2026, 10, [vitamin, reading], entries);
  const after = computeMonthStats(2026, 10, [finished, reading], entries);
  assert.deepEqual(after, before);
  const december = computeMonthStats(2026, 11, [finished, reading], entries);
  assert.equal(december.days[4].habitsCount, 1);
  assert.equal(december.days[4].perfect, true);
  assert.equal(december.totalMarks, 3);
  assert.equal(december.progress, 1 / 31);
  const alone = computeMonthStats(2026, 11, [finished], entries);
  assert.equal(alone.ascentDaysCount, 2);
  assert.equal(alone.progress, 1);
  assert.equal(alone.days[2].neutral, true);
  assert.equal(alone.days[2].perfect, false);

  const pausedMonth = computeMonthStats(2027, 0, [finished], entries);
  assert.equal(pausedMonth.ascentDaysCount, 0);
  assert.equal(pausedMonth.progress, 0);
  assert.equal(CHALLENGE_POOL.some((challenge) => challenge.check(pausedMonth)), false);
});

test("same-day resumption starts a new streak without losing already earned points", (t) => {
  useDate(t, 2026, 12, 7);
  const habit = { ...vitamin, completionBreaks: [{ completedOn: "2026-12-07", resumedOn: "2026-12-07" }] };
  const entries = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`2026-12-0${i + 1}`, true]));
  assert.equal(computeCurrentStreak(habit, entries), 1);
  assert.deepEqual(computeHabitStats(habit, entries), computeHabitStats(vitamin, entries));

  at(t, 2026, 12, 8);
  entries["2026-12-08"] = true;
  assert.equal(computeCurrentStreak(habit, entries), 2);
  assert.equal(computeHabitStats(habit, entries).bestStreak, 7);
});
