import {flexContext} from "../logic/flexibleAscent.js";
import { loadState, saveState } from "../state/storage.js";
import { getHabits } from "../state/habits.js";
import { getEntriesByHabit } from "../state/derive.js";
import { todayParts, monthKey, todayKey } from "../logic/dateUtils.js";
import { summitResult, recoverPastSummits } from "../logic/summits.js";
import { buildMountainSvg, setMountainProgress,syncLivingWorld } from "../mountainSvg.js";
import { summitCardHtml, saveSummitImage } from "./summitCard.js";
let active=false;

export function checkSummitCelebration() {
 if(active)return;
 const state=loadState(),t=todayParts(),key=monthKey(t.year,t.month);
 if(state.meta.summits[key])return;
 const habits=getHabits({includeDeleted:true,includeCompleted:true});
 if(!habits.length&&!state.flexHabits.length)return;
 const result=summitResult(t.year,t.month,habits,getEntriesByHabit(habits),state.meta.firstAscentStart,state.meta.globalPauses,todayKey(),flexContext(state));
 if(!result)return;
 const alreadyShown=state.meta.summitCelebrationShownMonth===key;
 const next={...state,meta:{...state.meta,summits:{...state.meta.summits,[key]:result},summitCelebrationShownMonth:key}};
 // Do not reveal an award until it survives reload. Preserve the previous
 // release's shown flag so existing users do not get a duplicate animation.
 if(!saveState(next,{requirePersistence:true}))return;
 if(!alreadyShown)showCelebration(result);
 return true;
}

function showCelebration(record){
 const root=document.getElementById("celebration-root");
 if(!root)return;
 active=true;
 const app=document.getElementById("app");if(app)app.inert=true;syncLivingWorld();
 const previousFocus=document.activeElement;
 const mountain=buildMountainSvg(.94).replace(/(id="|href="#|url\(#)([\w-]+)/g,"$1summit-scene-$2");
 root.innerHTML=`<div class="summit-celebration" role="dialog" aria-modal="true" aria-label="Вершина покорена" tabindex="-1">
  <div class="summit-cinematic"><div class="summit-landscape">${mountain}</div><div class="summit-confetti">${Array.from({length:22},(_,i)=>`<span class="confetti-piece" style="left:${(i*37)%100}%;animation-delay:${1.1+i%5*.11}s;animation-duration:2.4s;--drift:${i%2?26:-26}px;--rotate-start:${i*33}deg;background:#edcc85"></span>`).join("")}</div><div class="summit-cinematic-label"><small>ВОСХОЖДЕНИЕ ЗАВЕРШЕНО</small><h2>Вершина покорена!</h2></div><button type="button" id="summit-skip" class="btn">Пропустить анимацию</button></div>
  <div class="summit-results" hidden>${summitCardHtml(record)}<button class="btn btn-primary btn-block" id="summit-save">Сохранить изображение</button><p class="summit-save-status" role="status"></p><button class="btn btn-block" id="summit-celebration-ok">Готово</button></div></div>`;
 const dialog=root.firstElementChild,scene=dialog.querySelector(".summit-cinematic"),results=dialog.querySelector(".summit-results");
 let timer, markerTimer;
 const skip=()=>{clearTimeout(timer);clearTimeout(markerTimer);scene.querySelector("svg")?.classList.remove("world-moving");scene.hidden=true;results.hidden=false;dialog.querySelector("#summit-save").focus();};
 const close=()=>{clearTimeout(timer);clearTimeout(markerTimer);document.removeEventListener("keydown",keyHandler);document.removeEventListener("visibilitychange",visibility);root.innerHTML="";if(app)app.inert=false;syncLivingWorld();active=false;previousFocus?.isConnected&&previousFocus.focus();};
 const keyHandler=e=>{if(e.key==="Escape"){results.hidden?skip():close();}else if(e.key==="Tab"){const buttons=[...dialog.querySelectorAll("button")].filter(b=>!b.closest("[hidden]"));if(buttons.length&&((e.shiftKey&&document.activeElement===buttons[0])||(!e.shiftKey&&document.activeElement===buttons.at(-1)))){e.preventDefault();(e.shiftKey?buttons.at(-1):buttons[0]).focus();}}};
 const visibility=()=>{if(document.hidden)skip();};
 document.addEventListener("keydown",keyHandler);document.addEventListener("visibilitychange",visibility);
 dialog.querySelector("#summit-skip").onclick=skip;
 dialog.querySelector("#summit-celebration-ok").onclick=close;
 dialog.querySelector("#summit-save").onclick=async()=>{try{await saveSummitImage(record);}catch{dialog.querySelector(".summit-save-status").textContent="Не удалось сохранить изображение. Попробуйте ещё раз.";}};
 const svg=scene.querySelector("svg");
 setMountainProgress(svg,.94);
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||document.hidden){skip();return;}
 svg.classList.add("world-moving");markerTimer=setTimeout(()=>setMountainProgress(svg,1),300);
 timer=setTimeout(skip,3500);dialog.querySelector("#summit-skip").focus();
}

export function recoverSummitHistory(){
 const state=loadState(),habits=getHabits({includeDeleted:true,includeCompleted:true});
 if(!habits.length&&!state.flexHabits.length)return;
 const summits=recoverPastSummits(state.meta.summits,habits,getEntriesByHabit(habits),state.meta.firstAscentStart,state.meta.globalPauses,todayKey(),flexContext(state));
 if(Object.keys(summits).length!==Object.keys(state.meta.summits).length)
  saveState({...state,meta:{...state.meta,summits}},{requirePersistence:true});
}
