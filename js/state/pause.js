import { loadState, saveState } from "./storage.js";
import { todayKey, isGlobalPauseDay } from "../logic/dateUtils.js";
export function pauseStatus(day = todayKey()) {
  const periods = loadState().meta.globalPauses ?? [];
  const active = periods.at(-1);
  return {active: active?.resumedOn === null, startedOn: active?.resumedOn === null ? active.startedOn : null,
    pausedToday: isGlobalPauseDay(periods, day)};
}
export function changeGlobalPause(pause) {
  const state = loadState();
  const periods = [...(state.meta.globalPauses ?? [])];
  const last = periods.at(-1);
  const active = last?.resumedOn === null;
  const day = todayKey();
  if (active === pause || (last && day < (last.resumedOn ?? last.startedOn))) return false;
  if (pause) periods.push({startedOn: day, resumedOn: null});
  else {
    if (last.startedOn === day) periods.pop();
    else periods[periods.length-1] = {...last, resumedOn: day};
  }
  return saveState({...state, meta:{...state.meta, globalPauses:periods}}, {requirePersistence:true});
}
