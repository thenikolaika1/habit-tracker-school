import { loadState, saveState } from "./storage.js";
import { completedOn, habitBreakFilter, isDateEditable, isGlobalPauseDay } from "../logic/dateUtils.js";

/** Returns the raw stored value for a habit/date, or undefined if not logged. */
export function getEntry(habitId, dateKey) {
  const state = loadState();
  const bucket = state.entries[habitId];
  return bucket ? bucket[dateKey] : undefined;
}

export function getEntriesForHabit(habitId) {
  const state = loadState();
  return state.entries[habitId] || {};
}

/**
 * Sets the value for a habit on a given date. Any day in the current month
 * up to and including today may be edited. Previous months and future dates
 * are rejected defensively (the calendar UI also disables those cells).
 */
export function setEntry(habitId, dateKey, value) {
  if (!isDateEditable(dateKey)) {
    console.warn("Habit Mountain: refused to set an entry outside the current-month editable range.", dateKey);
    return;
  }
  const state = loadState();
  if (isGlobalPauseDay(state.meta.globalPauses, dateKey)) return;
  const habit = state.habits.find((h) => h.id === habitId);
  if (habit && (habit.deletedAt || completedOn(habit) || habitBreakFilter(habit)(dateKey))) return;
  if(habit?.goalKind==="count"&&habit.type==="numeric"&&value!==null&&value!==false&&value!==undefined&&value!==""&&!([].concat(value).every(n=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0)))return false;
  if (!state.entries[habitId]) state.entries[habitId] = {};

  const isEmptySets = Array.isArray(value) && value.length === 0;
  if (value === false || value === null || value === undefined || value === "" || isEmptySets) {
    delete state.entries[habitId][dateKey];
  } else {
    state.entries[habitId][dateKey] = value;
  }
  return saveState(state);
}

export function clearEntry(habitId, dateKey) {
  setEntry(habitId, dateKey, null);
}
