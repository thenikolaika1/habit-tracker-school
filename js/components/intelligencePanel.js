import { animateNumber,motionAllowed } from "./motion.js";
import { computeIntelligence } from "../logic/intelligence.js";
const htmlEscape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const percent=v=>v===null?"—":v+"%";
const trend=v=>v===null?"Недостаточно данных":v===0?"Без изменений":`${v>0?"+":""}${v} п. п.`;
const dayLabel=r=>r.key.slice(-2);
function chart(days,label) {
 return `<div class="intel-chart" role="img" aria-label="${label}: ${days.map(d=>d.key+" "+(d.percent===null?"нет плана":d.percent+"%")).join(", ")}">${days.map(d=>`<div class="intel-column" title="${d.key}: ${d.paused?"пауза":d.future?"будущий день":d.planned?`${d.completed} из ${d.planned}`:"нет плана"}"><i class="intel-track ${d.percent===null?"is-neutral":""}"><b style="--value:${(d.percent??0)/100}"></b></i><small>${dayLabel(d)}</small></div>`).join("")}</div>`;
}
export function intelligenceHtml(a) {
 return `<summary class="intel-summary"><div class="intel-title"><small>HABIT INTELLIGENCE</small><h3>Аналитика</h3><span>Цели за эту неделю</span></div><div class="intel-week"><strong>${percent(a.week.percent)}</strong><small class="${a.delta>0?"intel-positive":""}">${trend(a.delta)}</small></div></summary>
 <div class="intel-content">
  <div class="intel-block"><div class="intel-line"><b>Неделя</b><small>${a.week.completed} из ${a.week.planned} целей</small></div>${chart(a.weekDays,"Доля выполненных целей по дням недели")}</div>
  <div class="intel-block"><div class="intel-line"><b>Месяц</b><strong>${percent(a.month.percent)}</strong></div><small>К тем же дням прошлого месяца: ${trend(a.monthDelta)}</small>${chart(a.monthDays,"Доля выполненных целей по дням месяца")}</div>
  <div class="intel-highlights"><div><small>Идеальных дней за месяц</small><b>${a.month.perfect}</b></div><div><small>Лучший день недели</small><b>${a.bestDay?htmlEscape(a.bestDay.name):"—"}</b></div><div><small>Самая стабильная · 28 дней</small><b>${a.stable?htmlEscape(a.stable.name)+" · "+percent(a.stable.percent):"—"}</b></div><div><small>Требует внимания · 28 дней</small><b>${a.attention?htmlEscape(a.attention.name)+" · "+percent(a.attention.percent):"—"}</b></div></div>
  <div class="intel-block"><b>Серии по привычкам</b>${a.perHabit.length?a.perHabit.map(p=>`<div class="intel-streak"><span>${htmlEscape(p.name)}</span><b>${p.current} / ${p.best}</b></div>`).join(""):"<p>Добавь первую привычку.</p>"}<small>Текущая / максимальная за всю историю, дней</small></div>
  <div class="intel-insights"><b>Твои наблюдения</b>${a.insights.map(s=>`<p>${htmlEscape(s)}</p>`).join("")}</div>
  <small class="intel-foot">Сравниваются одинаковые прошедшие дни. Паузы и дни без плана исключены. Для числовых привычек учитывается заданная цель. Аналитика не меняет прогресс горы или награды.</small>
 </div>`;
}
export function refreshIntelligence(container,habits,entries,pauses) {
 const panel=container.querySelector("#habit-intelligence");if(!panel)return;
 const next=intelligenceHtml(computeIntelligence(habits,entries,pauses));
 if(panel._lastHtml===next)return;
 const focus=panel.contains(document.activeElement);
 const oldRate=parseInt(panel.querySelector(".intel-week strong")?.textContent,10);
 const oldBars=[...panel.querySelectorAll(".intel-track b")].map(b=>Number(b.style.getPropertyValue("--value")));
 panel.innerHTML=next;panel._lastHtml=next;
 const rate=panel.querySelector(".intel-week strong"),target=parseInt(rate.textContent,10);
 if(Number.isFinite(target)&&Number.isFinite(oldRate)&&oldRate!==target)animateNumber(rate,target,"%",oldRate);
 // Existing graphs change from their prior value; don't replay all bars
 // from zero when one mark updates. The disclosure remains open.
 if(oldBars.length){
  [...panel.querySelectorAll(".intel-track b")].forEach((bar,i)=>{
   if(oldBars[i]===undefined)return;
   const value=Number(bar.style.getPropertyValue("--value"));
   bar.style.animation="none";
   if(value!==oldBars[i]&&motionAllowed(bar)&&bar.animate)bar.animate([{transform:"scaleY("+oldBars[i]+")"},{transform:"scaleY("+value+")"}],{duration:340,easing:"cubic-bezier(.2,.75,.25,1)"});
  });
 }
 if(focus)panel.querySelector("summary").focus();
}
