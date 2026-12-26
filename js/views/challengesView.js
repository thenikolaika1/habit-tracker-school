import { natureHeader } from "../components/natureHeader.js";
import { animateCount } from "../components/animatedCount.js";
import { uiIcon } from "../uiIcons.js";
import { getAppStats } from "../state/derive.js";
import { CHALLENGE_POOL, DIFFICULTY_META, DIFFICULTY_RANK, pickMonthlyChallenges, isChallengeDoneThisMonth, getChallengeProgress, getMedalForChallenge } from "../logic/challenges.js";
import { todayParts, daysInMonth, monthKey, monthLabel } from "../logic/dateUtils.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { challengeProgressBadge, challengeHeroForId, wirePhotoFallback } from "../illustrations.js";

export function renderChallengesView(container) {
  const { newlyCompletedChallenges, monthStats:liveStats } = getAppStats();
  const monthStats={...liveStats,...liveStats.rewardStats};

  if (newlyCompletedChallenges.length > 0) {
    const first = CHALLENGE_POOL.find((c) => c.id === newlyCompletedChallenges[0]);
    showToast(`Испытание пройдено: ${first ? first.title : ""}`, "medal");
  }

  const t = todayParts();
  const currentMonthKey = monthKey(t.year, t.month);
  // Sorted easy -> medium -> hard (stable, so same-tier challenges keep
  // pickMonthlyChallenges()'s own order) — the pool's picked-per-month
  // order has no relation to difficulty on its own.
  const active = pickMonthlyChallenges(currentMonthKey)
    .map((challenge) => challenge.descriptionForMonth
      ? { ...challenge, description: challenge.descriptionForMonth(monthStats) }
      : challenge)
    .sort((a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]);

  container.innerHTML = `
    <section class="view challenges-view">
      ${natureHeader("Испытания", `Испытания за ${monthLabel(t.year, t.month)} · обновляются 1-го числа`)}

      <div class="expedition-summary"><div class="summary-emblem">${uiIcon("medal")}</div><div class="expedition-count"><small>Испытаний месяца пройдено</small><strong data-count="challenges">${active.filter(c=>isChallengeDoneThisMonth(c.id,currentMonthKey)).length} из ${active.length}</strong></div><div class="expedition-meter"><span class="expedition-meter-caption">Выполнение испытаний</span><div class="summary-track" role="progressbar" aria-label="Испытаний месяца пройдено" aria-valuemin="0" aria-valuemax="${active.length}" aria-valuenow="${active.filter(c=>isChallengeDoneThisMonth(c.id,currentMonthKey)).length}"><span style="width:${100*active.filter(c=>isChallengeDoneThisMonth(c.id,currentMonthKey)).length/active.length}%"></span></div></div></div>
      <div class="challenge-list">
        ${active.map((c) => challengeCardHtml(c, isChallengeDoneThisMonth(c.id, currentMonthKey), monthStats, currentMonthKey)).join("")}
      </div>
    </section>
  `;

  animateCount(container.querySelector("[data-count=challenges]"),"challenges:"+currentMonthKey,active.filter(c=>isChallengeDoneThisMonth(c.id,currentMonthKey)).length," из "+active.length);
  wirePhotoFallback(container);

  container.querySelectorAll(".challenge-card").forEach((card) => {
    card.addEventListener("click", () => {
      const challenge = active.find((c) => c.id === card.dataset.challengeId);
      if (challenge) openChallengeDetail(challenge, isChallengeDoneThisMonth(challenge.id, currentMonthKey), monthStats);
    });
    card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); card.click(); } });
  });
}

// Mountain milestones display actual ascent, not the fraction of the milestone.
function displayProgress(challenge, monthStats) {
  return ["climb_third", "climb_half"].includes(challenge.id)
    ? (monthStats.rewardProgress ?? monthStats.progress)
    : getChallengeProgress(challenge, monthStats);
}

function challengeCardHtml(challenge, done, monthStats, activeMonthKey) {
  const pct = done ? 1 : displayProgress(challenge, monthStats);
  const diff = DIFFICULTY_META[challenge.difficulty];
  const pctLabel = Math.round(pct*100);
  return `
    <div class="challenge-card media-card expedition-card ${done ? "is-done" : ""}" data-challenge-id="${challenge.id}" role="button" tabindex="0">
      <div class="challenge-card-art" aria-hidden="true">${challengeHeroForId(challenge.id, getMedalForChallenge(challenge.id, activeMonthKey))}</div>
      <div class="challenge-main">
        <div class="challenge-top"><span class="difficulty-label ${diff.className}"><span class="difficulty-mark" aria-hidden="true"><i></i><i></i><i></i></span>${diff.label}</span>${done ? '<span class="challenge-earned">'+uiIcon("check")+' Пройдено</span>' : '<span class="challenge-state">'+(pctLabel>0?"В процессе":"Не начато")+'</span>'}</div>
        <div class="media-card-title">${challenge.title}</div>
        <div class="media-card-meta">${challenge.description}</div>
        <div class="challenge-progress"><div class="summary-track" role="progressbar" aria-label="Прогресс испытания" aria-valuenow="${pctLabel}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pctLabel}%"></span></div><b>${pctLabel}%</b></div>
        <div class="challenge-footer"><small class="challenge-deadline">${done?"Условие выполнено":`До ${daysInMonth(Number(activeMonthKey.slice(0,4)),Number(activeMonthKey.slice(5))-1)}.${activeMonthKey.slice(5)}`}</small><span class="challenge-more">Подробнее ${uiIcon("chevron")}</span></div>
      </div>
    </div>`;
}

function openChallengeDetail(challenge, done, monthStats) {
  const pct = Math.round((done ? 1 : displayProgress(challenge, monthStats)) * 100);
  openModal({
    title: challenge.title,
    bodyHtml: `
      <p class="modal-message">${challenge.description}</p>
      ${done ? `<span class="empty-symbol">${uiIcon("medal")}</span>` : ""}
      <p class="modal-message">${
        done
          ? "Это испытание уже пройдено в этом месяце — оно сохранено в разделе «Достижения»."
          : `Выполняйте привычки в течение месяца — испытание засчитается автоматически, как только условие выполнится. Текущий прогресс: ${pct}%.`
      }</p>
    `,
    onMount: () => {},
  });
}
