import {flexContext} from "../logic/flexibleAscent.js";
import { uiIcon } from "../uiIcons.js";
// A once-per-month check: if the app is opened for the first time in a new
// calendar month, show a recap of how far up last month's mountain the
// user got before the mountain visually resets to 0% for the new month.
// This is a one-way ratchet (same pattern as achievements.js's unlock
// tracking) driven by meta.lastSeenMonth, so it fires exactly once per
// month transition, not on every render.

import { loadState, saveState } from "../state/storage.js";
import { getHabits } from "../state/habits.js";
import { getEntriesByHabit } from "../state/derive.js";
import { computeMonthStats, stageForProgress } from "../logic/progress.js";
import { archiveEndedMonthChallenges } from "../logic/challenges.js";
import { todayParts, prevMonth, monthKey, monthLabel } from "../logic/dateUtils.js";
import { openModal } from "./modal.js";

export function maybeShowMonthRecap() {
  const state = loadState();
  const today = todayParts();
  const currentKey = monthKey(today.year, today.month);
  const lastSeenKey = state.meta.lastSeenMonth;

  if (lastSeenKey && lastSeenKey !== currentKey) {
    const ended = prevMonth(today);
    if(recapEndedMonth(ended, state.meta.firstAscentStart)===false)return;
  }

  if (lastSeenKey !== currentKey) {
    state.meta.lastSeenMonth = currentKey;
    saveState(state);
  }
}

function recapEndedMonth({ year, month }, firstAscentStart) {
  const habits = getHabits({ includeDeleted: true, includeCompleted: true });
  const state=loadState();
  if (habits.length === 0 && !state.flexHabits.length) return;
  const stats = computeMonthStats(year, month, habits, getEntriesByHabit(habits), firstAscentStart,state.meta.globalPauses,flexContext(state));
  if(stats.provisional)return false;
  if (stats.ascentDaysCount === 0&&!stats.flexible) return;
  archiveEndedMonthChallenges({...stats,...stats.rewardStats}, monthKey(year, month));
  showRecap(year, month, stats.progress, stats.rewardProgress >= 1);
}

function showRecap(year, month, progress, reachedSummit) {
  const pct = progress>=1?100:Math.min(99,Math.round(progress * 100));
  const stage = stageForProgress(progress);


  const resultLine = reachedSummit
    ? "Вершина покорена! Отличная стабильность весь месяц."
    : progress >= 1 ? "Маршрут отображается на 100%, но условия награды не подтверждены. Новая гора ждёт вас."
    : `Вы поднялись до этапа «${stage.label}». В этот раз до вершины не хватило — но гора уже ждёт нового восхождения.`;

  openModal({
    title: `Итоги месяца: ${monthLabel(year, month)}`,
    bodyHtml: `
      ${reachedSummit ? `<span class="empty-symbol">${uiIcon("flag")}</span>` : ""}
      <p class="month-recap-pct">${pct}%</p>
      <p class="modal-message">${resultLine}</p>
      <p class="modal-message">Новый месяц — новая гора: прогресс обнулился, восхождение начинается заново.</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-primary btn-block" id="recap-ok">Начать новый месяц</button>
      </div>
    `,
    onMount: (sheet, close) => {
      sheet.querySelector("#recap-ok").addEventListener("click", close);
    },
  });
}
