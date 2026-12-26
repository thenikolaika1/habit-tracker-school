import { iconMedal, iconHabits, iconProgress, iconAchievements, iconSettings } from "../illustrations.js";

const TABS = [
  { hash: "#/challenges", icon: iconMedal, label: "Испытания" },
  { hash: "#/habits", icon: iconHabits, label: "Привычки" },
  { hash: "#/progress", icon: iconProgress, label: "Прогресс" },
  { hash: "#/achievements", icon: iconAchievements, label: "Достижения" },
  { hash: "#/settings", icon: iconSettings, label: "Настройки" },
];

const activeIndex = hash => {
  const index = TABS.findIndex(tab => tab.hash === hash || (tab.hash === "#/habits" && hash.startsWith("#/habits/")));
  return index < 0 ? 2 : index;
};

export function renderTabBar(activeHash) {
  const index = activeIndex(activeHash);
  return `
    <nav class="tabbar" aria-label="Основная навигация">
      <div class="tabbar-inner" style="--tab-index:${index}">
        <span class="tabbar-indicator" aria-hidden="true"><span></span></span>
        ${TABS.map((tab, i) => `
          <a class="tab-item ${i === index ? "is-active" : ""}" href="${tab.hash}"${i === index ? ' aria-current="page"' : ""}>
            <span class="tab-icon">${tab.icon()}</span>
            <span>${tab.label}</span>
          </a>`).join("")}
      </div>
    </nav>`;
}

// Keep the five links and indicator mounted on data updates; otherwise
// replacing their DOM would restart animation and discard keyboard focus.
export function updateTabBar(container, hash) {
  const inner = container.querySelector(".tabbar-inner");
  if (!inner) { container.innerHTML = renderTabBar(hash); return; }
  const index = activeIndex(hash);
  inner.style.setProperty("--tab-index", String(index));
  inner.querySelectorAll(".tab-item").forEach((link, i) => {
    link.classList.toggle("is-active", i === index);
    if (i === index) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
