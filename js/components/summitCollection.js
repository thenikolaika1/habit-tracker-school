import {flexContext} from "../logic/flexibleAscent.js";
import { pickerButton,setPickerLabel,wireDatePicker,animateCalendarChange } from "./monthYearPicker.js";
import { loadState } from "../state/storage.js";
import { yearCollection } from "../logic/summits.js";
import { todayParts, monthLabel, todayKey } from "../logic/dateUtils.js";
import { summitMedal,summitCardHtml,saveSummitImage } from "./summitCard.js";
import { openModal } from "./modal.js";
let selectedYear=null;
const shortMonths=["Янв","Фев","Мар","Апр","Май","Июн","Июл","Авг","Сен","Окт","Ноя","Дек"];
export function renderSummitCollection(container,habits,entries) {
 const root=container.querySelector("#summit-collection");if(!root)return;
 const state=loadState(),now=todayParts(),years=new Set([now.year]);
 for(const h of [...habits,...state.flexHabits]){const y=new Date(h.createdAt).getFullYear();if(Number.isInteger(y)&&y<=now.year&&y>=1900)years.add(y);}
 for(const key of Object.keys(state.meta.summits))years.add(Number(key.slice(0,4)));
 for(const data of Object.values(entries))for(const day of Object.keys(data??{})){const y=Number(day.slice(0,4));if(y<=now.year&&y>=1900)years.add(y);}
 if(!years.has(selectedYear))selectedYear=now.year;
 const stats=yearCollection(selectedYear,state.meta.summits,habits,entries,state.meta.firstAscentStart,state.meta.globalPauses,todayKey(),flexContext(state));
 const records=stats.months.filter(m=>m.record).map(m=>m.record);
 const bestCounted=records.length?Math.max(...records.map(r=>r.bestCounted)):null,bestAny=records.length?Math.max(...records.map(r=>r.bestAny)):null;
 root.innerHTML=`<div class="collection-heading"><div><small>КОЛЛЕКЦИЯ ВОСХОЖДЕНИЙ</small><h2>Покорённые вершины</h2></div>${pickerButton("collection-year","Год коллекции")}</div>
 <div class="collection-year-stats"><div><small>Вершин за год</small><strong>${stats.count}/12</strong></div><div><small>Прогресс года</small><strong>${stats.percent===null?"—":stats.percent+"%"}</strong></div><div><small>Лучший месяц</small><strong>${stats.best?shortMonths[Number(stats.best.month.slice(5))-1]+" · "+stats.best.percent+"%":"—"}</strong></div></div>
 <div class="collection-year-meter" role="progressbar" aria-label="Прогресс года" aria-valuemin="0" aria-valuemax="100" ${stats.percent===null?'aria-valuetext="Нет данных"':`aria-valuenow="${stats.percent}"`}><span style="width:${stats.percent??0}%"></span></div>
 <div class="collection-grid">${stats.months.map((m,i)=>`<button type="button" class="collection-medal ${m.record?"is-earned":"is-unearned"}" data-month="${m.key}" aria-label="${monthLabel(selectedYear,i)}: ${m.record?"покорена":m.future?"впереди":m.progress===null?"нет данных":m.progress+"%"}">${summitMedal(m.key,"collection")}<b>${shortMonths[i]}</b><small>${m.record?m.record.conqueredOn.slice(8)+"."+m.record.conqueredOn.slice(5,7):m.future?"Впереди":m.progress===null?"—":m.progress+"%"}</small></button>`).join("")}</div>
 <div class="collection-records"><h3>Личные рекорды</h3><div><span>Лучшая серия восхождения</span><strong>${bestCounted===null?"—":bestCounted+" дн."}</strong></div><div><span>Дней с отметками подряд</span><strong>${bestAny===null?"—":bestAny+" дн."}</strong></div></div>
 <small class="collection-note">Медали выдаются только за подтверждённые 100% восхождения. Прогресс года: пройденная часть плана / общий план месяцев с данными, включая текущий.</small>
 ${stats.count?`<h3>История восхождений</h3><div class="collection-history">${stats.months.filter(m=>m.record).reverse().map(m=>`<button data-month="${m.key}" class="collection-history-row"><span>${monthLabel(selectedYear,Number(m.key.slice(5))-1)}<small>${m.record.conqueredOn.split("-").reverse().join(".")}</small></span><strong>100%</strong></button>`).join("")}</div>`:"<p class='collection-note'>Первая вершина ждёт тебя. Продолжай восхождение!</p>"}`;
 const trigger=root.querySelector("#collection-year");setPickerLabel(trigger,String(selectedYear));
 wireDatePicker(trigger,()=>({mode:"year",value:{year:selectedYear},allowedYears:[...years],minYear:Math.min(...years),maxYear:Math.max(...years),onSelect:({year})=>{selectedYear=year;renderSummitCollection(container,habits,entries);animateCalendarChange(root.querySelector(".collection-grid"));}}));
 root.querySelectorAll("[data-month]").forEach(btn=>btn.onclick=()=>{
  const month=stats.months.find(m=>m.key===btn.dataset.month),record=month.record;
  if(!record){openModal({title:monthLabel(selectedYear,Number(month.key.slice(5))-1),bodyHtml:`<div class="summit-medal-holder">${summitMedal(month.key)}</div><p class="modal-message">${month.future?"Восхождение ещё впереди.":month.progress===null?"Недостаточно данных для подтверждения восхождения.":"Прогресс: "+month.progress+"%. Медаль выдаётся только после подтверждённых 100%."}</p>`});return;}
  openModal({title:"Покорённая вершина",bodyHtml:summitCardHtml(record)+'<button id="collection-download" class="btn btn-primary btn-block">Сохранить изображение</button><p id="collection-status" role="status"></p>',onMount:sheet=>{sheet.querySelector("#collection-download").onclick=async()=>{try{await saveSummitImage(record);}catch{sheet.querySelector("#collection-status").textContent="Не удалось сохранить изображение."}}}});
 });
}
