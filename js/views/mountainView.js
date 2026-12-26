import {flexContext} from "../logic/flexibleAscent.js";
import {revisionAt} from "../logic/flexibleGoals.js";
import {combinedStreak} from "../logic/progress.js";
import { renderFlexibleSection,dailyLocalProgress } from "../components/flexibleCards.js";
import { getFlexHabits } from "../state/flexibleHabits.js";
import { pickerButton,setPickerLabel,wireDatePicker,animateCalendarChange } from "../components/monthYearPicker.js";
import { animateNumber,completionHaptic } from "../components/motion.js";
import { loadState } from "../state/storage.js";
import { pauseStatus } from "../state/pause.js";
import { ACHIEVEMENTS } from "../logic/achievements.js";
import { uiIcon } from "../uiIcons.js";
import { getAppStats } from "../state/derive.js";
import { setEntry } from "../state/entries.js";
import { POINTS_PER_DAY } from "../logic/points.js";
import { todayKey, todayParts, daysInMonth, monthLabel, weekdayHeader, buildMonthGrid, prevMonth, nextMonth } from "../logic/dateUtils.js";
import { getNumericTotal, isDayComplete } from "../logic/completion.js";
import { buildImmersiveMountainSvg, setMountainProgress } from "../mountainSvg.js";
import { computeMonthStats } from "../logic/progress.js";
import { CHALLENGE_POOL } from "../logic/challenges.js";
import { showToast } from "../components/toast.js";
import { openDaySummary } from "./daySummaryView.js";
import { renderAllHabitsMonthSummary } from "../components/monthSummary.js";
import { todayAvatarIcon, dayProgressRing, iconChevronLeft, iconChevronRight } from "../illustrations.js";

// The mountain screen is re-rendered on every state change (subscribe in
// app.js), which is most of the time just a habit being ticked while the
// user is still looking at this same screen. Rebuilding the whole <section>
// from scratch every time would also throw away the gold trail's <path>
// node, which is the one place a real CSS `transition` (see mountain.css)
// can animate smoothly — a transition needs the *same* node to persist
// across the update. So: build fresh only the first time the screen is
// mounted, then patch attributes/text in place on every update after that.

// Which month's mountain/calendar/header stats are currently being
// browsed — {year, month}, month 0-11. Plain module-level state, not
// threaded through render() or persisted (mirrors selectedDateKey further
// down): purely a UI browsing position, unrelated to the store, so it
// survives an unrelated store-triggered re-render (e.g. ticking today's
// habit while looking at a past month) instead of snapping back to the
// current month every time. It's also NOT reset when leaving and
// returning to this screen — same precedent as selectedDateKey — so
// browsing a specific month survives a quick trip to another tab. Lazily
// initialized to the current month on first render rather than at module
// load, so a fresh page load always starts on "now" regardless of when
// this module happened to be imported.
let viewedMonth = null;

function isCurrentMonth(vm) {
  const t = todayParts();
  return vm.year === t.year && vm.month === t.month;
}

// Defensive clamp — the nav button itself is disabled at the current
// month (see wireMonthNav()), but this keeps renderMountainView() itself
// honest even if something else ever mutates viewedMonth directly.
function clampToNotFuture(vm) {
  const t = todayParts();
  return vm.year * 12 + vm.month > t.year * 12 + t.month ? { year: t.year, month: t.month } : vm;
}

/**
 * Everything the header stats + mountain + calendar need for whichever
 * month is being browsed — a small local computation on top of the
 * already-generic, already-month-parameterized progress.js functions
 * (computeMonthMountainProgress/computeMonthStats take (year, month, ...)
 * for any month, not just "now"), so no changes were needed there. Kept
 * entirely separate from getAppStats()'s own monthStats/overallProgress
 * (both hardcoded to the *current* month, used elsewhere for achievement/
 * challenge evaluation) — this is purely a display-time computation, never
 * persisted or fed back into anything.
 */
function computeViewedMonthData(vm, activeHabits, entriesByHabit, firstAscentStart, pauses) {
  const monthStats = computeMonthStats(vm.year, vm.month, activeHabits, entriesByHabit, firstAscentStart, pauses,flexContext(loadState()));
  // "Идеальные дни" — a plain COUNT of days within the browsed month where
  // every eligible habit was done (monthStats.days[].perfect, the same
  // per-day flag challenges.js's "Безупречный месяц" checks), NOT a
  // consecutive streak — one missed day used to zero this whole stat out
  // even if the other 20+ days that month were perfect, which read as data
  // loss rather than what it actually was (a strict streak reset). A
  // simple total doesn't have that cliff: a miss just stops counting that
  // one day, every other perfect day earned still shows.
  const perfectDaysCount = monthStats.days.filter((d) => d.perfect).length;
  // "Очки" for the browsed month specifically (activity within that month
  // only), not the lifetime bonus-crossing total computeHabitStats() tracks
  // — see points.js's own comment on why that one isn't month-bucketable.
  const monthPoints = monthStats.days.reduce((n,d)=>n+d.completedCount-(d.deadlines?.filter(r=>r.reached).length??0),0)*POINTS_PER_DAY+(monthStats.flexPoints??0);
  const asOf = isCurrentMonth(vm) ? todayKey() : monthStats.days.at(-1).dateKey;
  const series = combinedStreak(activeHabits, entriesByHabit, firstAscentStart,flexContext(loadState()),asOf);
  return { series, overallProgress: monthStats.progress, monthStats, perfectDaysCount, monthPoints };
}

export function renderMountainView(container) {
  // newlyUnlocked (permanent achievements) is still computed and persisted
  // by getAppStats() — see js/logic/achievements.js — but no longer shown
  // anywhere (Достижения only lists challenges now), so it's intentionally
  // not toasted here: a celebration for something invisible would just be
  // confusing.
  const { stats, firstAscentStart, newlyCompletedChallenges, newlyUnlocked, entriesByHabit } = getAppStats();
  const tKey = todayKey();

  if (newlyCompletedChallenges.length > 0) {
    const first = CHALLENGE_POOL.find((c) => c.id === newlyCompletedChallenges[0]);
    showToast(`Испытание пройдено: ${first ? first.title : ""}`, "medal");
  }

  if (newlyUnlocked.length && !newlyCompletedChallenges.length) showToast("Новое достижение: " + ACHIEVEMENTS.find(a=>a.id===newlyUnlocked[0])?.title, "medal");
  if (viewedMonth === null) viewedMonth = todayParts();
  const vm = clampToNotFuture(viewedMonth);
  viewedMonth = vm;
  const viewedData = computeViewedMonthData(vm, stats.historyHabits, entriesByHabit, firstAscentStart, loadState().meta.globalPauses);

  if (container.querySelector(".mountain-wrap svg")) {
    patchMountainView(container, stats, tKey, vm, viewedData);
  } else {
    renderFreshMountainView(container, stats, tKey, vm, viewedData);
  }
  renderFlexibleSection(container);
}

function remainingMonthLabel(vm) {
  if(!isCurrentMonth(vm)) return "Месяц завершён";
  const days=daysInMonth(vm.year,vm.month)-todayParts().day;
  if(days===0)return "Последний день месяца";
  const word=days%10===1&&days%100!==11?"день":days%10>=2&&days%10<=4&&!(days%100>=12&&days%100<=14)?"дня":"дней";
  return "До вершины — "+days+" "+word;
}
function ascentStatIcon(kind) {
  if(kind==="star")return uiIcon(kind,"immersive-stat-icon");
  if(kind==="flame")return `<svg class="immersive-stat-icon ascent-flame" viewBox="0 0 24 24" aria-hidden="true" fill="none"><path d="M12.3 2.4c.6 3.6 4.8 5.7 5.9 9 .6-.6 1-1.4 1.2-2.2 1.5 2 2.1 4.3 1.4 6.6-1 3.7-4.2 5.8-8.2 5.8-4.6 0-8.6-2.9-8.6-7.4 0-2.7 1.5-5.2 3.9-7.5-.1 2.5.8 3.5 2 4.1.1-3.6 2.4-5.1 2.4-8.4Z" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.7 12.1c.1 1.7 2.8 2.7 2.8 5 0 1.8-1.5 3-3.3 3-2.1 0-3.6-1.4-3.6-3.2 0-1.4.8-2.6 1.9-3.8.1 1 .5 1.7 1.1 2 .3-1.1.8-1.9 1.1-3Z" fill="currentColor"/></svg>`;
  return `<svg class="immersive-stat-icon" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><g fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"><path d="M15 29C4 25 1 15 7 5M17 29C28 25 31 15 25 5M11 28l5 2 5-2"/></g><g><path d="M7 8Q1 6 5 1Q10 2 7 8ZM6 13Q0 13 1 7Q6 7 6 13ZM7 19Q0 19 1 13Q7 13 7 19ZM10 25Q3 25 3 19Q9 19 10 25ZM8 13Q14 8 12 5Q7 7 8 13ZM9 19Q14 15 12 11Q8 13 9 19ZM13 25Q17 19 13 17Q10 20 13 25Z"/><path transform="translate(32 0) scale(-1 1)" d="M7 8Q1 6 5 1Q10 2 7 8ZM6 13Q0 13 1 7Q6 7 6 13ZM7 19Q0 19 1 13Q7 13 7 19ZM10 25Q3 25 3 19Q9 19 10 25ZM8 13Q14 8 12 5Q7 7 8 13ZM9 19Q14 15 12 11Q8 13 9 19ZM13 25Q17 19 13 17Q10 20 13 25Z"/></g></svg>`;
}

function renderFreshMountainView(container, stats, tKey, vm, viewedData) {
  const progressPct = viewedData.overallProgress >= 1 ? 100 : Math.min(99,Math.round(viewedData.overallProgress * 100));

  container.innerHTML = `
    <section class="view progress-view">
      <div class="progress-desktop-top"><div class="progress-hero-slot"><div class="mountain-wrap immersive-hero">
        ${buildImmersiveMountainSvg(viewedData.overallProgress)}
        <header class="ridge-top"><b><svg viewBox="0 0 38 20" aria-hidden="true"><path d="M2 16Q9 12 15 5Q18 2 21 6L26 11 29 9 36 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg> Habit Mountain</b>${pickerButton("progress-month-picker","Выбрать месяц","month-select")}</header>
        <div class="immersive-copy">
          <h1 class="immersive-greeting"></h1>
          <div class="immersive-progress"><strong id="stat-progress-pct">${progressPct}%</strong><span>путь к вершине</span></div>
          <div class="immersive-status"><span class="world-caption"></span><span aria-hidden="true" class="immersive-separator">•</span><span id="immersive-days">${remainingMonthLabel(vm)}</span></div>
        </div>
        <div class="stats-row">${[[viewedData.monthPoints,"Очки","stat-points","laurel"],[viewedData.perfectDaysCount,"Идеальных дней","stat-streak","star"],[viewedData.series,"Дней подряд","stat-series","flame"]].map(([n,label,id,kind])=>`<div class="stat-pill">${ascentStatIcon(kind)}<div class="stat-value" id="${id}">${n}</div><div class="stat-label">${label}</div></div>`).join("")}</div>
      </div></div>
      <div class="progress-today"><div class="section-line"><h2 class="section-heading">Сегодня</h2><b id="today-count"></b></div><div class="daily-track" id="today-bar" role="progressbar" aria-label="Выполнение за сегодня" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><div id="pause-banner"></div>
      <div id="today-section">${stats.activeHabits.length ? todayListHtml(stats,tKey) : emptyTodayHtml(stats.historyHabits.length>0||getFlexHabits().length>0)}</div>
      </div></div>
      <div id="smart-flex-section"></div>
      <div class="progress-desktop-bottom"><div class="progress-calendar" id="progress-calendar-section">${progressCalendarHtml(viewedData.monthStats,vm.year,vm.month)}</div>
      <div id="progress-habits-summary-section">${renderAllHabitsMonthSummary(stats.historyPerHabit,vm.year,vm.month,flexContext(loadState()))}</div></div>
    </section>
  `;

  setMountainProgress(container.querySelector(".mountain-svg"), viewedData.overallProgress);
  wireTodayList(container, stats, tKey);
  wireProgressCalendar(container, stats, viewedData.monthStats);
  // Only wired here, on the screen's first mount (or a remount after
  // leaving and coming back) — unlike wireProgressCalendar/wireTodayList,
  // the header these buttons live in is never rebuilt by patchMountainView,
  // so the listeners attached here simply persist across every later patch.
  wireMonthNav(container);
  setPickerLabel(container.querySelector("#progress-month-picker"),monthLabel(vm.year,vm.month));
}

function displayStat(el,value,animate){
 const target=String(value);
 if(el.dataset.target===target)return;
 el.dataset.target=target;
 const suffix=target.endsWith("%")?"%":"";
 if(animate)animateNumber(el,parseInt(target,10),suffix);
 else animateNumber(el,parseInt(target,10),suffix,parseInt(target,10));
}

function patchMountainView(container, stats, tKey, vm, viewedData) {
  const progressPct = viewedData.overallProgress >= 1 ? 100 : Math.min(99,Math.round(viewedData.overallProgress * 100));

  const trigger=container.querySelector("#progress-month-picker");
  const sameMonth = trigger.querySelector(".date-picker-label").textContent === monthLabel(vm.year,vm.month);
  setPickerLabel(trigger,monthLabel(vm.year,vm.month));
  container.querySelector("#immersive-days").textContent=remainingMonthLabel(vm);
  for (const [id,value] of [["stat-points",viewedData.monthPoints],["stat-streak",viewedData.perfectDaysCount],["stat-series",viewedData.series],["stat-progress-pct",progressPct+"%"]]) {
    const el = container.querySelector("#"+id);
    displayStat(el, value, sameMonth);
  }
  const calendarSection = container.querySelector("#progress-calendar-section");
  const oldRings = new Map([...calendarSection.querySelectorAll(".calendar-day[data-date-key]")].map(day => [
    day.dataset.dateKey, day.querySelector(".calendar-day-ring-progress")?.getAttribute("stroke-dasharray") ?? null,
  ]));
  const nextCalendar = progressCalendarHtml(viewedData.monthStats, vm.year, vm.month);
  if (sameMonth) {
    const draft = document.createElement("template");
    draft.innerHTML = nextCalendar;
    const oldGrid = calendarSection.querySelector("#progress-cal-grid");
    const newGrid = draft.content.querySelector("#progress-cal-grid");
    if (oldGrid && newGrid && oldGrid.children.length === newGrid.children.length) {
      for (let i=0;i<oldGrid.children.length;i++) {
        const oldCell=oldGrid.children[i], newCell=newGrid.children[i];
        if(oldCell.outerHTML!==newCell.outerHTML) oldCell.replaceWith(newCell.cloneNode(true));
      }
      const oldReport=calendarSection.querySelector(".day-report"), newReport=draft.content.querySelector(".day-report");
      if(oldReport.outerHTML!==newReport.outerHTML) oldReport.replaceWith(newReport);
    } else calendarSection.innerHTML=nextCalendar;
  } else calendarSection.innerHTML=nextCalendar;
  if (sameMonth && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const day of calendarSection.querySelectorAll(".calendar-day[data-date-key]")) {
      const ring = day.querySelector(".calendar-day-ring-progress");
      const to = ring?.getAttribute("stroke-dasharray");
      const from = oldRings.has(day.dataset.dateKey) && to ?
        (oldRings.get(day.dataset.dateKey) ?? `0 ${to.split(" ")[1]}`) : null;
      if (ring && from && from !== to && ring.animate) {
        ring.animate([{strokeDasharray: from.split(" ").map(n => n + "px").join(" ")},
          {strokeDasharray: to.split(" ").map(n => n + "px").join(" ")}],
          {duration: 320, easing: "cubic-bezier(.2,.75,.25,1)"});
      }
    }
  }
  wireProgressCalendar(container, stats, viewedData.monthStats);

  const summary=container.querySelector("#progress-habits-summary-section");
  const draft=document.createElement("template");
  draft.innerHTML=renderAllHabitsMonthSummary(stats.historyPerHabit, vm.year, vm.month,flexContext(loadState()));
  const oldRows=summary.querySelectorAll(".month-habits-summary-row"), newRows=draft.content.querySelectorAll(".month-habits-summary-row");
  if(sameMonth && oldRows.length && oldRows.length===newRows.length &&
     [...oldRows].every((row,i)=>row.dataset.habitKey===newRows[i].dataset.habitKey)) {
    oldRows.forEach((row,i)=>{
      const fresh=newRows[i];
      for(const part of [".month-habits-summary-name",".month-habits-summary-value"]) {
        const target=row.querySelector(part), next=fresh.querySelector(part);
        if(target.textContent!==next.textContent) target.textContent=next.textContent;
      }
      const track=row.querySelector(".monthly-track"), newTrack=fresh.querySelector(".monthly-track");
      track.setAttribute("aria-valuenow",newTrack.getAttribute("aria-valuenow"));
      track.firstElementChild.style.transform=newTrack.firstElementChild.style.transform;
    });
  } else summary.replaceChildren(draft.content);

  const todaySection = container.querySelector("#today-section");
  const nextToday=stats.activeHabits.length===0?emptyTodayHtml(stats.historyHabits.length>0||getFlexHabits().length>0):todayListHtml(stats,tKey);
  const nextList=document.createElement("template"); nextList.innerHTML=nextToday;
  const oldItems=todaySection.querySelectorAll(".today-item"), newItems=nextList.content.querySelectorAll(".today-item");
  if(oldItems.length && oldItems.length===newItems.length &&
     [...oldItems].every((item,i)=>item.dataset.habitId===newItems[i].dataset.habitId && item.dataset.type===newItems[i].dataset.type)){
    oldItems.forEach((item,i)=>{
      const fresh=newItems[i];
      item.classList.toggle("is-done",fresh.classList.contains("is-done"));
      for(const part of [".today-item-name",".today-item-streak"]) {
        const target=item.querySelector(part), next=fresh.querySelector(part);
        if(target.textContent!==next.textContent) target.textContent=next.textContent;
      }
      const smart=item.querySelector(".smart-daily-slot"),nextSmart=fresh.querySelector(".smart-daily-slot");if(smart&&nextSmart&&smart.innerHTML!==nextSmart.innerHTML)smart.innerHTML=nextSmart.innerHTML;
      const btn=item.querySelector(".today-check"), nextBtn=fresh.querySelector(".today-check");
      if(btn.getAttribute("aria-pressed")!==nextBtn.getAttribute("aria-pressed")){
        btn.setAttribute("aria-pressed",nextBtn.getAttribute("aria-pressed"));btn.innerHTML=nextBtn.innerHTML;
        if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&btn.animate)btn.animate([{transform:"scale(.91)"},{transform:"scale(1.06)",offset:.55},{transform:"scale(1)"}],{duration:190,easing:"ease-out"});
        btn.classList.toggle("just-completed",nextBtn.classList.contains("just-completed"));
      }
      const input=item.querySelector("input"), nextInput=fresh.querySelector("input");
      if(input && (input!==document.activeElement || input.value===input.defaultValue || input.value===nextInput.value)){
        if(input.value!==nextInput.value)input.value=nextInput.value;
        input.defaultValue=nextInput.value;
      }
    });
  } else todaySection.replaceChildren(nextList.content);
  setMountainProgress(container.querySelector(".mountain-svg"), viewedData.overallProgress,{emphasize:sameMonth});
  wireTodayList(container, stats, tKey);
}

function wireProgressPicker(container,trigger){
  wireDatePicker(trigger,()=>({value:viewedMonth,maxYear:todayParts().year,maxMonth:todayParts(),onSelect:value=>{
    viewedMonth=value;renderMountainView(container);animateCalendarChange(container.querySelector("#progress-cal-grid"));
  }}));
}
function wireMonthNav(container) {
  wireProgressPicker(container,container.querySelector("#progress-month-picker"));
}

// Which day was last tapped in the calendar grid — plain module-level
// state, not threaded through render(), mirroring the bounce-animation
// diffing state further down this file (previouslyDoneToday etc.): it's
// UI-only and unrelated to the store, so it survives an unrelated
// store-triggered re-render (e.g. ticking a habit elsewhere) instead of
// resetting the selection highlight every time.
let selectedDateKey = null;

function dayState(result, day) {
  if(day>todayKey())return "Будущий день";
  if(result?.paused)return "Пауза";
  if(!result?.habitsCount)return "Нет плана";
  if(result.perfect)return "Идеальный день";
  if(result.counted)return "Зачтённый день";
  return result.completedCount>0?"Частично выполнен":"Не выполнен";
}
function dayReportHtml(report) {
  const date=new Date(report.dateKey+"T12:00:00").toLocaleDateString("ru",{day:"numeric",month:"long"});
  const state=dayState(report,report.dateKey);
  return `<div class="day-report-date"><span class="day-report-icon">${uiIcon("page")}</span><span><strong>${report.dateKey===todayKey()?"Сегодня · ":""}${date}</strong><small>${state}${report.dateKey>todayKey()||report.paused||!report.habitsCount?"":" · "+report.completedCount+" из "+report.habitsCount+" выполнено"}</small></span></div>${uiIcon("chevron")}`;
}
function progressCalendarHtml(monthStats, year, month) {
  const grid = buildMonthGrid(year, month);
  const report = monthStats.days.find(d => d.dateKey === selectedDateKey) ?? monthStats.days.find(d=>d.dateKey===todayKey()) ?? monthStats.days.at(-1);
  const weekdays = weekdayHeader();
  const dayResultByKey = new Map(monthStats.days.map((d) => [d.dateKey, d]));
  const flexibleById=new Map((loadState().flexHabits??[]).map(h=>[h.id,h]));
  const closed=!isCurrentMonth({year,month});

  return `
    <div class="section-line"><h2 class="section-heading">Календарь месяца</h2><div class="cal-nav"><button class="progress-month-nav-btn" data-dir="prev" aria-label="Предыдущий месяц">${iconChevronLeft()}</button>${pickerButton("progress-calendar-picker","Выбрать месяц календаря")}<button class="progress-month-nav-btn" data-dir="next" aria-label="Следующий месяц" ${closed?"":"disabled"}>${iconChevronRight()}</button></div></div>
    ${closed?`<div class="calendar-closed">${uiIcon("lock")} Закрытый месяц · только просмотр</div>`:""}
    <div class="calendar-weekdays">${weekdays.map((w, i) => `<span class="${i >= 5 ? "is-weekend" : ""}">${w}</span>`).join("")}</div>
    <div class="calendar-grid" id="progress-cal-grid">
      ${grid.map(cell => progressCellHtml(cell,dayResultByKey,flexibleById,closed)).join("")}
    </div>
    ${monthStats.provisional?'<p class="smart-disclaimer">Итог предварительный до закрытия гибких целей.</p>':monthStats.flexible&&monthStats.progress===1&&monthStats.rewardProgress<1?'<p class="smart-disclaimer">Маршрут пройден. Медаль требует подтверждения полного плана без сокращений.</p>':""}
    <div class="cal-key premium-cal-key"><span><i class="legend-perfect"></i> Идеальный</span><span><i class="legend-counted"></i> Зачтён</span><span><i class="legend-partial"></i> Частично</span><span><i class="legend-empty"></i> Нет</span><span><i class="legend-neutral"></i> Нет плана</span><span>${uiIcon("pause")} Пауза</span>${monthStats.flexible?'<span><b class="legend-deadline">Н / М</b> Дедлайн недели / месяца</span>':""}</div>
    <button class="day-report" data-date-key="${report.dateKey}">${dayReportHtml(report)}</button>
  `;
}
function progressCellHtml(cell, dayResultByKey, flexibleById, closed) {
  if (!cell) return `<div class="calendar-cell"></div>`;
  const result = dayResultByKey.get(cell.dateKey);
  const classes = ["calendar-day"];
  if (cell.isToday) classes.push("is-today");
  if (cell.isFuture) classes.push("is-future");
  else if(result?.paused)classes.push("is-paused");
  else if(!result?.habitsCount)classes.push("is-neutral");
  else if(result.perfect)classes.push("is-perfect","is-done");
  else if(result.counted)classes.push("is-counted","is-done");
  else if(result.completedCount>0)classes.push("is-partial");
  else classes.push("is-empty");
  if(closed)classes.push("is-closed");
  if(cell.dateKey===selectedDateKey)classes.push("is-selected");
  const pct=!cell.isFuture&&result?.habitsCount>0?result.completedCount/result.habitsCount:0;
  // Future/neutral/paused days do not imply an obligation or credit.
  const ring=!cell.isFuture&&!result?.paused&&result?.habitsCount>0?dayProgressRing(pct):"";
  const kinds=new Set((result?.deadlines??[]).map(r=>flexibleById.get(r.id)).filter(Boolean).map(h=>revisionAt(h,cell.dateKey)?.period));
  const kindLabel=[kinds.has("week")?"недели":"",kinds.has("month")?"месяца":""].filter(Boolean).join(" и ");
  const badge=[kinds.has("week")?"Н":"",kinds.has("month")?"М":""].filter(Boolean).join("·");
  if(badge)classes.push("has-deadline");
  const detail=!cell.isFuture&&!result?.paused&&result?.habitsCount>0?", "+result.completedCount+" из "+result.habitsCount+" выполнено":"";
  return `<div class="calendar-cell">
    <button type="button" class="${classes.join(" ")}" data-date-key="${cell.dateKey}" aria-pressed="${cell.dateKey===selectedDateKey}" aria-label="${cell.day}: ${dayState(result,cell.dateKey)}${detail}${badge?", дедлайн "+kindLabel:""}${closed?", закрытый месяц":""}">
      ${ring}<span class="calendar-day-value">${cell.day}</span>${result?.paused?uiIcon("pause","calendar-pause"):badge?`<span class="calendar-deadline" aria-hidden="true">${badge}</span>`:""}
    </button></div>`;
}
function wireProgressCalendar(container, stats, monthStats) {
  const trigger=container.querySelector("#progress-calendar-picker");
  setPickerLabel(trigger,monthLabel(viewedMonth.year,viewedMonth.month));wireProgressPicker(container,trigger);
  container.querySelectorAll(".progress-month-nav-btn").forEach(button => button.onclick = () => {
    viewedMonth = button.dataset.dir === "prev" ? prevMonth(viewedMonth) : nextMonth(viewedMonth);
    renderMountainView(container);animateCalendarChange(container.querySelector("#progress-cal-grid"));
  });
  const report=container.querySelector(".day-report");
  report.onclick=()=>openDaySummary(report.dataset.dateKey,stats.historyPerHabit,monthStats.days.find(d=>d.dateKey===report.dataset.dateKey));
  container.querySelectorAll("#progress-cal-grid .calendar-day").forEach(btn=>{
    btn.onclick=()=>{
      selectedDateKey=btn.dataset.dateKey;
      container.querySelectorAll("#progress-cal-grid .calendar-day.is-selected").forEach(el=>{el.classList.remove("is-selected");el.setAttribute("aria-pressed","false");});
      btn.classList.add("is-selected");btn.setAttribute("aria-pressed","true");
      const day=monthStats.days.find(d=>d.dateKey===selectedDateKey);
      if(day){report.dataset.dateKey=day.dateKey;report.innerHTML=dayReportHtml(day);}
      openDaySummary(selectedDateKey,stats.historyPerHabit,day);
    };
  });
}

function emptyTodayHtml(hasHistory) {
  return `
    <div class="empty-state card">
      <span class="empty-symbol">${uiIcon("mountain")}</span>
      <p>${getFlexHabits().length?"Нет ежедневных привычек. Гибкие цели отображаются ниже отдельно.":hasHistory
        ? "Сегодня нет активных привычек. Управляйте ими на вкладке «Привычки»."
        : "Пока нет привычек. Добавьте первую на вкладке «Привычки», чтобы начать восхождение."}</p>
    </div>`;
}

// Diffing state for the "just marked done" bounce animation (see
// check-pop in components.css). Rebuilt as a plain module-level variable
// rather than something threaded through render() — the today list is
// always keyed by the current day (tKey), so a change of day is itself
// the signal to drop any stale history and not bounce anything on the
// first render of a new day.
let previouslyDoneToday = null;
let previouslyDoneForKey = null;
// A single user action (e.g. tapping a checkbox) can trigger more than one
// subscribe(render) pass in the very same tick — e.g. marking a habit done
// can also unlock an achievement, which persists state again and fires a
// second notification. If the baseline were updated synchronously inside
// this function, that second pass would see the first pass's own freshly-
// applied change as "already old" and render without the bounce class,
// clobbering the DOM the first pass just produced. So the baseline is only
// committed once the current synchronous batch of renders has fully
// drained (queueMicrotask), and every call within that batch diffs against
// the same pre-batch snapshot.
let pendingDoneIds = null;
let baselineUpdateQueued = false;

function todayListHtml(stats, tKey) {
  if (previouslyDoneForKey !== tKey) {
    previouslyDoneToday = null;
    previouslyDoneForKey = tKey;
  }

  const currentDoneIds = new Set();
  stats.perHabit.forEach(({ habit, entries }) => {
    if (isDayComplete(habit, entries[tKey])) currentDoneIds.add(habit.id);
  });
  const justCompleted = new Set([...currentDoneIds].filter((id) => previouslyDoneToday && !previouslyDoneToday.has(id)));

  pendingDoneIds = currentDoneIds;
  const keyAtSchedule = tKey;
  if (!baselineUpdateQueued) {
    baselineUpdateQueued = true;
    queueMicrotask(() => {
      baselineUpdateQueued = false;
      if (previouslyDoneForKey === keyAtSchedule) previouslyDoneToday = pendingDoneIds;
    });
  }

  const items = stats.perHabit
    .map(({ habit, entries, currentStreak }) => {
      const value = entries[tKey];
      const done = isDayComplete(habit, value);
      const checkClass = `today-check${justCompleted.has(habit.id) ? " just-completed" : ""}`;
      const avatar = todayAvatarIcon(habit);
      if (habit.type === "boolean") {
        return `
          <li class="today-item ${done ? "is-done" : ""}" data-habit-id="${habit.id}" data-type="boolean">
            ${avatar}
            <div class="today-item-body">
              <div class="today-item-name">${escapeHtml(habit.name)}</div>
              <div class="today-item-streak">${currentStreak > 0 ? `${currentStreak} дн. подряд` : "Отметьте сегодня"}</div>
            </div>
            <button type="button" class="${checkClass}" data-action="toggle" aria-label="Отметить привычку" aria-pressed="${done}">${done ? uiIcon("check") : ""}</button>
          </li>`;
      }
      return `
        <li class="today-item ${done ? "is-done" : ""}" data-habit-id="${habit.id}" data-type="numeric">
          ${avatar}
          <div class="today-item-body">
            <div class="today-item-name">${escapeHtml(habit.name)}</div>
            <div class="today-item-streak">${currentStreak > 0 ? `${currentStreak} дн. подряд` : habit.unit || "Введите число"}</div><div class="smart-daily-slot">${habit.goalKind?dailyLocalProgress(habit,value,tKey):""}</div>
          </div>
          <input class="today-item-input" type="number" min="0" inputmode="numeric" aria-label="Значение привычки" data-action="number" value="${value == null ? "" : getNumericTotal(value)}" placeholder="0" />
          <button type="button" class="${checkClass}" data-action="toggle" aria-label="Изменить отметку" aria-pressed="${done}">${done ? uiIcon("check") : ""}</button>
        </li>`;
    })
    .join("");

  return `<ul class="today-list">${items}</ul>`;
}

function wireTodayList(container, stats, tKey) {
  const pause = pauseStatus(tKey);
  const day=stats.currentMonthStats.days.find(d=>d.dateKey===tKey);
  const doneCount=stats.currentMonthStats.flexible?(day?.completedCount??0):pause.pausedToday?0:stats.perHabit.filter(({habit,entries})=>isDayComplete(habit,entries[tKey])).length, planned=stats.currentMonthStats.flexible?(day?.habitsCount??0):stats.activeHabits.length;
  container.querySelector("#today-count").textContent = pause.pausedToday ? "Пауза" : doneCount+" из "+planned;
  const bar=container.querySelector("#today-bar");
  const pct = 100*doneCount/Math.max(1,planned);
  bar.setAttribute("aria-valuenow",String(pct));
  bar.firstElementChild.style.transform = "scaleX("+pct/100+")";
  const banner = container.querySelector("#pause-banner");
  banner.innerHTML = pause.active ? '<div class="pause-banner">'+uiIcon("pause")+'<div><strong>Привычки на паузе</strong><small>'+ (pause.pausedToday ? 'Сегодня отдых. Серии и отметки сохранены.' : 'Пауза начнёт исключать дни с завтра.')+'</small></div><a href="#/settings">Настройки</a></div>' : "";
  container.querySelectorAll("#today-section button, #today-section input").forEach(el=>el.disabled=pause.pausedToday);
  container.querySelectorAll(".today-item").forEach((item) => {
    const habitId = item.dataset.habitId;
    const type = item.dataset.type;

    if (type === "boolean") {
      item.querySelector('[data-action="toggle"]').onclick = () => {
        const currentlyDone = item.classList.contains("is-done");
        if(setEntry(habitId,tKey,!currentlyDone)&&!currentlyDone)completionHaptic();
      };
    } else {
      const input = item.querySelector('[data-action="number"]');
      item.querySelector('[data-action="toggle"]').onclick = () => {
        if (item.classList.contains("is-done")) setEntry(habitId, tKey, null);
        else input.focus();
      };
      const commit = () => {
        const raw = input.value.trim();
        if (raw === input.defaultValue || !input.isConnected) return;
        if (raw === "") {
          setEntry(habitId, tKey, null);
          return;
        }
        const num = Number(raw);
        if (!Number.isNaN(num) && num >= 0) {const wasDone=item.classList.contains("is-done");if(setEntry(habitId,tKey,num)&&!wasDone&&num>0)completionHaptic();}
      };
      input.onchange=commit;
      input.onblur=commit;
      input.onkeydown=(e) => {
        if (e.key === "Enter") {
          input.blur();
        }
      };
    }
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
