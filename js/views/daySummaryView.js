import {flexContext,flexMonth} from "../logic/flexibleAscent.js";
import {esc,formatValue} from "../components/flexibleCards.js";
import { uiIcon } from "../uiIcons.js";
import { isDayComplete, getNumericTotal } from "../logic/completion.js";
import { loadState } from "../state/storage.js";
import { habitDayFilter, isGlobalPauseDay, todayKey } from "../logic/dateUtils.js";
import { openModal } from "../components/modal.js";
import { todayAvatarIcon, dayProgressRing } from "../illustrations.js";

const MONTH_GENITIVE = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

function formatDateLong(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return `${d} ${MONTH_GENITIVE[m - 1]} ${y}`;
}

/**
 * Cross-habit day summary — unlike dayDetailView's openDayDetail (one
 * habit, editable), this is a read-only rollup of every active habit's
 * status on a given day, opened from the Progress screen's month
 * calendar (mountainView.js). Kept as its own small view rather than
 * folded into dayDetailView.js since the two serve different questions
 * ("what did I do on this habit's calendar" vs "what did I do overall").
 *
 * `perHabit` can also include soft-deleted habits (habit.deletedAt set —
 * see state/habits.js's deleteHabit()), passed in by the caller alongside
 * the active ones specifically so a day that has real history for a
 * since-deleted habit doesn't just lose that record — see mountainView.js's
 * wireProgressCalendar(). Eligibility follows the same dates as the mountain.
 */
export function openDaySummary(dateKey, perHabit, result=null) {
  // Skip any habit that didn't exist yet on this date (earliestRelevantDateKey()
  // — its createdAt, or an earlier backfilled entry, see dateUtils.js) —
  // otherwise a habit added mid-month would show as "not done" on every
  // day before it was even created.
  const rows = perHabit
    .filter(({ habit, entries }) => habitDayFilter(habit, entries)(dateKey))
    .map(({ habit, entries }) => {
      const value = entries[dateKey];
      const done = isDayComplete(habit, value);
      const valueLabel =
        habit.type === "numeric" && done ? `${getNumericTotal(value)}${habit.unit ? ` ${escapeHtml(habit.unit)}` : ""}` : "";
      const nameLabel = habit.deletedAt
        ? `${escapeHtml(habit.name)} <span class="today-item-deleted-tag">(удалена)</span>`
        : escapeHtml(habit.name);
      return `
        <li class="today-item ${done ? "is-done" : ""}">
          ${todayAvatarIcon(habit)}
          <div class="today-item-body">
            <div class="today-item-name">${nameLabel}</div>
          </div>
          ${valueLabel ? `<span class="summary-value">${valueLabel}</span>` : ""}
          <span class="today-check" aria-hidden="true">${done ? uiIcon("check") : ""}</span>
        </li>`;
    })
    .join("");

  const [year,month]=dateKey.split("-").map(Number),state=loadState();
  const deadlines=isGlobalPauseDay(state.meta.globalPauses,dateKey)?[]:flexMonth(year,month-1,flexContext(state),state.meta.firstAscentStart).deadlines.get(dateKey)??[];
  const flexRows=deadlines.map(r=>`<li class="today-item ${r.reached?"is-done":""}">${todayAvatarIcon(r.habit)}<div class="today-item-body"><div class="today-item-name">${esc(r.habit.name)}</div><small>Дедлайн: ${r.goal.period==="week"?"неделя":"месяц"}</small></div><span class="summary-value">${formatValue(r.actual)}/${formatValue(r.goal.target)} ${esc(r.goal.unit)}</span><span class="today-check">${r.reached?uiIcon("check"):""}</span></li>`).join("");
  const future=dateKey>todayKey(),closed=dateKey.slice(0,7)<todayKey().slice(0,7);
  const feedback=future?"Будущий день":result?.paused?"Пауза":!result?.habitsCount?"Нет плана":result.perfect?"Идеальный день":result.counted?"Зачтённый день":result.completedCount?"Частично выполнен":"Не выполнен";
  const overview=result?`<div class="premium-day-overview">${!future&&!result.paused&&result.habitsCount?`<div class="premium-day-donut">${dayProgressRing(result.completedCount/result.habitsCount)}<b>${Math.round(100*result.completedCount/result.habitsCount)}%</b></div>`:`<span class="premium-day-symbol">${uiIcon(future?"clock":result.paused?"pause":"neutral")}</span>`}<div><strong>${feedback}</strong><small>${future?"Будущие отметки недоступны":result.paused?"День не учитывается в плане":result.habitsCount?result.completedCount+" из "+result.habitsCount+" выполнено":"Нет запланированных привычек"}${closed?" · месяц закрыт":""}</small></div></div>`:"";
  openModal({
    title: "Итоги дня",
    bodyHtml: `
      <p class="day-detail-date">${formatDateLong(dateKey)}</p>${overview}${isGlobalPauseDay(loadState().meta.globalPauses,dateKey) ? '<div class="pause-banner">'+uiIcon("pause")+'<p>День паузы — не учитывается в плане.</p></div>' : ""}
      <ul class="today-list">${rows+flexRows || `<li class="empty-state"><p>Нет активных привычек.</p></li>`}</ul>
    `,
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
