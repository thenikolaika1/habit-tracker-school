/*
 * Requires Playwright (npm install --no-save playwright; npx playwright install chromium).
 * Run with node scripts/check-habit-lifecycle-browser.cjs.
 * LEGACY_ROOT points to an unpacked previous school release (cache v51–v56) to also test the PWA update.
 * CHROMIUM_PATH selects a system Chromium and SCREENSHOT_DIR enables captures.
 * BROWSER=webkit uses Playwright WebKit instead of Chromium.
 */
const assert = require("node:assert/strict");
const { readFile, mkdir } = require("node:fs/promises");
const { createServer } = require("node:http");
const { join, extname, resolve } = require("node:path");
const { chromium, devices, webkit } = require("playwright");

const storageKey = "habit-tracker-school:v1";
const startAt = new Date("2026-11-29T12:00:00Z");
const nextCourse = new Date("2026-12-03T12:00:00Z");
const legacySave = {
  schemaVersion: 2,
  meta: { onboardingCompleted: true, settings: { theme: "light" }, firstAscentStart: "2026-11-25" },
  habits: [
    { id: "vitamin", name: "Курс витаминов", type: "boolean", createdAt: "2026-11-25T12:00:00Z", color: "#2f9e6e", icon: "🌱" },
    { id: "read", name: "Чтение", type: "numeric", unit: "стр", createdAt: "2026-11-25T12:00:00Z", color: "#7a5cd6", icon: "📚" },
  ],
  entries: {
    vitamin: { "2026-11-27": true, "2026-11-28": true, "2026-11-29": true },
    read: { "2026-11-27": [3, 5], "2026-11-29": 12 },
  },
};

const root = join(__dirname, "..");
const mimeTypes = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
};

function makeServer() {
  let serveFrom = root;
  const server = createServer(async (req, res) => {
    try {
      const prefix = "/habit-tracker-school/";
      const url = new URL(req.url, "http://localhost");
      if (!url.pathname.startsWith(prefix)) return res.writeHead(404).end();
      const path = resolve(serveFrom, url.pathname.slice(prefix.length) || "index.html");
      if (!path.startsWith(serveFrom + "/")) return res.writeHead(404).end();
      const file = await readFile(path);
      res.setHeader("Content-Type", mimeTypes[extname(path)] ?? "application/octet-stream");
      res.setHeader("Cache-Control", "no-store");
      res.end(file);
    } catch {
      res.writeHead(404).end();
    }
  });
  return { server, useRoot: (path) => { serveFrom = resolve(path); } };
}

async function startPage(context, base) {
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.clock.setFixedTime(startAt);
  await page.addInitScript(({ storageKey, legacySave }) => {
    if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey, JSON.stringify(legacySave));
  }, { storageKey, legacySave });
  await page.goto(base + "#/habits");
  await page.locator('.habit-card[data-habit-id="vitamin"]').waitFor();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  return { page, errors };
}

async function capture(page, name) {
  const dir = process.env.SCREENSHOT_DIR;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: join(dir, name + ".jpg"), quality: 90, scale: "css", animations: "disabled" });
}

async function complete(page, habitId, screenshot) {
  const card = page.locator(`.habit-card[data-habit-id="${habitId}"]`);
  await card.getByRole("button", { name: "Изменить привычку" }).click();
  await page.getByRole("button", { name: "Завершить привычку", exact: true }).click();
  await page.locator("#confirm-ok").waitFor();
  if (screenshot) await capture(page, screenshot);
  await page.locator("#confirm-cancel").click();
  assert.equal(await card.count(), 1);
  await card.getByRole("button", { name: "Изменить привычку" }).click();
  await page.getByRole("button", { name: "Завершить привычку", exact: true }).click();
  await page.locator("#confirm-ok").click();
  await card.waitFor({ state: "detached" });
}

async function openCompleted(page) {
  const alreadyOpen = await page.locator(".completed-habits").evaluate((details) => details.open);
  if (!alreadyOpen) await page.locator(".completed-habits summary").click();
}

async function tab(page, hash) {
  await page.locator(`#tabbar-container a[href="#/${hash}"]`).click();
}

async function jump(page, date) {
  await page.clock.setFixedTime(new Date(date));
  await page.reload();
  const recap = page.locator("#recap-ok");
  await page.locator(".view h1").waitFor();
  if (await recap.count()) await recap.click();
}

async function assertNoOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
}

async function checkLifecycle(browser, base, profile, label) {
  const context = await browser.newContext({ ...profile, timezoneId: "UTC", reducedMotion: "reduce" });
  try {
    const { page, errors } = await startPage(context, base);
    await complete(page, "vitamin", `confirmation-${label}`);
    await page.reload();
    await openCompleted(page);
    const row = page.locator(".completed-habit-row").filter({ hasText: "Курс витаминов" });
    assert.match(await row.innerText(), /29\.11\.2026/);
    await assertNoOverflow(page);
    assert.ok((await row.getByRole("button", { name: "Продолжить" }).boundingBox()).height >= 44);
    await capture(page, `completed-${label}`);

    await row.getByRole("link").click();
    await page.getByRole("heading", { name: "Курс витаминов" }).waitFor();
    assert.equal(await page.locator('.day-pill[data-date-key="2026-11-29"]').isDisabled(), true);
    assert.equal(await page.locator(".day-pill.is-done").count(), 3);
    assert.match(await page.locator(".month-summary").innerText(), /3 из 5 дней/);

    await jump(page, nextCourse);
    await tab(page, "habits");
    await openCompleted(page);
    await row.getByRole("button", { name: "Продолжить" }).click();
    const card = page.locator('.habit-card[data-habit-id="vitamin"]');
    assert.doesNotMatch(await card.innerText(), /🔥/);
    await card.click();
    await page.getByRole("heading", { name: "Курс витаминов" }).waitFor();
    // The calendar remembers the last viewed month for this habit.
    if (!(await page.locator('.day-pill[data-date-key="2026-12-03"]').count())) {
      await page.getByRole("button", { name: "Следующий месяц" }).click();
    }
    assert.equal(await page.locator('.day-pill[data-date-key="2026-12-02"]').isDisabled(), true);
    const newDay = page.locator('.day-pill[data-date-key="2026-12-03"]');
    await newDay.click();
    await page.locator("#day-toggle").click();
    await page.locator("#day-detail-save").click();
    await page.locator(".habit-hero-badges").getByText("1 дн. подряд").waitFor();
    await page.getByRole("button", { name: "Предыдущий месяц" }).click();
    assert.equal(await page.locator('.day-pill[data-date-key="2026-11-29"]').isDisabled(), true);

    await tab(page, "progress");
    await page.getByRole("heading", { name: "Мой прогресс" }).waitFor();
    assert.equal(await page.locator("#stat-points").innerText(), "10");
    assert.equal(await page.locator("#stat-progress-pct").innerText(), "0%");
    await page.getByRole("button", { name: "Предыдущий месяц" }).click();
    assert.equal(await page.locator("#stat-points").innerText(), "50");
    await capture(page, `history-${label}`);

    await tab(page, "habits");
    await complete(page, "vitamin");
    await complete(page, "read");
    // Open one already loaded origin with the network disabled and repeat a lifecycle.
    await context.setOffline(true);
    await page.reload();
    await openCompleted(page);
    await row.getByRole("button", { name: "Продолжить" }).click();
    await card.waitFor();
    await page.reload();
    await card.waitFor();

    await tab(page, "settings");
    const downloadPromise = page.waitForEvent("download");
    await page.locator("#export-data-btn").click();
    const file = await readFile(await (await downloadPromise).path());
    const exported = JSON.parse(file);
    assert.deepEqual(exported.entries.read, legacySave.entries.read);
    assert.deepEqual(exported.entries.vitamin, { ...legacySave.entries.vitamin, "2026-12-03": true });
    assert.deepEqual(exported.habits[0].completionBreaks, [
      { completedOn: "2026-11-29", resumedOn: "2026-12-03" },
      { completedOn: "2026-12-03", resumedOn: "2026-12-03" },
    ]);
    await tab(page, "habits");
    await complete(page, "vitamin");
    await tab(page, "settings");
    await page.locator("#import-file-input").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: file });
    await Promise.all([page.waitForEvent("load"), page.locator("#confirm-ok").click()]);
    const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
    assert.deepEqual(after.habits, exported.habits);
    assert.deepEqual(after.entries, exported.entries);
    assert.deepEqual(errors, []);
    console.log(`PASS ${label}: confirmation, reload, calendar, resume, mountain, repeat, offline, export/import`);
  } finally {
    await context.close();
  }
}

// Check the real app in both themes and at common iPhone viewport widths.
// Desktop browser emulation has no hardware home indicator, so explicitly
// exercise the same CSS safe-area variable with 0 and 34 CSS px.
async function checkTabBar(browser, base) {
  const routes = ["challenges", "habits", "progress", "achievements", "settings"];
  const labels = ["Испытания", "Привычки", "Прогресс", "Достижения", "Настройки"];
  for (const width of [320, 375, 390, 430]) {
    const context = await browser.newContext({ ...devices["iPhone 13"],
      viewport: { width, height: 844 }, timezoneId: "UTC", reducedMotion: "reduce" });
    try {
      const { page, errors } = await startPage(context, base);
      for (const theme of ["light", "dark"]) {
        await tab(page, "settings");
        await page.locator(`#theme-picker button[data-value="${theme}"]`).click();
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
        for (const inset of [0, 34]) {
          await page.evaluate((px) => document.documentElement.style.setProperty("--tabbar-safe-bottom", `${px}px`), inset);
          for (const route of routes) {
            await tab(page, route);
            await page.waitForFunction((route) => location.hash === `#/${route}` &&
              document.querySelector(`.tab-item[aria-current="page"]`)?.getAttribute("href") === `#/${route}`, route);
            const layout = await page.evaluate(() => {
              const box = (node) => { const { x, y, width, height, right, bottom } = node.getBoundingClientRect(); return { x, y, width, height, right, bottom }; };
              const nav = document.querySelector(".tabbar");
              return { nav: box(nav), inner: box(nav.firstElementChild), view: box(document.querySelector("#view-container")),
                viewport: { width: innerWidth, height: innerHeight },
                items: [...nav.querySelectorAll(".tab-item")].map((item) => {
                  const icon = item.querySelector(".tab-icon"), svg = icon.querySelector("svg"), label = item.lastElementChild;
                  const range = document.createRange(); range.selectNodeContents(label);
                  return { item: box(item), icon: box(icon), svg: box(svg), label: box(label), text: box(range),
                    clipped: label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1,
                    textValue: label.textContent, current: item.getAttribute("aria-current"), iconBackground: getComputedStyle(icon).backgroundColor };
                }) };
            });
            const tag = `${width}px ${theme} inset=${inset} ${route}`;
            assert.equal(layout.items.length, 5, tag);
            assert.deepEqual(layout.items.map(i => i.textValue), labels, tag);
            assert.equal(layout.items.filter(i => i.current === "page").length, 1, tag);
            assert.ok(Math.abs(layout.nav.bottom - layout.viewport.height) <= 1, tag + " nav at viewport bottom");
            assert.ok(Math.abs(layout.inner.height - 66) <= 1, tag + " bar height");
            assert.ok(Math.abs(layout.nav.bottom - layout.inner.bottom - inset) <= 1, tag + " safe area");
            assert.ok(layout.view.bottom <= layout.nav.y + 1, tag + " no overlap");
            const first = layout.items[0];
            for (const i of layout.items) {
              assert.ok(i.item.width >= 44 && i.item.height >= 44, tag + " hit target");
              assert.ok(Math.abs(i.item.width - first.item.width) <= 1, tag + " equal columns");
              assert.ok(!i.clipped && i.text.width <= i.item.width + 1 && i.text.x >= i.item.x - 1 && i.text.right <= i.item.right + 1, tag + " full label " + i.textValue);
              assert.ok(i.text.bottom <= i.item.bottom + 1 && i.text.y >= i.icon.bottom - 1, tag + " label vertical fit");
              assert.ok(i.svg.height === 23 && i.svg.width === 23, tag + " icon size");
              assert.ok(Math.abs(i.svg.y - first.svg.y) <= 1 && Math.abs(i.label.y - first.label.y) <= 1, tag + " aligned icons and labels");
              assert.ok(Math.abs(i.svg.x + i.svg.width / 2 - i.item.x - i.item.width / 2) <= 1, tag + " horizontal centering");
              assert.equal(i.iconBackground !== "rgba(0, 0, 0, 0)", i.current === "page", tag + " active icon highlight");
            }
          }
          if (width === 390 && inset === 34) {
            await tab(page, "progress");
            await page.locator('.tab-item[href="#/progress"][aria-current="page"]').waitFor();
            await capture(page, `tabbar-${theme}-iphone`);
          }
        }
      }
      assert.deepEqual(errors, []);
      console.log(`PASS navigation ${width}px: both themes, safe-area 0/34px, all five tabs, labels and alignment`);
    } finally { await context.close(); }
  }
}

async function checkIsolation(browser, base) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const originalUrl = new URL("/habit-mountain/", base).href;
    await page.route(originalUrl, (route) => route.fulfill({ contentType: "text/html", body: "Original application fixture" }));
    await page.goto(originalUrl);
    await page.evaluate(async () => {
      localStorage.setItem("habit-mountain:v1", "original-state");
      const original = await caches.open("habit-mountain-v52");
      await original.put("/habit-mountain/", new Response("original-app"));
    });

    await page.goto(base);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const initial = await page.evaluate(async () => ({
      scope: (await navigator.serviceWorker.ready).scope,
      original: await (await (await caches.open("habit-mountain-v52")).match("/habit-mountain/")).text(),
      names: await caches.keys(),
    }));
    assert.equal(initial.scope, base);
    assert.equal(initial.original, "original-app");
    assert.ok(initial.names.includes("habit-tracker-school-v57"));

    await page.evaluate(({ storageKey, legacySave }) => {
      localStorage.setItem(storageKey, JSON.stringify(legacySave));
    }, { storageKey, legacySave });
    await page.goto(base + "#/settings");
    await page.reload();
    await page.locator("#reset-account-btn").click();
    await Promise.all([page.waitForEvent("load"), page.locator("#confirm-ok").click()]);
    const stored = await page.evaluate((key) => ({
      original: localStorage.getItem("habit-mountain:v1"),
      school: JSON.parse(localStorage.getItem(key)),
    }), storageKey);
    assert.equal(stored.original, "original-state");
    assert.deepEqual(stored.school?.habits ?? [], []);
    assert.deepEqual(errors, []);
    console.log("PASS school Service Worker scope, cache isolation and account reset");
  } finally {
    await context.close();
  }
}

async function checkUpgrade(browser, base, useRoot, legacyRoot) {
  const context = await browser.newContext({ timezoneId: "UTC" });
  try {
    useRoot(legacyRoot);
    const { page, errors } = await startPage(context, base);
    await page.reload(); // A returning visit is controlled from its first script.
    const [previousCache, ...extraCaches] = await page.evaluate(() => caches.keys());
    assert.match(previousCache, /^habit-tracker-school-v5[1-6]$/);
    assert.deepEqual(extraCaches, []);
    const settings = "#/settings";
    await page.goto(base + settings);
    await page.locator("#theme-picker").waitFor();
    useRoot(root);
    const reloaded = page.waitForEvent("load");
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
    await reloaded;
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".app-shell")).backgroundColor === "rgb(252, 250, 245)");
    await tab(page, "habits");
    assert.deepEqual(await page.evaluate(() => caches.keys()), ["habit-tracker-school-v57"]);
    const storedEntries = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).entries, storageKey);
    assert.deepEqual(storedEntries, legacySave.entries);
    await context.setOffline(true);
    await page.reload();
    const landscapeAvailable = await page.evaluate(async () => {
      const response = await fetch("./js/mountainSvg.js");
      return response.ok && response.headers.get("Content-Type") === "text/javascript";
    });
    assert.equal(landscapeAvailable, true);
    await complete(page, "vitamin");
    assert.deepEqual(errors, []);
    console.log(`PASS installed ${previousCache} upgraded to v57, preserved data and worked offline`);
  } finally {
    useRoot(root);
    await context.close();
  }
}

async function checkRoute(browser, base) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  try {
    await page.goto(base);
    await page.evaluate(async () => {
      const {buildMountainSvg, setMountainProgress} = await import("./js/mountainSvg.js");
      const host = document.createElement("div");
      document.body.append(host);
      host.innerHTML = buildMountainSvg(0);
      const svg = host.querySelector("svg");
      const path = svg.querySelector(".mountain-trail-walked");
      for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
        setMountainProgress(svg, fraction);
        const expected = path.getPointAtLength(path.getTotalLength() * fraction);
        const transform = svg.querySelector(".route-marker").transform.baseVal.getItem(0).matrix;
        if (Math.hypot(expected.x - transform.e, expected.y - transform.f) > 0.01 ||
            parseFloat(path.getAttribute("stroke-dasharray")) !== fraction) {
          throw new Error("Incorrect route position at " + fraction);
        }
      }
      host.remove();
    });
    console.log("PASS route fill and marker at 0%, 25%, 50%, 75%, 100%");
  } finally {
    await page.close();
  }
}

async function main() {
  const { server, useRoot } = makeServer();
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const base = `http://127.0.0.1:${server.address().port}/habit-tracker-school/`;
  let browser;
  try {
    browser = process.env.BROWSER === "webkit"
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    await checkTabBar(browser, base);
    await checkLifecycle(browser, base, { viewport: { width: 1440, height: 900 } }, "desktop");
    await checkLifecycle(browser, base, devices["iPhone 13"], "iphone");
    await checkIsolation(browser, base);
    await checkRoute(browser, base);
    if (process.env.LEGACY_ROOT) await checkUpgrade(browser, base, useRoot, process.env.LEGACY_ROOT);
  } finally {
    await browser?.close();
    server.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
