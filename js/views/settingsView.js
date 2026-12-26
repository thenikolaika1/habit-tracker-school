import {getFlexHabits,getFlexHabit,restoreFlexHabit,deleteFlexPermanently} from "../state/flexibleHabits.js";
import { natureHeader } from "../components/natureHeader.js";
import { pauseStatus, changeGlobalPause } from "../state/pause.js";
import { uiIcon } from "../uiIcons.js";
import { loadState, saveState, migrate, STORAGE_KEY } from "../state/storage.js";
import { getHabits, restoreHabit, deleteHabitPermanently } from "../state/habits.js";
import { openConfirm } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { startOnboarding } from "../components/onboarding.js";
import { UNITS, UNIT_ICONS } from "../logic/units.js";
import { iconTheme, iconUnit, iconBell, iconDownload, iconUpload, iconTrash, iconInfo, iconChevronDown, iconHelp, todayAvatarIcon } from "../illustrations.js";

const APP_VERSION = "3.5.2 · Final Polish (PWA v69)";

function updateSettings(patch) {
  const state = loadState();
  Object.assign(state.meta.settings, patch);
  saveState(state);
}

export function renderSettingsView(container) {
  const { settings } = loadState().meta;
  const pause = pauseStatus();
  // Most recently deleted first — deleteHabit() (state/habits.js) only
  // sets deletedAt, the entries/habit object itself are untouched, so
  // there's always a real record to show here for as long as the habit
  // isn't permanently removed via deleteHabitPermanently() below.
  const deletedHabits = [...getHabits({ includeDeleted: true, includeCompleted: true }),...getFlexHabits({includeDeleted:true,includeCompleted:true})]
    .filter((h) => h.deletedAt)
    .sort((a, b) => (a.deletedAt < b.deletedAt ? 1 : -1));

  container.innerHTML = `
    <section class="view settings-view">
      ${natureHeader("Настройки")}

      <div class="settings-intro"><span class="settings-emblem">${uiIcon("mountain")}</span><div><strong>Habit Mountain</strong><small>Личный трекер · данные на устройстве</small></div></div>
      <div class="settings-layout"><div class="settings-column"><h2 class="section-heading">Оформление</h2>
      <div class="card settings-row">
        <span class="settings-row-icon">${iconTheme()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Тема</div>
          <div class="settings-row-desc">Светлая, тёмная или как в системе</div>
        </div>
        <div class="segmented settings-theme-picker" id="theme-picker" role="group" aria-label="Тема оформления" style="--theme-index:${["light","system","dark"].indexOf(settings.theme)}">
          <span class="theme-indicator" aria-hidden="true"></span>
          <button type="button" data-value="light" aria-pressed="${settings.theme === "light"}" class="${settings.theme === "light" ? "is-active" : ""}">Светлая</button>
          <button type="button" data-value="system" aria-pressed="${settings.theme === "system"}" class="${settings.theme === "system" ? "is-active" : ""}">Авто</button>
          <button type="button" data-value="dark" aria-pressed="${settings.theme === "dark"}" class="${settings.theme === "dark" ? "is-active" : ""}">Тёмная</button>
        </div>
      </div>

      <h2 class="section-heading">Привычки</h2>
      <div class="card settings-row">
        <span class="settings-row-icon">${iconUnit()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Единица измерения по умолчанию</div>
          <div class="settings-row-desc">Подставляется в форму новой числовой привычки</div>
        </div>
        <div class="settings-dropdown" id="default-unit-dropdown">
          <button type="button" class="settings-dropdown-trigger" id="default-unit-trigger" aria-haspopup="listbox" aria-controls="default-unit-menu" aria-label="Единица измерения по умолчанию: ${escapeHtml(settings.defaultUnit)}" aria-expanded="false">
            <span class="settings-dropdown-trigger-icon">${UNIT_ICONS[settings.defaultUnit] || ""}</span>
            <span class="settings-dropdown-trigger-label">${settings.defaultUnit}</span>
            <span class="settings-dropdown-chevron">${iconChevronDown()}</span>
          </button>
          <div class="settings-dropdown-menu" id="default-unit-menu" role="listbox" aria-label="Единица измерения" hidden>
            ${UNITS.map(
              (u) => `
              <button type="button" role="option" tabindex="-1" class="settings-dropdown-option${u === settings.defaultUnit ? " is-selected" : ""}" data-value="${u}" aria-selected="${u === settings.defaultUnit}">
                <span class="settings-dropdown-option-icon">${UNIT_ICONS[u] || ""}</span>
                <span class="settings-dropdown-option-label">${u}</span>
              </button>`
            ).join("")}
          </div>
        </div>
      </div>

      <div class="card settings-row global-pause-row">
        <span class="settings-row-icon">${uiIcon("pause")}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Пауза всех привычек</div>
          <div class="settings-row-desc">${pause.active ? ("Активна с "+pause.startedOn+" · "+(pause.pausedToday?"сегодня день отдыха":"с завтрашнего дня")) : "Отдых без потери серии; полные дни паузы не входят в план."}</div>
        </div>
        <button type="button" class="btn ${pause.active?"btn-primary":""}" id="global-pause-toggle">${pause.active?"Продолжить":"Пауза"}</button>
      </div>
      ${deletedHabits.length > 0 ? deletedHabitsSectionHtml(deletedHabits) : ""}

      <h2 class="section-heading">Уведомления</h2>
      <div class="card settings-row">
        <span class="settings-row-icon">${iconBell()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Напоминания</div>
          <div class="settings-row-desc">Приложение без сервера — фоновые пуш-напоминания недоступны, но можно включить локальное уведомление-подтверждение</div>
        </div>
        <button type="button" class="settings-toggle ${settings.notificationsEnabled ? "is-on" : ""}" id="notifications-toggle" aria-label="Напоминания" aria-pressed="${settings.notificationsEnabled}">
          <span class="settings-toggle-knob"></span>
        </button>
      </div>

      </div><div class="settings-column"><h2 class="section-heading">Данные</h2>
      <div class="card settings-row">
        <span class="settings-row-icon">${iconDownload()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Экспорт данных</div>
          <div class="settings-row-desc">Скачать привычки, отметки, награды и паузы в файле .json</div>
        </div>
        <button type="button" class="btn" id="export-data-btn">Скачать</button>
      </div>

      <div class="card settings-row">
        <span class="settings-row-icon">${iconUpload()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Импорт данных</div>
          <div class="settings-row-desc">Загрузить ранее экспортированный .json — заменит текущие данные на этом устройстве</div>
        </div>
        <button type="button" class="btn" id="import-data-btn">Загрузить</button>
        <input type="file" id="import-file-input" accept="application/json,.json" hidden />
      </div>

      <div class="card settings-row settings-row-danger">
        <span class="settings-row-icon settings-row-icon--danger">${iconTrash()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Сбросить аккаунт</div>
          <div class="settings-row-desc">Удаляет все привычки, отметки, ачивки и испытания без возможности восстановления</div>
        </div>
        <button type="button" class="btn btn-danger" id="reset-account-btn">Сбросить</button>
      </div>

      <h2 class="section-heading">Обучение</h2>
      <div class="card settings-row">
        <span class="settings-row-icon">${iconHelp()}</span>
        <div class="settings-row-label">
          <div class="settings-row-title">Показать обучение заново</div>
          <div class="settings-row-desc">Пройти интерактивный тур по приложению ещё раз</div>
        </div>
        <button type="button" class="btn" id="replay-onboarding-btn">Показать</button>
      </div>

      <h2 class="section-heading">О приложении</h2>
      <div class="card settings-row">
        <span class="settings-row-icon">${iconInfo()}</span>
        <div class="settings-about-text">
          <p class="modal-message">Habit Mountain ${APP_VERSION} — трекер привычек с горой прогресса, испытаниями и достижениями. Данные хранятся только на этом устройстве (localStorage), приложение работает офлайн и устанавливается как обычное приложение.</p>
          <p class="settings-about-credit">Приложение разработано Капустиным Николаем</p>
        </div>
      </div>
    </div></div></section>
  `;

  // Group adjacent setting rows into a single surface.
  for (const heading of container.querySelectorAll(".settings-column > .section-heading")) {
    const rows=[]; let next=heading.nextElementSibling;
    while(next?.classList.contains("settings-row")) {rows.push(next);next=next.nextElementSibling;}
    if(rows.length) { const group=document.createElement("div"); group.className="settings-group"; heading.after(group); group.append(...rows); }
  }
  wireSettings(container);
}

/**
 * "Удалённые привычки" — only rendered when there's at least one (see the
 * ternary in renderSettingsView() above). Each row is a soft-deleted habit
 * (state/habits.js's deleteHabit()): its entries were never touched, so
 * "Восстановить" just clears deletedAt and it's back in every active view
 * exactly as it was; "Удалить навсегда" is the one place left that still
 * does a real, irreversible wipe (deleteHabitPermanently()).
 */
function deletedHabitsSectionHtml(deletedHabits) {
  const rows = deletedHabits
    .map(
      (habit) => `
      <div class="card settings-deleted-habit-row" data-habit-id="${habit.id}">
        <div class="settings-row" style="margin-bottom: var(--space-3)">
          ${todayAvatarIcon(habit)}
          <div class="settings-row-label">
            <div class="settings-row-title">${escapeHtml(habit.name)}</div>
            <div class="settings-row-desc">Удалена ${new Date(habit.deletedAt).toLocaleDateString("ru-RU")} — история сохранена</div>
          </div>
        </div>
        <div class="settings-deleted-habit-actions">
          <button type="button" class="btn" data-action="restore">Восстановить</button>
          <button type="button" class="btn btn-danger" data-action="delete-forever">Удалить навсегда</button>
        </div>
      </div>`
    )
    .join("");
  return `
    <h2 class="section-heading">Удалённые привычки</h2>
    ${rows}`;
}

let lastThemeIndex;
function wireSettings(container) {
  const picker=container.querySelector("#theme-picker");
  const index=Number(picker.style.getPropertyValue("--theme-index"));
  if (lastThemeIndex !== undefined && lastThemeIndex !== index && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    picker.querySelector(".theme-indicator").animate([{transform:"translateX("+lastThemeIndex*100+"%)"},{transform:"translateX("+index*100+"%)"}],{duration:280,easing:"cubic-bezier(.2,.75,.25,1)"});
  }
  lastThemeIndex=index;
  container.querySelector("#global-pause-toggle").onclick = () => {
    const pause=pauseStatus();
    openConfirm({
      title: pause.active ? "Возобновить привычки?" : "Поставить привычки на паузу?",
      message: pause.active ? "Сегодня снова входит в план. Прошедшие полные дни паузы останутся исключёнными; завершённые привычки не возобновятся." : "Сегодняшний план остаётся неизменным. Начиная с завтра, полные дни отдыха не влияют на серии и не дают баллов. Все отметки сохраняются, а день возобновления войдёт в план.",
      confirmLabel:pause.active?"Возобновить":"Подтвердить",
      onConfirm:()=>{if(changeGlobalPause(!pause.active)) showToast(pause.active?"Привычки возобновлены":"Пауза включена","pause");else showToast("Не удалось сохранить изменение");}
    });
  };
  container.querySelectorAll("#theme-picker button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const value=btn.dataset.value, restoreFocus=document.activeElement===btn;
      updateSettings({ theme: value });
      if(restoreFocus)container.querySelector(`#theme-picker button[data-value="${value}"]`)?.focus({preventScroll:true});
    });
  });

  wireUnitDropdown(container);

  container.querySelector("#notifications-toggle").addEventListener("click", async () => {
    const state = loadState();
    const turningOn = !state.meta.settings.notificationsEnabled;
    if (turningOn && "Notification" in window) {
      const permission = await Notification.requestPermission().catch(() => "denied");
      if (permission === "granted") {
        new Notification("Habit Mountain", { body: "Напоминания включены — так будет выглядеть уведомление." });
      } else {
        showToast("Уведомления заблокированы в браузере");
        return;
      }
    }
    updateSettings({ notificationsEnabled: turningOn });
  });

  container.querySelector("#export-data-btn").addEventListener("click", () => {
    const state = loadState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `habit-tracker-school-export-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Данные экспортированы");
  });

  container.querySelector("#import-data-btn").addEventListener("click", () => {
    container.querySelector("#import-file-input").click();
  });

  container.querySelector("#import-file-input").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // lets picking the exact same file again re-fire "change"
    if (!file) return;

    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch (err) {
      showToast("Не удалось прочитать файл — это не похоже на экспорт Habit Mountain");
      return;
    }
    // Run the untrusted file through the SAME defensive shape-check
    // loadState() applies to raw localStorage content (missing/malformed
    // fields fall back to safe defaults instead of crashing or silently
    // wiping something) — an uploaded file is no more trustworthy than
    // whatever was already on disk.
    const imported = migrate(parsed);
    if (imported.habits.length === 0 && imported.flexHabits.length === 0 && Object.keys(imported.entries).length === 0 && imported.meta.globalPauses.length === 0) {
      showToast("В файле не нашлось ни одной привычки — импорт отменён");
      return;
    }

    openConfirm({
      title: "Заменить текущие данные?",
      message: `Импорт заменит ВСЁ, что сейчас есть в приложении на этом устройстве (привычек в файле: ${imported.habits.length+imported.flexHabits.length}), содержимым выбранного файла. Текущие данные будут потеряны, если вы не экспортировали их отдельно. Это нельзя отменить.`,
      confirmLabel: "Заменить",
      danger: true,
      onConfirm: () => {
        saveState(imported);
        showToast("Данные импортированы");
        location.reload();
      },
    });
  });

  container.querySelectorAll(".settings-deleted-habit-row").forEach((row) => {
    const habitId = row.dataset.habitId;
    const name = row.querySelector(".settings-row-title").textContent;

    row.querySelector('[data-action="restore"]').addEventListener("click", () => {
      getFlexHabit(habitId)?restoreFlexHabit(habitId):restoreHabit(habitId);
      showToast(`«${name}» восстановлена`);
    });

    row.querySelector('[data-action="delete-forever"]').addEventListener("click", () => {
      openConfirm({
        title: "Удалить навсегда?",
        message: `Привычка «${name}» и вся её история будут удалены безвозвратно. Это нельзя отменить.`,
        confirmLabel: "Удалить навсегда",
        danger: true,
        onConfirm: () => {
          getFlexHabit(habitId)?deleteFlexPermanently(habitId):deleteHabitPermanently(habitId);
        },
      });
    });
  });

  container.querySelector("#reset-account-btn").addEventListener("click", () => {
    openConfirm({
      title: "Сбросить аккаунт?",
      message: "Все привычки, отметки, ачивки и испытания будут удалены безвозвратно. Это нельзя отменить.",
      confirmLabel: "Сбросить",
      danger: true,
      onConfirm: () => {
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
      },
    });
  });

  // force: true — runs regardless of meta.onboardingCompleted, since this
  // is an explicit on-demand replay, not the first-run auto-trigger.
  container.querySelector("#replay-onboarding-btn").addEventListener("click", () => {
    startOnboarding({ force: true });
  });
}

// Custom listbox replacing a native <select> — a native select's own popup
// is drawn by the browser/OS (its highlight color, corner radius, etc. are
// entirely outside CSS's reach), so matching the app's rounded/soft-shadow/
// green-accent style requires a real custom widget instead.
function wireUnitDropdown(container) {
  const dropdown = container.querySelector("#default-unit-dropdown");
  const trigger = container.querySelector("#default-unit-trigger");
  const menu = container.querySelector("#default-unit-menu");

  // Attached to `document` only while the menu is open, and always removed
  // the instant it closes (whichever of the paths below does the closing).
  // renderSettingsView() rebuilds this whole subtree from scratch on every
  // state change (subscribe(render) in app.js), so a listener left
  // dangling on `document` across a render would never get cleaned up —
  // one more piling up on every single unit selection.
  let outsideClickHandler = null;

  const close = () => {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    dropdown.classList.remove("is-open");
    if (outsideClickHandler) {
      document.removeEventListener("click", outsideClickHandler);
      outsideClickHandler = null;
    }
  };

  const open = () => {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    dropdown.classList.add("is-open");
    outsideClickHandler = (e) => {
      if (!dropdown.contains(e.target)) close();
    };
    document.addEventListener("click", outsideClickHandler);
  };

  // stopPropagation keeps this same click from immediately reaching the
  // outsideClickHandler just registered above and closing the menu it was
  // meant to open.
  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    if (menu.hidden) {open();if(e.detail===0)focusSelected();}
    else close();
  });

  const options=[...menu.querySelectorAll('[role="option"]')];
  const focusSelected=()=> (options.find(opt=>opt.getAttribute("aria-selected")==="true")||options[0])?.focus();
  trigger.addEventListener("keydown", (e) => {
    if(e.key==="Escape"){close();return;}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      e.preventDefault();if(menu.hidden)open();focusSelected();
    }
  });
  menu.addEventListener("keydown",e=>{
    const index=options.indexOf(document.activeElement);
    if(e.key==="Escape"){e.preventDefault();close();trigger.focus();return;}
    if(e.key==="Tab"){close();trigger.focus();return;}
    if(!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
    e.preventDefault();
    const next=e.key==="Home"?0:e.key==="End"?options.length-1:(index+(e.key==="ArrowDown"?1:-1)+options.length)%options.length;
    options[next]?.focus();
  });

  menu.querySelectorAll(".settings-dropdown-option").forEach((opt) => {
    opt.addEventListener("click", () => {
      const restoreFocus=document.activeElement===opt;
      close();
      updateSettings({ defaultUnit: opt.dataset.value });
      if(restoreFocus)container.querySelector("#default-unit-trigger")?.focus({preventScroll:true});
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
