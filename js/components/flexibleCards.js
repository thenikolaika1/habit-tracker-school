import {getFlexHabits,getFlexHabit,getFlexEntries,setFlexEntry} from "../state/flexibleHabits.js";
import {flexContext,flexLifetime} from "../logic/flexibleAscent.js";
import {flexibleResult,revisionAt,canEditFlexDay,PERIODS,dailyGoalAt} from "../logic/flexibleGoals.js";
import {loadState} from "../state/storage.js";
import {todayKey} from "../logic/dateUtils.js";
import {openModal} from "./modal.js";
import {showToast} from "./toast.js";
import {uiIcon} from "../uiIcons.js";
import {completionHaptic,motionAllowed,animateNumber} from "./motion.js";
import {todayAvatarIcon} from "../illustrations.js";
import {getNumericTotal} from "../logic/completion.js";
export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const simpleDate=s=>s.slice(8)+"."+s.slice(5,7);
export const formatValue=n=>String(Math.round(n*1000000)/1000000).replace(".",",");
export function dailyLocalProgress(habit,value,day=todayKey()){
 const g=dailyGoalAt(habit,day);if(!(g.target>0))return "";
 const actual=habit.type==="boolean"?(value===true?1:0):getNumericTotal(value);
 return `<div class="smart-local-daily"><span>Цель: ${formatValue(actual)} / ${formatValue(g.target)} ${esc(g.unit)}</span><div class="smart-track"><i style="--smart-fill:${Math.min(1,actual/g.target)}"></i></div></div>`;
}
export function periodSummaryHtml(result){
 if(!result)return "";
 const {goal,actual,percent,reached,remaining,start,end}=result;
 return `<div class="smart-period-summary"><div class="smart-period-top"><span class="smart-period-pill">${goal.period==="week"?"Неделя":"Месяц"} · ${simpleDate(start)}–${simpleDate(end)}</span><span class="smart-period-state ${reached?"is-reached":""}">${reached?uiIcon("check")+" Цель достигнута":remaining?`${remaining} дн. включая сегодня`:"Период завершён"}</span></div><div class="smart-value"><strong>${formatValue(actual)}</strong><span> / ${formatValue(goal.target)} ${esc(goal.unit)}</span><b>${percent}%</b></div><div class="smart-track" role="progressbar" aria-label="Выполнение цели" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="--smart-fill:${Math.min(1,actual/goal.target)}"></i></div></div>`;
}
export function goalChangesHtml(habit){
 const changes=habit.targetChanges??[];
 return changes.length?`<ul class="smart-changes">${[...changes].reverse().map(c=>`<li><time datetime="${c.date}">${c.date.split("-").reverse().join(".")}</time><span>${formatValue(c.from)} → ${formatValue(c.to)} ${esc(revisionAt(habit,c.date)?.unit??"")}</span></li>`).join("")}</ul>`:'<p class="smart-disclaimer">Изменений цели пока нет.</p>';
}
export function flexCardHtml(habit,{edit=false}={}){
 const today=todayKey(),result=flexibleResult(habit,getFlexEntries(habit.id),today),can=canEditFlexDay(habit,today,loadState().meta.globalPauses);
 const pending=habit.revisions.find(r=>r.effectiveOn>today);
 const latest=habit.targetChanges?.at(-1);
 const series=flexLifetime({...flexContext(loadState()),habits:[habit]}).streaks[habit.id]?.series??0;
 return `<article class="smart-card ${result?.reached?"is-reached":""}" data-flex-id="${esc(habit.id)}"><div class="smart-card-head">${todayAvatarIcon(habit)}<div><${edit?"h2":"h3"}>${esc(habit.name)}</${edit?"h2":"h3"}><small>${result?result.goal.kind==="count"?"Количество выполнений":"Накопительная цель":"Цель ещё не началась"}</small></div>${edit?`<button class="smart-icon-button" data-flex-edit="${esc(habit.id)}" aria-label="Изменить гибкую привычку">${uiIcon("page")}</button>`:""}</div>${periodSummaryHtml(result)}${latest?`<p class="smart-pending">Цель изменена: ${formatValue(latest.from)} → ${formatValue(latest.to)} ${esc(result?.goal.unit??"")} · ${simpleDate(latest.date)}</p>`:""}${result?`<p class="smart-disclaimer">Дедлайн: ${simpleDate(result.end)} · ${result.end===today?"Сегодня учитывается в итогах дня":"Влияет на восхождение"}${result.rewardTarget>result.goal.target?" · Для награды: "+formatValue(result.rewardTarget)+" "+esc(result.goal.unit):""}</p>`:""}<details class="smart-goal-details"><summary>Серия и изменения</summary><p>Успешных ${result?.goal.period==="week"?"недель":"месяцев"} подряд: <b>${series}</b></p>${goalChangesHtml(habit)}</details>${pending?`<p class="smart-pending">Новая цель с ${simpleDate(pending.effectiveOn)}: ${formatValue(pending.target)} ${esc(pending.unit)} / ${PERIODS[pending.period]}</p>`:""}<div class="smart-actions"><a class="btn" href="#/habits/${encodeURIComponent(habit.id)}">История ${uiIcon("chevron")}</a><button type="button" class="btn btn-primary" data-flex-log="${esc(habit.id)}" ${can?"":"disabled"}>${uiIcon("plus")} Внести за день</button></div></article>`;
}
export function wireFlexCards(container,edit){
 container.querySelectorAll("[data-flex-log]").forEach(b=>b.onclick=()=>openFlexDay(b.dataset.flexLog,todayKey()));
 if(edit)container.querySelectorAll("[data-flex-edit]").forEach(b=>b.onclick=()=>edit(b.dataset.flexEdit));
}
export function renderFlexibleSection(container){
 const root=container.querySelector("#smart-flex-section");if(!root)return;
 const habits=getFlexHabits();
 if(!habits.length){root.innerHTML="";return;}
 const wasOpen=root.querySelector("details")?.open??true;
 root.innerHTML=`<details class="smart-section" ${wasOpen?"open":""}><summary><span>${uiIcon("target")} Гибкие цели</span><small>${habits.length}</small></summary><p class="smart-disclaimer">Свободный график. Вклад в гору накапливается; цель учитывается в итогах дня на дедлайне.</p><div class="smart-list">${habits.map(h=>flexCardHtml(h)).join("")}</div></details>`;
 wireFlexCards(root);
}
export function openFlexDay(id,day){
 const habit=getFlexHabit(id);if(!habit)return;const g=revisionAt(habit,day),can=canEditFlexDay(habit,day,loadState().meta.globalPauses);if(!g||!can)return;
 const old=getFlexEntries(id)[day]??0;
 openModal({title:habit.name,bodyHtml:`<p class="smart-disclaimer">Результат за ${simpleDate(day)}.${g.kind==="count"?" Укажи общее количество выполнений за день.":" Укажи итоговое значение за день — оно суммируется за период."}</p><form id="flex-day-form"><label for="flex-day-value">${esc(g.unit)} за день</label><div class="smart-stepper"><button type="button" id="flex-minus" class="btn" aria-label="Уменьшить">−</button><input id="flex-day-value" type="number" inputmode="${g.kind==="count"?"numeric":"decimal"}" min="0" max="1000000000" step="${g.kind==="count"?"1":"any"}" value="${old}" required><button type="button" id="flex-plus" class="btn" aria-label="Увеличить">+</button></div><p id="flex-day-error" role="status"></p><div class="modal-actions"><button class="btn btn-primary btn-block" type="submit">Сохранить результат</button><button class="btn btn-block" type="button" id="flex-clear">Удалить отметку</button></div></form>`,onMount:(sheet,close)=>{
  const input=sheet.querySelector("#flex-day-value"),error=sheet.querySelector("#flex-day-error");
  sheet.querySelector("#flex-minus").onclick=()=>input.value=Math.max(0,(Number(input.value)||0)-1);
  sheet.querySelector("#flex-plus").onclick=()=>input.value=Math.min(1e9,(Number(input.value)||0)+1);
  function apply(value){
   const before=flexibleResult(habit,getFlexEntries(id),day);
   if(!setFlexEntry(id,day,value)){error.textContent="Не удалось сохранить. Проверь значение и доступность дня.";return;}
   const after=flexibleResult(getFlexHabit(id),getFlexEntries(id),day);close();
   const card=document.querySelector(`[data-flex-id="${id}"]`),valueEl=card?.querySelector(".smart-value strong"),bar=card?.querySelector(".smart-track i");
   if(card&&after&&before&&motionAllowed(card)){
    if(Number.isInteger(after.actual)&&Number.isInteger(before.actual))animateNumber(valueEl,after.actual,"",before.actual);
    if(bar){bar.style.animation="none";bar.animate([{transform:"scaleX("+Math.min(1,before.actual/before.goal.target)+")"},{transform:"scaleX("+Math.min(1,after.actual/after.goal.target)+")"}],{duration:290,easing:"cubic-bezier(.2,.75,.25,1)"});}
   }
   if(after?.reached&&!before?.reached){completionHaptic();showToast("Цель достигнута!","check");if(card&&motionAllowed(card))card.animate([{transform:"scale(.98)"},{transform:"scale(1.015)"},{transform:"scale(1)"}],{duration:330,easing:"ease-out"});}
  }
  sheet.querySelector("#flex-day-form").onsubmit=e=>{e.preventDefault();if(input.reportValidity())apply(Number(input.value));};
  sheet.querySelector("#flex-clear").onclick=()=>apply(null);
 }});
}
