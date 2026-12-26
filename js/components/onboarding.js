// An isolated, interactive seven-step demonstration. Nothing enters the
// real store until a user explicitly chooses "create" on the final step.
// Replayed tours never offer to write habits, marks or points.
import { loadState,saveState } from "../state/storage.js";
import { addHabit } from "../state/habits.js";
import { buildMountainSvg,setMountainProgress,syncLivingWorld } from "../mountainSvg.js";
import { uiIcon } from "../uiIcons.js";
import { summitMedal } from "./summitCard.js";
import { todayKey,isGlobalPauseDay } from "../logic/dateUtils.js";
const steps=[
 ["Твоя живая гора","Каждый день — новый шаг. Пейзаж меняется со временем суток, а лес и свет оживают по мере восхождения."],
 ["Маленькие шаги, большая цель","Отмечай привычки каждый день. Когда выполнено больше половины плана, ты продвигаешься по маршруту. Каждый месяц — новое восхождение."],
 ["Создай первую привычку","Придумай простое действие, которое хочешь повторять каждый день. Пока это черновик обучения."],
 ["Попробуй первую отметку","Нажми на отметку в учебной карточке. Это демонстрация, реальные данные не изменятся."],
 ["Начало восхождения","Вот так движение маркера и изменение пейзажа отражают прогресс. В реальном приложении результат зависит от твоих отметок."],
 ["Собирай вершины","Выполняй испытания, открывай достижения и добавляй сезонные медали за подтверждённое завершение горы."],
 ["Твой путь начинается","Теперь ты знаешь, как работает Habit Mountain. Продолжай в своём темпе."]
];
let active=null, previousFocus=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function startOnboarding({force=false}={}){
 const state=loadState();if(active||(!force&&state.meta.onboardingCompleted))return;
 active={step:0,name:"",done:false,replay:force||state.habits.length>0||state.flexHabits.length>0};
 previousFocus=document.activeElement;document.getElementById("app").inert=true;syncLivingWorld();mount();
 document.addEventListener("keydown",keyHandler);
}
export function onOnboardingTick(){} // App render hook retained for compatibility.
export function skipOnboarding(){finish(false);}
function keyHandler(e){
 if(e.key==="Escape"){e.preventDefault();finish(false);return;}
 if(e.key!=="Tab")return;
 const controls=[...document.querySelectorAll("#onboarding-root button:not(:disabled),#onboarding-root input:not(:disabled)")];
 if(controls.length&&((e.shiftKey&&document.activeElement===controls[0])||(!e.shiftKey&&document.activeElement===controls.at(-1)))){
  e.preventDefault();(e.shiftKey?controls.at(-1):controls[0]).focus();
 }
}
function finish(create,mark=false){
 if(!active)return;
 const state=loadState();
 if(create&&!active.replay&&!state.habits.length&&!state.flexHabits.length&&active.name.trim()){
  const habit=addHabit({name:active.name.trim(),type:"boolean"},{requirePersistence:true,markToday:mark,finishOnboarding:true});
  if(!habit){document.querySelector("#tour-status").textContent="Не удалось сохранить привычку. Проверь свободное место и попробуй снова.";return;}
 }else if(!state.meta.onboardingCompleted&&!saveState({...state,meta:{...state.meta,onboardingCompleted:true}},{requirePersistence:true})){
  document.querySelector("#tour-status").textContent="Не удалось сохранить завершение обучения. Попробуй ещё раз.";return;
 }
 active=null;document.removeEventListener("keydown",keyHandler);
 document.getElementById("onboarding-root").innerHTML="";document.getElementById("app").inert=false;syncLivingWorld();
 if(create)location.hash="#/progress";else previousFocus?.isConnected&&previousFocus.focus();
}
function mountain(progress) {
 return buildMountainSvg(progress).replace(/(id="|href="#|url\(#)([\w-]+)/g,"$1tour-scene-$2");
}
function mount(){
 const root=document.getElementById("onboarding-root"),step=active.step;
 const [title,description]=steps[step];
 const demo=step===0||step===1||step===4? `<div class="tour-landscape">${mountain(step===4?0:step===1?.25:0)}<small>Демонстрационный пейзаж</small></div>`
  :step===2?`<div class="tour-demo"><label for="tour-name">Название привычки</label><input id="tour-name" type="text" maxlength="60" autocomplete="off" placeholder="Например, читать 10 минут" value="${esc(active.name)}"><div class="tour-suggestions">${["Читать 10 минут","Пить воду","Прогулка"].map(n=>`<button type="button" class="btn tour-suggestion">${n}</button>`).join("")}</div></div>`
  :step===3?`<div class="tour-demo tour-habit"><div><small>Учебная привычка</small><b>${esc(active.name)}</b></div><button id="tour-mark" type="button" class="today-check ${active.done?"is-done":""}" aria-pressed="${active.done}" aria-label="Отметить в обучении">${uiIcon(active.done?"check":"plus")}</button></div>`
  :step===5?`<div class="tour-medals">${["01","06","10"].map(m=>summitMedal("2026-"+m,"tour")).join("")}</div>`
  :`<div class="tour-done">${uiIcon("check")}</div>`;
 const allowSave=step===6&&!active.replay&&!loadState().habits.length&&!loadState().flexHabits.length;
 const paused=isGlobalPauseDay(loadState().meta.globalPauses,todayKey());
 root.innerHTML=`<div class="living-tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
 <div class="tour-card"><header class="tour-top"><span>HABIT MOUNTAIN <b>3.0</b></span><span>${step+1} / 7</span></header>
 <div class="tour-steps" aria-label="Шаг ${step+1} из 7">${steps.map((_,i)=>`<i class="${i<=step?"filled":""}"></i>`).join("")}</div>
 <div class="tour-body">${demo}<h1 id="tour-title">${title}</h1><p>${description}</p>
 ${allowSave?`<label class="tour-consent"><input id="tour-real-mark" type="checkbox" ${paused?"disabled":""}> <span>${paused?"Сегодня пауза — отметку сделать нельзя.":"Я действительно выполнил эту привычку сегодня. Сохранить отметку."}</span></label>`:""}
 <p id="tour-status" role="status"></p></div>
 <div class="tour-actions">${step===6?`${allowSave?'<button id="tour-create" class="btn btn-primary btn-block">Создать привычку</button>':""}<button id="tour-finish" class="btn ${allowSave?"":"btn-primary"} btn-block">${allowSave?"Завершить без создания":"Готово"}</button>`:`<button id="${step===0?"onboarding-start-btn":"tour-next"}" class="btn btn-primary btn-block" ${step===2&&!active.name.trim()||step===3&&!active.done?"disabled":""}>${step===0?"Начать восхождение":"Далее"}</button>`}
 <div class="tour-footer">${step>0?'<button id="tour-back" class="btn">Назад</button>':"<span></span>"}<button id="onboarding-welcome-skip-btn" class="btn">Пропустить</button></div></div>
 </div></div>`;
 const q=id=>root.querySelector(id);
 const next=q("#tour-next")||q("#onboarding-start-btn");
 if(next)next.onclick=()=>{active.step++;mount();};
 q("#onboarding-welcome-skip-btn").onclick=skipOnboarding;
 if(q("#tour-back"))q("#tour-back").onclick=()=>{active.step--;mount();};
 if(q("#tour-finish"))q("#tour-finish").onclick=()=>finish(false);
 if(q("#tour-create"))q("#tour-create").onclick=()=>finish(true,Boolean(q("#tour-real-mark")?.checked));
 if(step===2){
  const input=q("#tour-name");const update=()=>{active.name=input.value;next.disabled=!active.name.trim();};
  input.oninput=update;root.querySelectorAll(".tour-suggestion").forEach(btn=>btn.onclick=()=>{input.value=btn.textContent;update();});
 }
 if(step===3)q("#tour-mark").onclick=()=>{active.done=!active.done;mount();q("#tour-mark").focus();};
 const svg=q(".tour-landscape svg");if(svg){setMountainProgress(svg,step===1?.25:0);if(!document.hidden)svg.classList.add("world-moving");if(step===4)requestAnimationFrame(()=>{if(svg.isConnected)setMountainProgress(svg,.25);});}
 if(step!==2)q("#tour-title").setAttribute("tabindex","-1"),q("#tour-title").focus({preventScroll:true});
}
document.addEventListener("visibilitychange",()=>{document.querySelector("#onboarding-root .living-world")?.classList.toggle("world-moving",!document.hidden);});
