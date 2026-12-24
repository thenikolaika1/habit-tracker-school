# Habit Mountain — школьный проект

Школьная копия [Habit Mountain 2.1](https://github.com/thenikolaika1/habit-mountain/tree/5e908784e18c92374f14837ae8c36a08b81ee533). Приложение работает в браузере и хранит данные на устройстве. Школьная копия использует собственные ключ localStorage и кеш PWA.

## GitHub Pages

В настройках **Settings → Pages** выберите **Deploy from a branch**, ветку **main** и каталог **/ (root)**. Адрес сайта — https://thenikolaika1.github.io/habit-tracker-school/. Сборка не требуется. Относительные пути в приложении, манифесте и service worker поддерживают размещение в подкаталоге.

## Проверки

- Модульные тесты — `node --test tests/*.test.mjs`.
- Проверки в настольном и мобильном браузере — `node scripts/check-habit-lifecycle-browser.cjs` после установки Playwright и Chromium.

Описание приложения находится в [DOCUMENTATION.md](DOCUMENTATION.md).
