// Original five balanced outline symbols; the tested moving indicator and
// routing remain unchanged.
const glyph=path=>()=>`<svg class="tab-icon-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${path}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const iconMedal=glyph("M8 3h8l-2 7h-4L8 3ZM12 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM10 16l1.4 1.4L14 14");
const iconHabits=glyph("M8 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3h-2M9 3h6v4H9ZM7 13l3 3 7-7");
const iconProgress=glyph("M2 19 9 9l4 5 3-4 6 9M11 12l5-8 6 10M7 12l2 2 2-2");
const iconAchievements=glyph("M7 3h10v6a5 5 0 0 1-10 0V3ZM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 14v5m-5 2h10");
const iconSettings=glyph("M9.4 3h5.2l.6 2.2 1.6.9 2.2-.6 2.6 4.5-1.6 1.6v1.8l1.6 1.6-2.6 4.5-2.2-.6-1.6.9-.6 2.2h-5.2l-.6-2.2-1.6-.9-2.2.6-2.6-4.5 1.6-1.6v-1.8L2.4 10l2.6-4.5 2.2.6 1.6-.9ZM12 9a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z");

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
        <div class="desktop-nav-brand" aria-hidden="true"><svg viewBox="0 0 38 24" fill="none"><path d="M1 20Q6 20 15 8Q19 2 22 9L26 15Q29 12 32 15L37 19" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="m20 7 0-5 6 1-6 2" fill="currentColor"/></svg><span>Habit<br>Mountain</span></div>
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
