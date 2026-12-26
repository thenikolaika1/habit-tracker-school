import {getFlexHabits,getFlexHabit,addFlexHabit,updateFlexHabit,completeFlexHabit,resumeFlexHabit,archiveFlexHabit,deleteFlexHabit} from "../state/flexibleHabits.js";
import {flexCardHtml,wireFlexCards,dailyLocalProgress} from "../components/flexibleCards.js";
import {validateGoal,dailyGoalAt,dailyGoalRevision,PERIODS,periodForDay} from "../logic/flexibleGoals.js";
import {convertGoal} from "../state/goalTransitions.js";
import { completionHaptic } from "../components/motion.js";
import { natureHeader } from "../components/natureHeader.js";
import { uiIcon } from "../uiIcons.js";
import { getHabits, addHabit, updateHabit, archiveHabit, completeHabit, deleteHabit, resumeHabit } from "../state/habits.js";
import { getAppStats } from "../state/derive.js";
import { ACHIEVEMENTS } from "../logic/achievements.js";
import { CHALLENGE_POOL } from "../logic/challenges.js";
import { pauseStatus } from "../state/pause.js";
import { setEntry, getEntriesForHabit } from "../state/entries.js";
import { computeHabitStats } from "../logic/points.js";
import { computeCurrentStreak } from "../logic/streaks.js";
import { openModal, openConfirm } from "../components/modal.js";
import { UNITS, UNIT_ICONS } from "../logic/units.js";
import { loadState } from "../state/storage.js";
import { iconEdit, todayAvatarIcon, statusRing, heroIllustrationForHabit, wirePhotoFallback, iconSearch } from "../illustrations.js";
import { isDayComplete, getNumericTotal } from "../logic/completion.js";
import { completedOn, todayKey } from "../logic/dateUtils.js";

import { showToast } from "../components/toast.js";

const POPULAR_HABITS = [
  { name: "Пить воду", type: "boolean", icon: "💧", color: "#3a7bd5" },
  { name: "Читать", type: "boolean", icon: "📚", color: "#7a5cd6" },
  { name: "Медитация", type: "boolean", icon: "🧘", color: "#2aa7a0" },
  { name: "Отжимания", type: "numeric", icon: "💪", color: "#c94f4f", unit: "раз" },
  { name: "Сон 8 часов", type: "boolean", icon: "🛌", color: "#2f9e6e" },
  { name: "Прогулка", type: "numeric", icon: "🏃", color: "#d9822b", unit: "км" },
];

const expanded = new Set();
export function renderHabitsView(container) {
  const {newlyUnlocked,newlyCompletedChallenges}=getAppStats();
  if(newlyCompletedChallenges.length)showToast("Испытание пройдено: "+CHALLENGE_POOL.find(c=>c.id===newlyCompletedChallenges[0])?.title,"medal");
  else if(newlyUnlocked.length)showToast("Новое достижение: "+ACHIEVEMENTS.find(a=>a.id===newlyUnlocked[0])?.title,"medal");
  const search = container.querySelector("#habit-search")?.value ?? "";
  const pause = pauseStatus();
  const completedOpen = container.querySelector(".completed-habits")?.open;
  const allHabits = [...getHabits({ includeCompleted: true }),...getFlexHabits({includeCompleted:true})];
  const habits = allHabits.filter((habit) => !completedOn(habit));
  const finished = allHabits.filter(completedOn).sort((a, b) => completedOn(b).localeCompare(completedOn(a)));

  container.innerHTML = `
    <section class="view habits-view">
      ${natureHeader("Привычки")}
      <div class="habits-layout"><div class="habits-primary"><div class="habits-toolbar">

      <div class="field habit-search-field">
        ${iconSearch()}
        <input type="search" id="habit-search" aria-label="Найти привычку" placeholder="Найти привычку" />
      </div><button type="button" class="fab" id="add-habit-fab" aria-label="Добавить привычку">${uiIcon("plus")}<span class="desktop-add-label">Добавить привычку</span></button></div>

      ${pause.active ? '<div class="pause-banner">'+uiIcon("pause")+'<div><strong>Глобальная пауза</strong><small>Серии сохранены</small></div><a href="#/settings">Настройки</a></div>' : ""}
      <div id="habits-list-section">${habits.length === 0 ? emptyStateHtml(finished.length > 0) : habitsListHtml(habits)}</div>

      ${finished.length > 0 ? completedHabitsHtml(finished, completedOpen) : ""}

      </div><aside class="habits-suggestions" aria-labelledby="popular-heading"><h2 id="popular-heading" class="section-heading">Популярные привычки</h2>
      <div class="popular-habits-row">${popularHabitsHtml()}</div></aside></div>
    </section>
  `;

  wireHabitsList(container);
  container.querySelectorAll("[data-resume-habit]").forEach((button, index) => {
    button.addEventListener("click", () => {
      if (!(getFlexHabit(finished[index].id)?resumeFlexHabit(finished[index].id):resumeHabit(finished[index].id))) showToast("Не удалось возобновить привычку");
    });
  });
  wirePhotoFallback(container);

  container.querySelector("#habit-search").addEventListener("input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    const filtered = query ? habits.filter((h) => h.name.toLowerCase().includes(query)) : habits;
    const listSection = container.querySelector("#habits-list-section");
    listSection.innerHTML =
      filtered.length === 0
        ? query
          ? `<div class="empty-state card"><p>Ничего не нашлось по запросу «${escapeHtml(e.target.value.trim())}».</p></div>`
          : emptyStateHtml(finished.length > 0)
        : habitsListHtml(filtered);
    wireHabitsList(container);
    wirePhotoFallback(listSection);
  });

  container.querySelectorAll(".popular-habit-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = POPULAR_HABITS[Number(btn.dataset.index)];
      addHabit(preset);
    });
  });

  if (search) { const input=container.querySelector("#habit-search"); input.value=search; input.dispatchEvent(new Event("input")); }
  container.querySelector("#add-habit-fab").addEventListener("click", () => openAddHabitModal());
}

function completedHabitsHtml(habits, open) {
  return `
    <details class="card completed-habits"${open ? " open" : ""}>
      <summary>Завершённые привычки <span class="completed-habits-count">${habits.length}</span></summary>
      <ul class="completed-habits-list">
        ${habits.map((habit) => {
          const [year, month, day] = completedOn(habit).split("-");
          return `
            <li class="completed-habit-row">
              <div class="settings-row-label">
                <a class="completed-habit-link" href="#/habits/${encodeURIComponent(habit.id)}">${escapeHtml(habit.name)}</a>
                <div class="settings-row-desc">Завершена ${day}.${month}.${year}</div>
              </div>
              <button type="button" class="btn" data-resume-habit>Продолжить</button>
            </li>`;
        }).join("")}
      </ul>
    </details>`;
}

function wireHabitsList(container) {
  wireFlexCards(container,openEditHabitModal);
  container.querySelectorAll(".habit-card").forEach(card=>{
    const id=card.dataset.habitId;
    const toggle=card.querySelector(".habit-expand");
    const panel=card.querySelector(".habit-expand-panel");
    const setOpen=()=> {
      const open=!expanded.has(id);
      if(open) expanded.add(id); else expanded.delete(id);
      card.classList.toggle("is-expanded",open);
      toggle.setAttribute("aria-expanded",String(open));
      panel.inert=!open;
      panel.setAttribute("aria-hidden",String(!open));
    };
    toggle.onclick=setOpen;
    card.onclick=e=>{if(!e.target.closest("button,a,input,.habit-expand-panel")) setOpen();};
    card.querySelector("[data-action='edit']").onclick=()=>openEditHabitModal(id);
    const mark=card.querySelector("[data-action='mark']");
    if(mark) mark.onclick=()=>{const done=mark.getAttribute("aria-pressed")!=="true";if(setEntry(id,todayKey(),done)){
      if(done)completionHaptic();
      const updated=[...container.querySelectorAll(".habit-card")].find(el=>el.dataset.habitId===id)?.querySelector("[data-action='mark']");
      if(updated&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&updated.animate)updated.animate([{transform:"scale(.88)"},{transform:"scale(1.08)",offset:.55},{transform:"scale(1)"}],{duration:210,easing:"ease-out"});
    }};
  });
}

function emptyStateHtml(hasCompleted) {
  return `
    <div class="empty-state card">
      <span class="empty-symbol">${uiIcon("mountain")}</span>
      <p>${hasCompleted
        ? "Активных привычек нет. Добавьте новую или продолжите завершённую."
        : "Привычек пока нет. Нажмите «+», чтобы добавить первую — простую (галочка) или числовую."}</p>
    </div>`;
}

function popularHabitsHtml() {
  return POPULAR_HABITS.map(
    (p, i) => `
      <button type="button" class="popular-habit-card" data-index="${i}">
        ${heroIllustrationForHabit(p)}
        <span class="popular-habit-card-plus" aria-hidden="true">${uiIcon("plus")}</span>
        <span class="popular-habit-card-scrim">
          <span class="popular-habit-card-name">${escapeHtml(p.name)}</span>
        </span>
      </button>`
  ).join("");
}

function habitsListHtml(habits) {
  const tKey = todayKey();
  const items = habits
    .map((habit) => {
      if(habit.revisions)return "<li>"+flexCardHtml(habit,{edit:true})+"</li>";
      const entries = getEntriesForHabit(habit.id);
      const streak = computeCurrentStreak(habit, entries);
      const dailyGoal=dailyGoalAt(habit,tKey);
      const actual=habit.type==="numeric"?getNumericTotal(entries[tKey]):0;
      const meta = habit.type==="numeric" ? (dailyGoal.target ? escapeHtml(String(actual))+" / "+escapeHtml(String(dailyGoal.target))+" "+escapeHtml(dailyGoal.unit||"")+" · день" : escapeHtml(String(actual))+" "+escapeHtml(habit.unit||"")+" · день") : "Ежедневная · отметка";
      const doneToday = isDayComplete(habit, entries[tKey]);
      const open=expanded.has(habit.id);
      const stats=computeHabitStats(habit,entries);
      const paused=pauseStatus().pausedToday;
      return `
        <li>
          <div class="habit-card media-card compact-habit ${doneToday?"is-done":""} ${open?"is-expanded":""}" data-habit-id="${escapeHtml(habit.id)}">
            <div class="habit-compact-head">
              ${todayAvatarIcon(habit)}
              <button type="button" class="habit-expand" aria-expanded="${open}"><span><strong>${escapeHtml(habit.name)}</strong><small>${meta}${streak ? " · "+streak+" дн." : ""}</small></span>${uiIcon("down")}</button>
              ${habit.type==="boolean" ? '<button type="button" class="habit-mark today-check" data-action="mark" aria-label="Отметить привычку" aria-pressed="'+doneToday+'" '+(paused?"disabled":"")+'>'+ (doneToday?uiIcon("check"):"")+'</button>' : '<span class="habit-mark" aria-label="'+(doneToday?"Выполнена сегодня":"Сегодня ещё не выполнена")+'">'+statusRing({state:doneToday?"done":"empty",size:26})+'</span>'}
              <button type="button" class="media-card-icon-btn" data-action="edit" aria-label="Изменить привычку">${iconEdit()}</button>
            </div>
            <div class="habit-expand-panel" ${open?"":"inert"} aria-hidden="${!open}"><div class="habit-expand-inner">
              <div class="habit-card-photo" aria-hidden="true">${heroIllustrationForHabit(habit)}</div>
              ${habit.description?'<p class="habit-note-inline">'+escapeHtml(habit.description)+'</p>':""}
              ${habit.goalKind?dailyLocalProgress(habit,entries[tKey],tKey):""}
              <div class="habit-expanded-stats"><div><b>${streak}</b><small>Серия</small></div><div><b>${stats.completedDays}</b><small>Отметок</small></div><div><b>${stats.totalPoints}</b><small>Очков</small></div></div>
              <a class="habit-detail-link btn" href="#/habits/${encodeURIComponent(habit.id)}">Календарь и отметки ${uiIcon("chevron")}</a>
            </div></div>
          </div>
        </li>`;
    })
    .join("");
  return `<ul class="habit-list">${items}</ul>`;
}

function configOf(habit){
  return habit?.revisions?periodForDay(habit,todayKey())?.goal??habit.revisions.at(-1):habit?dailyGoalAt(habit):{period:"day",kind:"count",target:1,unit:"раз"};
}
function habitFormHtml(habit) {
  const g=configOf(habit),defaultUnit=loadState().meta.settings.defaultUnit;
  const unit=g.kind==="value"?(g.unit||defaultUnit):defaultUnit;
  return `<form id="habit-form" class="smart-form">
      <div class="field"><label for="habit-name">Название</label><input type="text" id="habit-name" required maxlength="60" value="${habit ? escapeHtml(habit.name) : ""}" placeholder="Например, Английский" /></div>
      <div class="field"><label>Период цели</label><div class="segmented smart-period-tabs" id="habit-period">${[["day","День"],["week","Неделя"],["month","Месяц"]].map(([value,label])=>`<button type="button" data-value="${value}" class="${g.period===value?"is-active":""}">${label}</button>`).join("")}</div></div>
      <div class="field"><label>Тип цели</label><div class="segmented" id="habit-type"><button type="button" data-value="boolean" class="${g.kind==="count"?"is-active":""}">${uiIcon("check")} Выполнения</button><button type="button" data-value="numeric" class="${g.kind==="value"?"is-active":""}">${uiIcon("hash")} Значение</button></div></div>
      <div class="field"><label for="habit-target">Целевое значение</label><input id="habit-target" type="number" min="0.000001" max="1000000000" step="any" inputmode="decimal" value="${g.target??""}" placeholder="Например, 3"></div>
      <div class="field smart-unit-field" id="habit-unit-field"><label for="habit-unit-text">Единица измерения</label><input type="text" id="habit-unit-text" maxlength="30" value="${escapeHtml(unit)}" placeholder="Например, мин"><details class="smart-unit-options"><summary>Популярные единицы</summary><div class="unit-picker" id="habit-unit-picker">${UNITS.map(u=>`<button type="button" class="unit-picker-item ${u===unit?"is-active":""}" data-value="${u}"><span class="unit-picker-item-icon">${UNIT_ICONS[u]||""}</span>${u}</button>`).join("")}</div></details></div>
      <div class="smart-preview"><small>ТВОЯ ЦЕЛЬ</small><strong id="habit-goal-preview"></strong><span id="habit-goal-note"></span>${habit?.revisions?.at(-1)?.effectiveOn>todayKey()?'<span>Запланированное изменение с '+habit.revisions.at(-1).effectiveOn+'</span>':""}</div>
      <div class="field"><label for="habit-description">Описание</label><textarea id="habit-description" maxlength="300" placeholder="Добавьте описание (необязательно)">${habit?.description?escapeHtml(habit.description):""}</textarea></div>
      <p id="habit-goal-error" role="status"></p><div class="modal-actions"><button type="submit" class="btn btn-primary btn-block">${habit?"Сохранить":"Добавить привычку"}</button></div>
      ${habit?`<div class="modal-actions"><button type="button" id="habit-complete" class="btn btn-block">Завершить привычку</button></div><div class="modal-actions"><button type="button" id="habit-archive" class="btn btn-block">Архивировать</button><button type="button" id="habit-delete" class="btn btn-danger btn-block">Удалить</button></div>`:""}</form>`;
}
function wireHabitForm(sheet,close,{habit}={}){
  const original=configOf(habit),isFlex=Boolean(habit?.revisions);
  let period=original.period,kind=original.kind;
  const q=sel=>sheet.querySelector(sel),target=q("#habit-target"),unit=q("#habit-unit-text"),error=q("#habit-goal-error");
  function input(){return {name:q("#habit-name").value.trim(),description:q("#habit-description").value.trim(),period,kind,target:target.value,unit:kind==="count"?"раз":unit.value.trim()};}
  function update(){
    const data=input();
    target.step=kind==="count"?"1":"any";target.min=kind==="count"?"1":"0.000001";target.inputMode=kind==="count"?"numeric":"decimal";
    // Legacy daily numeric habits may retain their original target-less mode.
    const optional=habit&&!isFlex&&period==="day"&&kind==="value"&&habit.type==="numeric"&&original.target===null;
    target.required=!optional;
    q("#habit-unit-field").hidden=kind!=="value";
    q("#habit-goal-preview").textContent=(data.name||"Привычка")+" · "+(data.target||"без числа")+" "+(kind==="count"?"раз":data.unit||"ед.")+" за "+PERIODS[period];
    q("#habit-goal-note").textContent=period==="day"?(habit&&!isFlex?"Изменение дневного целевого значения действует с завтра. Правила горы остаются прежними.":"Ежедневная цель. Прежние правила горы остаются прежними."):(isFlex?"Число меняется сразу, результаты сохраняются. Период, тип и единица меняются со следующего периода.":"Отмечай итог каждого дня. Цель суммируется за период и учитывается в восхождении.");
  }
  for(const [group,select] of [["#habit-period",v=>{period=v;}],["#habit-type",v=>{kind=v==="boolean"?"count":"value";if(kind==="count"&&!Number.isInteger(Number(target.value)))target.value="1";}]]){
   q(group).querySelectorAll("button").forEach(b=>b.onclick=()=>{select(b.dataset.value);q(group).querySelectorAll("button").forEach(x=>{x.classList.toggle("is-active",x===b);x.setAttribute("aria-pressed",String(x===b));});update();});
   q(group).querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.classList.contains("is-active"))));
  }
  q("#habit-unit-picker").querySelectorAll("button").forEach(b=>b.onclick=()=>{unit.value=b.dataset.value;q("#habit-unit-picker").querySelectorAll("button").forEach(x=>x.classList.toggle("is-active",x===b));update();});
  [target,unit,q("#habit-name")].forEach(el=>el.addEventListener("input",update));update();
  q("#habit-form").onsubmit=e=>{
   e.preventDefault();const data=input(),optional=habit&&!isFlex&&period==="day"&&kind==="value"&&habit.type==="numeric"&&original.target===null&&!data.target;
   const g=validateGoal(data);if(!data.name||(!g&&!optional)){error.textContent="Укажи положительную цель и единицу. Для выполнений — целое число.";return;}
   const type=kind==="count"&&Number(data.target)===1?"boolean":"numeric";
   const payload={...data,...g,name:data.name,description:data.description,type,goalKind:kind};
   function fail(){error.textContent="Не удалось сохранить. Проверь данные и свободное место.";}
   if(!habit){const result=period==="day"?addHabit(payload,{requirePersistence:true}):addFlexHabit(payload);if(!result){fail();return;}close();return;}
   const crosses=(isFlex&&period==="day")||(!isFlex&&period!=="day");
   const dailyKindChange=!isFlex&&period==="day"&&!optional&&(type!==habit.type||kind!==original.kind||(type==="numeric"&&String(g.unit)!==String(original.unit)));
   if(crosses||dailyKindChange){
    openConfirm({title:"Начать новую версию привычки?",message:"Прежняя версия будет завершена сегодня, все её отметки и цели останутся в истории. Новая начнётся отдельно. Уже начатая гибкая цель учитывается до дедлайна.",confirmLabel:"Создать новую версию",onConfirm:()=>{if(!convertGoal(habit.id,payload))showToast("Не удалось создать новую версию");}});return;
   }
   if(isFlex){
    if(g.period===original.period&&g.kind===original.kind&&g.unit===original.unit&&g.target<original.target){
      openConfirm({title:"Уменьшить цель?",message:"Прогресс будет пересчитан сразу. Уже внесённые результаты сохранятся. Для бонуса и медали потребуется выполнить максимальную цель этого периода.",confirmLabel:"Изменить цель",onConfirm:()=>{if(!updateFlexHabit(habit.id,payload))showToast("Не удалось сохранить цель");}});return;
    }
    if(!updateFlexHabit(habit.id,payload)){fail();return;}
   }
   else {
    const patch={name:data.name,description:data.description};
    if(g){patch.goalKind=kind;patch.goalHistory=dailyGoalRevision(habit,g);}
    if(!updateHabit(habit.id,patch)){fail();return;}
   }
   close();
  };
  if(habit){
   q("#habit-complete").onclick=()=>openConfirm({title:"Завершить привычку?",message:`История «${escapeHtml(habit.name)}» сохранится. Её можно продолжить позже.`,confirmLabel:"Завершить привычку",onConfirm:()=>{if(!(isFlex?completeFlexHabit(habit.id):completeHabit(habit.id)))showToast("Не удалось завершить привычку");}});
   q("#habit-archive").onclick=()=>{isFlex?archiveFlexHabit(habit.id):archiveHabit(habit.id);close();};
   q("#habit-delete").onclick=()=>openConfirm({title:"Удалить привычку?",message:`Привычка «${escapeHtml(habit.name)}» исчезнет из активных списков, но история останется. Восстановление доступно в настройках.`,confirmLabel:"Удалить",danger:true,onConfirm:()=>{isFlex?deleteFlexHabit(habit.id):deleteHabit(habit.id);}});
  }
}
export function openAddHabitModal() {
  openModal({
    title: "Новая привычка",
    bodyHtml: habitFormHtml(null),
    onMount: (sheet, close) => wireHabitForm(sheet, close, {}),
  });
}

function openEditHabitModal(habitId) {
  const habits = getHabits({ includeArchived: true });
  const habit = getFlexHabit(habitId)||habits.find((h) => h.id === habitId);
  if (!habit) return;
  openModal({
    title: "Изменить привычку",
    bodyHtml: habitFormHtml(habit),
    onMount: (sheet, close) => wireHabitForm(sheet, close, { habit }),
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
