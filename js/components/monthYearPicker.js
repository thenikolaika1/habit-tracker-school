// Shared presentation-only date picker. It never reads or writes storage.
// Callers define their own browsing bounds and apply the chosen period.
import { todayParts, monthLabel } from "../logic/dateUtils.js";
import { uiIcon } from "../uiIcons.js";
const months = Array.from({length:12},(_,i)=>monthLabel(2026,i).split(" ")[0]);
const icon = name=>uiIcon(name);
const left = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>';
const calendar = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h2m-8 3h3"/></svg>';
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
export const yearBlock=year=>Math.floor(year/12)*12;
export function datePickerRules({minYear=100,maxYear=9999,maxMonth=null,allowedYears=null}={}){
 const allowed=allowedYears?new Set(allowedYears):null;
 const yearAllowed=y=>Number.isInteger(y)&&y>=minYear&&y<=maxYear&&(!allowed||allowed.has(y));
 const monthAllowed=(y,m)=>yearAllowed(y)&&Number.isInteger(m)&&m>=0&&m<12&&(!maxMonth||y*12+m<=maxMonth.year*12+maxMonth.month);
 const adjacentYear=(y,direction)=>{
  for(let n=y+direction;n>=minYear&&n<=maxYear;n+=direction)if(yearAllowed(n))return n;
  return null;
 };
 return {minYear,maxYear,yearAllowed,monthAllowed,adjacentYear};
}
export function pickerButton(id,label,extra=""){
 return `<button type="button" id="${id}" class="date-picker-trigger ${extra}" aria-haspopup="dialog" aria-expanded="false" data-picker-caption="${label}" aria-label="${label}"><span class="date-picker-label"></span>${icon("down")}</button>`;
}
export function setPickerLabel(trigger,label){
 trigger.querySelector(".date-picker-label").textContent=label;
 trigger.setAttribute("aria-label",trigger.dataset.pickerCaption+": "+label);
}
export function wireDatePicker(trigger,options){
 if(!trigger)return;
 trigger.onclick=()=>openDatePicker(trigger,options());
}
let active=null;
export function openDatePicker(trigger,options){
 if(active||!trigger?.isConnected)return;
 const mode=options.mode==="year"?"year":"month", now=todayParts(),selected={...options.value};
 const rules=datePickerRules(options);
 let year=selected.year,showYears=mode==="year",block=yearBlock(year),closing=false;
 const root=document.createElement("div");
 root.className="date-picker-layer"+(mode==="year"?" is-year-only":"");
 root.innerHTML=`<div class="date-picker-backdrop"></div><section class="date-picker-panel" role="dialog" aria-modal="true" aria-labelledby="date-picker-title" tabindex="-1"><div class="date-picker-grab" aria-hidden="true"></div><header class="date-picker-head"><div class="date-picker-emblem">${calendar}</div><div><small>HABIT MOUNTAIN</small><h2 id="date-picker-title">${mode==="year"?"Выбор года":"Выбор месяца"}</h2></div><button type="button" class="date-picker-close" aria-label="Закрыть">${icon("close")}</button></header><div class="date-picker-body"></div></section>`;
 document.body.append(root);
 const panel=root.querySelector(".date-picker-panel"),body=root.querySelector(".date-picker-body"),app=document.getElementById("app"),wasInert=app?.inert;
 const mobile=matchMedia("(max-width: 600px), (pointer: coarse)");
 if(app)app.inert=true;
 trigger.setAttribute("aria-expanded","true");
 active=root;
 let closeTimer;
 function position(){
  if(closing)return;
  root.classList.toggle("is-sheet",mobile.matches);
  if(mobile.matches){panel.style.left="";panel.style.top="";return;}
  if(!trigger.isConnected){close();return;}
  const r=trigger.getBoundingClientRect();
  const w=panel.offsetWidth,h=panel.offsetHeight;
  panel.style.left=Math.round(Math.max(12,Math.min(innerWidth-w-12,r.right-w)))+"px";
  const below=r.bottom+8,above=r.top-h-8;
  panel.style.top=Math.round(Math.max(12,Math.min(innerHeight-h-12,below+h<=innerHeight-12?below:above>=12?above:below)))+"px";
 }
 function restoreFocus(){
  const target=trigger.isConnected?trigger:document.getElementById(trigger.id);
  if(target){target.setAttribute("aria-expanded","false");target.focus({preventScroll:true});}
 }
 function close(choice){
  if(closing)return;closing=true;
  document.removeEventListener("keydown",keys);window.removeEventListener("resize",position);window.removeEventListener("hashchange",routeClose);mobile.removeEventListener?.("change",position);
  root.classList.add("is-closing");trigger.setAttribute("aria-expanded","false");
  if(app)app.inert=Boolean(wasInert);
  const done=()=>{clearTimeout(closeTimer);root.remove();active=null;if(choice)options.onSelect(choice);restoreFocus();};
  if(reduced())done();else closeTimer=setTimeout(done,205);
 }
 function routeClose(){close();}
 function choose(value){
  if(closing||root.classList.contains("is-choosing"))return;
  const chosen=body.querySelector(mode==="year"?`[data-year="${value.year}"]`:`[data-month="${value.month}"]`);
  const previous=body.querySelector(".is-selected"),indicator=body.querySelector(".date-picker-selection");
  if(chosen&&indicator){
   indicator.style.transform=`translate(${chosen.offsetLeft}px,${chosen.offsetTop}px)`;
   indicator.style.width=chosen.offsetWidth+"px";indicator.style.height=chosen.offsetHeight+"px";indicator.classList.add("is-visible");
   previous?.classList.remove("is-selected");chosen.classList.add("is-selected");
  }
  root.classList.add("is-choosing");
  if(reduced())close(value);else setTimeout(()=>close(value),120);
 }
 function selectFocus(){
  const focus=body.querySelector(".is-selected:not(:disabled)")||body.querySelector(".is-current:not(:disabled)")||body.querySelector(".date-picker-cell:not(:disabled)");
  (focus||panel).focus({preventScroll:true});
 }
 function draw({focus=false,direction=0}={}){
  const isYears=showYears,begin=block,end=block+11;
  const prev=isYears&&mode!=="year"?begin>rules.minYear:rules.adjacentYear(year,-1)!==null;
  const next=isYears&&mode!=="year"?end<rules.maxYear:rules.adjacentYear(year,1)!==null;
  const values=mode==="year"?[...new Set(options.allowedYears??[year])].filter(rules.yearAllowed).sort((a,b)=>a-b):Array.from({length:12},(_,i)=>isYears?begin+i:i);
  const grid=values.map(n=>{
   const valid=isYears?rules.yearAllowed(n):rules.monthAllowed(year,n);
   const picked=isYears?n===year:year===selected.year&&n===selected.month;
   const current=isYears?n===now.year:year===now.year&&n===now.month;
   return `<button type="button" class="date-picker-cell ${picked?"is-selected":""} ${current?"is-current":""}" ${isYears?"data-year":"data-month"}="${n}" aria-pressed="${picked}" ${current?'aria-current="date"':""} ${valid?"":"disabled"}>${isYears?n:months[n]}</button>`;
  }).join("");
  body.innerHTML=`<div class="date-picker-year-nav"><button type="button" class="date-picker-arrow" data-dir="-1" aria-label="${isYears?"Предыдущие годы":"Предыдущий год"}" ${prev?"":"disabled"}>${left}</button>${mode==="year"?`<div class="date-picker-year-title"><strong>${year}</strong><small>Доступные годы</small></div>`:`<button type="button" class="date-picker-year-title" aria-label="${isYears?"Годы":"Быстрый выбор года"}"><strong>${isYears?begin+"–"+end:year}</strong><small>${isYears?"Выберите год":"Выбрать год"} ${icon("down")}</small></button>`}<button type="button" class="date-picker-arrow" data-dir="1" aria-label="${isYears?"Следующие годы":"Следующий год"}" ${next?"":"disabled"}>${icon("chevron")}</button></div><div class="date-picker-grid" aria-label="${isYears?"Годы":"Месяцы"}"><i class="date-picker-selection" aria-hidden="true"></i>${grid}</div><footer><button type="button" class="date-picker-now">${calendar}<span>${mode==="year"?"Текущий год":"Текущий месяц"}</span></button><small>${isYears?"Выберите год":"Выберите месяц"} · ${mode==="year"?"коллекция":"календарь"}</small></footer>`;
  const selectedCell=body.querySelector(".is-selected:not(:disabled)"),indicator=body.querySelector(".date-picker-selection");
  position();
  if(selectedCell){indicator.style.transform=`translate(${selectedCell.offsetLeft}px,${selectedCell.offsetTop}px)`;indicator.style.width=selectedCell.offsetWidth+"px";indicator.style.height=selectedCell.offsetHeight+"px";indicator.classList.add("is-visible");}
  if(direction&&!reduced())body.querySelector(".date-picker-grid").animate([{opacity:.4,transform:`translateX(${direction*9}px)`},{opacity:1,transform:"none"}],{duration:170,easing:"ease-out"});
  body.querySelectorAll(".date-picker-arrow").forEach(b=>b.onclick=()=>{
   const d=Number(b.dataset.dir);if(mode==="year"){const nextYear=rules.adjacentYear(year,d);if(nextYear!==null)choose({year:nextYear});return;}if(showYears)block+=12*d;else year=rules.adjacentYear(year,d)??year;
   draw({direction:d});const btn=body.querySelector(`[data-dir="${d}"]`);if(!btn.disabled)btn.focus({preventScroll:true});else selectFocus();
  });
  body.querySelector(".date-picker-year-title").onclick=()=>{if(mode==="year")return;showYears=!showYears;block=yearBlock(year);draw({focus:true});};
  body.querySelectorAll(".date-picker-cell").forEach(b=>b.onclick=()=>{
   if(isYears){const y=Number(b.dataset.year);if(!rules.yearAllowed(y))return;if(mode==="year")choose({year:y});else{year=y;showYears=false;draw({focus:true,direction:1});}}
   else{const m=Number(b.dataset.month);if(rules.monthAllowed(year,m))choose({year,month:m});}
  });
  body.querySelector(".date-picker-now").onclick=()=>{if(mode==="year"&&rules.yearAllowed(now.year))close({year:now.year});else if(mode==="month"&&rules.monthAllowed(now.year,now.month))close({year:now.year,month:now.month});};
  if(focus)selectFocus();
 }
 function keys(e){
  if(e.key==="Escape"){e.preventDefault();close();return;}
  if(e.key==="Tab"){
   const controls=[...panel.querySelectorAll("button:not(:disabled)")];if(!controls.length)return;
   if((e.shiftKey&&document.activeElement===controls[0])||(!e.shiftKey&&document.activeElement===controls.at(-1))){e.preventDefault();(e.shiftKey?controls.at(-1):controls[0]).focus();}
   return;
  }
  const cell=document.activeElement.closest?.(".date-picker-cell");if(!cell)return;
  const cells=[...body.querySelectorAll(".date-picker-cell")],i=cells.indexOf(cell),step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key];
  if(step!==undefined){e.preventDefault();for(let n=i+step;n>=0&&n<cells.length;n+=step)if(!cells[n].disabled){cells[n].focus();break;}}
  else if(e.key==="Home"||e.key==="End"){e.preventDefault();const enabled=cells.filter(c=>!c.disabled);(e.key==="Home"?enabled[0]:enabled.at(-1))?.focus();}
 }
 root.querySelector(".date-picker-backdrop").onclick=()=>close();
 root.querySelector(".date-picker-close").onclick=()=>close();
 document.addEventListener("keydown",keys);window.addEventListener("resize",position);window.addEventListener("hashchange",routeClose);mobile.addEventListener?.("change",position);
 draw({focus:true});position();requestAnimationFrame(()=>root.classList.add("is-open"));
}
export function animateCalendarChange(el){
 if(el&&!reduced()&&!document.hidden&&el.animate)el.animate([{opacity:.55,transform:"translateY(4px)"},{opacity:1,transform:"none"}],{duration:170,easing:"ease-out"});
}
