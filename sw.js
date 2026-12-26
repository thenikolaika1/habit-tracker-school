const CACHE_PREFIX = "habit-tracker-school-v";
const CACHE_NAME = `${CACHE_PREFIX}67`;

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/variables.css",
  "./css/base.css",
  "./css/components.css",
  "./css/mountain.css",
  "./css/calendar.css",
  "./css/illustrations.css",
  "./css/onboarding.css",
  "./css/celebration.css",
  "./css/polish.css",
  "./css/nature.css",
  "./css/month-year-picker.css",
  "./css/smart-habits.css",
  "./css/premium-experience.css",
  "./js/app.js",
  "./js/illustrations.js",
  "./js/uiIcons.js",
  "./js/mountainSvg.js",
  "./js/logic/livingWorld.js",
  "./js/logic/summits.js",
  "./js/logic/intelligence.js",
  "./js/components/intelligencePanel.js",
  "./js/components/motion.js",
  "./js/components/monthYearPicker.js",
  "./js/components/summitCard.js",
  "./js/components/summitCollection.js",
  "./js/state/storage.js",
  "./js/state/flexibleHabits.js",
  "./js/state/goalTransitions.js",
  "./js/components/flexibleCards.js",
  "./js/views/flexibleCalendarView.js",
  "./js/logic/flexibleGoals.js",
  "./js/logic/flexibleAscent.js",
  "./js/state/habits.js",
  "./js/state/entries.js",
  "./js/state/derive.js",
  "./js/state/pause.js",
  "./js/logic/dateUtils.js",
  "./js/logic/categories.js",
  "./js/logic/habitIconTopics.js",
  "./js/logic/completion.js",
  "./js/logic/streaks.js",
  "./js/logic/points.js",
  "./js/logic/achievements.js",
  "./js/logic/challenges.js",
  "./js/logic/progress.js",
  "./js/logic/units.js",
  "./js/logic/theme.js",
  "./js/views/mountainView.js",
  "./js/views/habitsView.js",
  "./js/views/calendarView.js",
  "./js/views/dayDetailView.js",
  "./js/views/daySummaryView.js",
  "./js/views/achievementsView.js",
  "./js/views/challengesView.js",
  "./js/views/settingsView.js",
  "./js/components/tabBar.js",
  "./js/components/modal.js",
  "./js/components/monthSummary.js",
  "./js/components/monthRecap.js",
  "./js/components/onboarding.js",
  "./js/components/summitCelebration.js",
  "./js/components/toast.js",
  "./js/components/animatedCount.js",
  "./js/components/natureHeader.js",
  "./assets/habits/achievements_banner.jpg",
  "./assets/habits/chtenie.png",
  "./assets/habits/finance.png",
  "./assets/habits/flame_icon.png",
  "./assets/habits/health.png",
  "./assets/habits/home.png",
  "./assets/habits/learning.png",
  "./assets/habits/medal_crown.png",
  "./assets/habits/medal_lightning.png",
  "./assets/habits/medal_shield.png",
  "./assets/habits/medal_star.png",
  "./assets/habits/medal_trophy.png",
  "./assets/habits/meditaciya.png",
  "./assets/habits/otzhimaniya.png",
  "./assets/habits/pit_vodu.png",
  "./assets/habits/productivity.png",
  "./assets/habits/progulka.png",
  "./assets/habits/relationships.png",
  "./assets/habits/son.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./icons/apple-touch-icon-180.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          event.waitUntil(cache.put(event.request, clone));
          return response;
        })
        .catch(() => {
          if (event.request.mode === "navigate") return cache.match("./index.html");
          return Response.error();
        });
    })
  );
});
