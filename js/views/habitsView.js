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
import { isDayComplete } from "../logic/completion.js";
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
  const allHabits = getHabits({ includeCompleted: true });
  const habits = allHabits.filter((habit) => !completedOn(habit));
  const finished = allHabits.filter(completedOn).sort((a, b) => completedOn(b).localeCompare(completedOn(a)));

  container.innerHTML = `
    <section class="view">
      ${natureHeader("Привычки")}

      <div class="field habit-search-field">
        ${iconSearch()}
        <input type="search" id="habit-search" aria-label="Найти привычку" placeholder="Найти привычку" />
      </div>

      ${pause.active ? '<div class="pause-banner">'+uiIcon("pause")+'<div><strong>Глобальная пауза</strong><small>Серии сохранены</small></div><a href="#/settings">Настройки</a></div>' : ""}
      <div id="habits-list-section">${habits.length === 0 ? emptyStateHtml(finished.length > 0) : habitsListHtml(habits)}</div>

      ${finished.length > 0 ? completedHabitsHtml(finished, completedOpen) : ""}

      <h3 class="section-heading">Популярные привычки</h3>
      <div class="popular-habits-row">${popularHabitsHtml()}</div>
    </section>
    <button type="button" class="fab" id="add-habit-fab" aria-label="Добавить привычку">${uiIcon("plus")}</button>
  `;

  wireHabitsList(container);
  container.querySelectorAll("[data-resume-habit]").forEach((button, index) => {
    button.addEventListener("click", () => {
      if (!resumeHabit(finished[index].id)) showToast("Не удалось возобновить привычку");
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
    if(mark) mark.onclick=()=>{const done=mark.getAttribute("aria-pressed")!=="true";if(setEntry(id,todayKey(),done)&&done)completionHaptic();};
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
      const entries = getEntriesForHabit(habit.id);
      const streak = computeCurrentStreak(habit, entries);
      const meta = habit.type==="numeric" ? (habit.target ? escapeHtml(String(habit.target))+" "+escapeHtml(habit.unit||"")+" / день" : "Числовая · "+escapeHtml(habit.unit||"")) : "Каждый день";
      const doneToday = isDayComplete(habit, entries[tKey]);
      const open=expanded.has(habit.id);
      const stats=computeHabitStats(habit,entries);
      const paused=pauseStatus().pausedToday;
      return `
        <li>
          <div class="habit-card media-card compact-habit ${open?"is-expanded":""}" data-habit-id="${escapeHtml(habit.id)}">
            <div class="habit-compact-head">
              ${todayAvatarIcon(habit)}
              <button type="button" class="habit-expand" aria-expanded="${open}"><span><strong>${escapeHtml(habit.name)}</strong><small>${meta}${streak ? " · "+streak+" дн." : ""}</small></span>${uiIcon("down")}</button>
              ${habit.type==="boolean" ? '<button type="button" class="habit-mark today-check" data-action="mark" aria-label="Отметить привычку" aria-pressed="'+doneToday+'" '+(paused?"disabled":"")+'>'+ (doneToday?uiIcon("check"):"")+'</button>' : '<span class="habit-mark" aria-label="'+(doneToday?"Выполнена сегодня":"Сегодня ещё не выполнена")+'">'+statusRing({state:doneToday?"done":"empty",size:26})+'</span>'}
              <button type="button" class="media-card-icon-btn" data-action="edit" aria-label="Изменить привычку">${iconEdit()}</button>
            </div>
            <div class="habit-expand-panel" ${open?"":"inert"} aria-hidden="${!open}"><div class="habit-expand-inner">
              <div class="habit-card-photo" aria-hidden="true">${heroIllustrationForHabit(habit)}</div>
              ${habit.description?'<p class="habit-note-inline">'+escapeHtml(habit.description)+'</p>':""}
              <div class="habit-expanded-stats"><div><b>${streak}</b><small>Серия</small></div><div><b>${stats.completedDays}</b><small>Отметок</small></div><div><b>${stats.totalPoints}</b><small>Очков</small></div></div>
              <a class="habit-detail-link btn" href="#/habits/${encodeURIComponent(habit.id)}">Календарь и отметки ${uiIcon("chevron")}</a>
            </div></div>
          </div>
        </li>`;
    })
    .join("");
  return `<ul class="habit-list">${items}</ul>`;
}

function habitFormHtml(habit) {
  const type = habit?.type || "boolean";
  const defaultUnit = loadState().meta.settings.defaultUnit;
  const unit = habit?.unit || defaultUnit;

  return `
    <form id="habit-form">
      <div class="field">
        <label for="habit-name">Название</label>
        <input type="text" id="habit-name" required maxlength="60" value="${habit ? escapeHtml(habit.name) : ""}" placeholder="Например, Отжимания" />
      </div>

      <div class="field">
        <label>Тип привычки</label>
        <div class="segmented" id="habit-type">
          <button type="button" data-value="boolean" class="${type === "boolean" ? "is-active" : ""}">${uiIcon("check")} Простая</button>
          <button type="button" data-value="numeric" class="${type === "numeric" ? "is-active" : ""}">${uiIcon("hash")} Числовая</button>
        </div>
      </div>
      <div class="field" id="habit-unit-field" style="display:${type === "numeric" ? "block" : "none"}">
        <label>Единица измерения</label>
        <div class="unit-picker" id="habit-unit-picker">
          ${UNITS.map((u) => `<button type="button" class="unit-picker-item ${u === unit ? "is-active" : ""}" data-value="${u}"><span class="unit-picker-item-icon">${UNIT_ICONS[u] || ""}</span>${u}</button>`).join("")}
        </div>
      </div>
      <div class="field">
        <label for="habit-description">Описание</label>
        <textarea id="habit-description" maxlength="300" placeholder="Добавьте описание (необязательно)">${habit?.description ? escapeHtml(habit.description) : ""}</textarea>
      </div>
      <div class="modal-actions">
        <button type="submit" class="btn btn-primary btn-block">${habit ? "Сохранить" : "Добавить привычку"}</button>
      </div>
      ${
        habit
          ? `<div class="modal-actions">
              <button type="button" id="habit-complete" class="btn btn-block">Завершить привычку</button>
            </div>
            <div class="modal-actions">
              <button type="button" id="habit-archive" class="btn btn-block">Архивировать</button>
              <button type="button" id="habit-delete" class="btn btn-danger btn-block">Удалить</button>
            </div>`
          : ""
      }
    </form>`;
}

function wireHabitForm(sheet, close, { habit } = {}) {
  let currentType = habit?.type || "boolean";
  const defaultUnit = loadState().meta.settings.defaultUnit;
  let currentUnit = habit?.unit || defaultUnit;
  const typeGroup = sheet.querySelector("#habit-type");
  const unitField = sheet.querySelector("#habit-unit-field");
  const unitPicker = sheet.querySelector("#habit-unit-picker");

  typeGroup.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentType = btn.dataset.value;
      typeGroup.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b === btn));
      unitField.style.display = currentType === "numeric" ? "block" : "none";
    });
  });

  unitPicker.querySelectorAll(".unit-picker-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentUnit = btn.dataset.value;
      unitPicker.querySelectorAll(".unit-picker-item").forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  sheet.querySelector("#habit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = sheet.querySelector("#habit-name").value.trim();
    if (!name) return;
    const description = sheet.querySelector("#habit-description").value.trim();

    if (habit) {
      updateHabit(habit.id, {
        name,
        type: currentType,
        unit: currentType === "numeric" ? currentUnit : "",
        description,
      });
    } else {
      addHabit({ name, type: currentType, unit: currentUnit, description });
    }
    close();
  });

  if (habit) {
    sheet.querySelector("#habit-complete").addEventListener("click", () => {
      openConfirm({
        title: "Завершить привычку?",
        message: `История «${escapeHtml(habit.name)}» сохранится. Со следующего дня отмечать привычку больше не нужно. Её можно продолжить в разделе «Завершённые привычки».`,
        confirmLabel: "Завершить привычку",
        onConfirm: () => {
          if (!completeHabit(habit.id)) showToast("Не удалось завершить привычку");
        },
      });
    });
    sheet.querySelector("#habit-archive").addEventListener("click", () => {
      archiveHabit(habit.id);
      close();
    });
    sheet.querySelector("#habit-delete").addEventListener("click", () => {
      openConfirm({
        title: "Удалить привычку?",
        message: `Привычка «${escapeHtml(habit.name)}» пропадёт из активных списков, но её история за прошлые дни сохранится — её можно будет найти в Настройках → «Удалённые привычки» и восстановить оттуда в любой момент.`,
        confirmLabel: "Удалить",
        danger: true,
        onConfirm: () => {
          deleteHabit(habit.id);
        },
      });
    });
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
  const habit = habits.find((h) => h.id === habitId);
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
