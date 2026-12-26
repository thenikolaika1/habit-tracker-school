import {flexContext,flexLifetime,flexPeriodsInRange} from "../logic/flexibleAscent.js";
import {getFlexHabit,getFlexEntries} from "../state/flexibleHabits.js";
import {loadState} from "../state/storage.js";
import {buildMonthGrid,monthLabel,prevMonth,nextMonth,todayParts,todayKey,formatDateKey,daysInMonth,completedOn,isGlobalPauseDay} from "../logic/dateUtils.js";
import {monthPeriods,canEditFlexDay,revisionAt,flexibleResult} from "../logic/flexibleGoals.js";
import {pickerButton,setPickerLabel,wireDatePicker,animateCalendarChange} from "../components/monthYearPicker.js";
import {periodSummaryHtml,goalChangesHtml,openFlexDay,esc,formatValue} from "../components/flexibleCards.js";
import {heroIllustrationForHabit,wirePhotoFallback} from "../illustrations.js";
import {uiIcon} from "../uiIcons.js";
const selected=new Map();
const weekdays=["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
export function renderFlexibleCalendar(container,id){
 const h=getFlexHabit(id);if(!h){location.hash="#/habits";return;}
 if(!selected.has(id))selected.set(id,todayParts());const vm=selected.get(id),entries=getFlexEntries(id),pauses=loadState().meta.globalPauses;
 const ctx={...flexContext(loadState()),habits:[h]};
 const periods=flexPeriodsInRange(formatDateKey(vm.year,vm.month,1),formatDateKey(vm.year,vm.month,daysInMonth(vm.year,vm.month)),ctx).filter(r=>r.first<=ctx.asOf);
 const series=flexLifetime(ctx).streaks[h.id]?.series??0;
 container.innerHTML=`<section class="view view--habit-detail"><div class="habit-hero">${heroIllustrationForHabit(h)}<button type="button" class="habit-hero-back" id="calendar-back" aria-label="К привычкам">‹</button><div class="habit-hero-scrim"><h1 class="habit-hero-title">${esc(h.name)}</h1><div class="habit-hero-badges"><span class="habit-hero-badge">Гибкая цель</span>${completedOn(h)?'<span class="habit-hero-badge">Завершена</span>':""}</div></div></div>
 ${h.description?`<div class="habit-note card"><p class="habit-note-text">${esc(h.description)}</p></div>`:""}
 <p class="smart-disclaimer">Свободный график: цель влияет на гору, а в итогах дня учитывается только на дедлайне. Закрытые периоды доступны для просмотра.</p>
 <details class="smart-card smart-goal-details"><summary>Серия: ${series} успешных ${revisionAt(h,todayKey())?.period==="week"?"недель":"месяцев"} подряд · История цели</summary>${goalChangesHtml(h)}</details>
 <div class="calendar-header"><button type="button" class="calendar-nav-btn" id="cal-prev" aria-label="Предыдущий месяц">${uiIcon("chevron","calendar-arrow-prev")}</button>${pickerButton("habit-month-picker","Выбрать месяц привычки","calendar-title")}<button type="button" class="calendar-nav-btn" id="cal-next" aria-label="Следующий месяц">${uiIcon("chevron")}</button></div>
 <div class="smart-period-history">${periods.length?periods.map(r=>`<div class="smart-card">${periodSummaryHtml(r)}<p class="smart-disclaimer">Дедлайн: ${r.end.split("-").reverse().join(".")} · ${r.closed?(r.reached?"Зачтён":"Не зачтён"):"Предварительно"} · ${r.points} баллов${r.closed?"":" (без бонуса)"}</p></div>`).join(""):'<p class="smart-disclaimer">Нет активных периодов в этом месяце.</p>'}</div>
 <div class="day-pill-list smart-days" data-habit-id="${esc(id)}">${buildMonthGrid(vm.year,vm.month).filter(Boolean).map(d=>{
   const deadline=periods.find(r=>r.end===d.dateKey),g=revisionAt(h,d.dateKey),value=entries[d.dateKey]??0,locked=!canEditFlexDay(h,d.dateKey,pauses),paused=isGlobalPauseDay(pauses,d.dateKey);
   return `<button class="day-pill smart-day ${d.isToday?"is-today":""} ${value>0?"is-done":""} ${paused?"is-paused":""}" data-flex-day="${d.dateKey}" ${locked?"disabled":""}><span class="day-pill-date"><span class="day-pill-daynum">${d.day}</span><span class="day-pill-weekday">${weekdays[new Date(d.dateKey+"T12:00:00").getDay()]}</span></span><span class="day-pill-body">${deadline?'<b class="smart-deadline">Дедлайн · '+(d.isFuture?"Впереди":deadline.reached?"Зачтён":"Не зачтён")+'</b>':""}${value>0?formatValue(value)+" "+esc(g?.unit):paused?"Пауза":!g?"Нет цели":d.isFuture?"Впереди":"Нет записи"}</span><span class="day-pill-status">${value>0?uiIcon("check"):uiIcon("neutral")}</span></button>`;
 }).join("")}</div></section>`;
 wirePhotoFallback(container);container.querySelector("#calendar-back").onclick=()=>location.hash="#/habits";
 const trigger=container.querySelector("#habit-month-picker");setPickerLabel(trigger,monthLabel(vm.year,vm.month));
 const go=value=>{selected.set(id,value);renderFlexibleCalendar(container,id);animateCalendarChange(container.querySelector(".smart-days"));};
 wireDatePicker(trigger,()=>({value:selected.get(id),onSelect:go}));container.querySelector("#cal-prev").onclick=()=>go(prevMonth(vm));container.querySelector("#cal-next").onclick=()=>go(nextMonth(vm));
 container.querySelectorAll("[data-flex-day]:not(:disabled)").forEach(btn=>btn.onclick=()=>openFlexDay(id,btn.dataset.flexDay));
 const list=container.querySelector(".smart-days");let start;
 list.addEventListener("touchstart",e=>{const t=e.changedTouches[0];start={x:t.clientX,y:t.clientY,time:Date.now()};},{passive:true});
 list.addEventListener("touchend",e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5&&Date.now()-start.time<600)go(dx<0?nextMonth(vm):prevMonth(vm));start=null;},{passive:true});
}
