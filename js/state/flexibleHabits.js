// Flexible habits deliberately live in a separate ledger. No legacy caller
// of getHabits()/getEntriesByHabit() or reward formulas can see these rows.
import {loadState,saveState,generateId} from "./storage.js";
import {todayKey,completedOn,completionBreaks,dateKeyFromDate} from "../logic/dateUtils.js";
import {validateGoal,validDate,revisionAt,canEditFlexDay,newRevision,periodForDay} from "../logic/flexibleGoals.js";
const colors=["#39733e","#3a7bd5","#997449","#7a5cd6"];
export function migrateFlexible(raw){
 const habits=[],entries={},seen=new Set((Array.isArray(raw?.habits)?raw.habits:[]).map(h=>h?.id));
 for(const h of Array.isArray(raw?.flexHabits)?raw.flexHabits:[]){
  if(!h||typeof h.id!=="string"||!/^flex_[a-z0-9]+$/i.test(h.id)||seen.has(h.id)||typeof h.name!=="string"||!h.name.trim())continue;
  const revisions=[];
  for(const r of Array.isArray(h.revisions)?h.revisions:[]){
   const g=validateGoal(r);
   if(g&&g.period!=="day"&&validDate(r.effectiveOn)&&(!revisions.length||r.effectiveOn>revisions.at(-1).effectiveOn))revisions.push({...g,effectiveOn:r.effectiveOn});
  }
  if(!revisions.length)continue;seen.add(h.id);
  const breaks=[];for(const b of Array.isArray(h.completionBreaks)?h.completionBreaks:[]){
   if(!validDate(b?.completedOn)||(b.resumedOn!==null&&(!validDate(b.resumedOn)||b.resumedOn<b.completedOn))||(breaks.length&&(!breaks.at(-1).resumedOn||b.completedOn<breaks.at(-1).resumedOn)))continue;
   breaks.push({completedOn:b.completedOn,resumedOn:b.resumedOn});
  }
  const habit={id:h.id,name:h.name.trim().slice(0,60),description:String(h.description??"").slice(0,300),createdAt:h.createdAt??revisions[0].effectiveOn+"T12:00:00",color:/^#[a-f0-9]{6}$/i.test(h.color)?h.color:colors[0],icon:typeof h.icon==="string"?h.icon:"🌱",archived:h.archived===true,deletedAt:typeof h.deletedAt==="string"&&validDate(h.deletedAt.slice(0,10))?h.deletedAt:null,completionBreaks:breaks,deletionGaps:Array.isArray(h.deletionGaps)?h.deletionGaps.filter(g=>validDate(g?.after)&&validDate(g?.before)&&g.after<=g.before):[],revisions,targetChanges:[],settlements:{},archivedOn:validDate(h.archivedOn)?h.archivedOn:null};
  for(const c of Array.isArray(h.targetChanges)?h.targetChanges:[]){
   const r=validDate(c?.date)&&periodForDay(habit,c.date,c.date);
   if(!r||c.date>todayKey()||c.from!==r.goal.target||!validateGoal({...r.goal,target:c.to})||c.from===c.to||
    (habit.targetChanges.length&&c.date<habit.targetChanges.at(-1).date))continue;
   habit.targetChanges.push({date:c.date,from:c.from,to:c.to});
  }
  for(const [start,r] of Object.entries(h.settlements??{})){
   const period=validDate(start)&&periodForDay(habit,start,r?.end);
   if(!period||period.start!==start||period.end!==r?.end||!validDate(r.first)||r.first<start||r.first>r.end||
    r.target!==period.goal.target||r.rewardTarget!==period.rewardTarget||!Number.isFinite(r.actual)||r.actual<0||
    (period.goal.kind==="count"&&!Number.isSafeInteger(r.actual)))continue;
   habit.settlements[start]={end:r.end,first:r.first,target:r.target,rewardTarget:r.rewardTarget,actual:r.actual};
  }
  habits.push(habit);const bucket={};
  for(const [day,value] of Object.entries(raw.flexEntries?.[h.id]??{})){
   const g=validDate(day)&&revisionAt(habit,day);
   if(g&&typeof value==="number"&&Number.isFinite(value)&&value>0&&value<=1e9&&(g.kind!=="count"||Number.isSafeInteger(value)))bucket[day]=value;
  }
  entries[h.id]=bucket;
 }
 return {flexHabits:habits,flexEntries:entries};
}
export function getFlexHabits({includeDeleted=false,includeCompleted=false,includeArchived=false}={}){
 return (loadState().flexHabits??[]).filter(h=>(includeDeleted||!h.deletedAt)&&(includeCompleted||!completedOn(h))&&(includeArchived||!h.archived));
}
export function getFlexHabit(id){return (loadState().flexHabits??[]).find(h=>h.id===id)??null;}
export function getFlexEntries(id){return loadState().flexEntries?.[id]??{};}
export function makeFlexHabit(input,day=todayKey()){
 const g=validateGoal(input);if(!g||g.period==="day"||!String(input.name??"").trim())return null;
 return {id:generateId("flex"),name:String(input.name).trim().slice(0,60),description:String(input.description??"").trim().slice(0,300),createdAt:new Date().toISOString(),color:input.color??colors[(loadState().flexHabits??[]).length%colors.length],icon:input.icon??"🌱",archived:false,deletedAt:null,completionBreaks:[],deletionGaps:[],targetChanges:[],settlements:{},archivedOn:null,revisions:[{...g,effectiveOn:day}]};
}
export function addFlexHabit(input){
 const habit=makeFlexHabit(input);if(!habit)return null;const s=loadState();
 return saveState({...s,flexHabits:[...(s.flexHabits??[]),habit],flexEntries:{...s.flexEntries,[habit.id]:{}}},{requirePersistence:true})?habit:null;
}
export function updateFlexHabit(id,input){
 const habit=getFlexHabit(id);if(!habit||habit.deletedAt||completedOn(habit))return false;
 const today=todayKey(),goal=validateGoal(input),current=periodForDay(habit,today);
 if(!goal||!current||habit.settlements?.[current.start]||goal.period==="day"||!String(input.name??"").trim())return false;
 const same=goal.period===current.goal.period&&goal.kind===current.goal.kind&&goal.unit===current.goal.unit;
 let revisions=habit.revisions,targetChanges=habit.targetChanges??[];
 if(same){
  if(goal.target!==current.goal.target)targetChanges=[...targetChanges,{date:today,from:current.goal.target,to:goal.target}];
  // Preserve a separately scheduled structural change when editing today's numeric target or the habit name.
 }else revisions=newRevision(habit,input,today);
 if(!revisions)return false;
 return patch(id,{name:String(input.name).trim().slice(0,60),description:String(input.description??"").trim().slice(0,300),revisions,targetChanges});
}
function patch(id,change){
 const s=loadState(),h=getFlexHabit(id);if(!h)return false;
 return saveState({...s,flexHabits:s.flexHabits.map(x=>x.id===id?{...x,...change}:x)},{requirePersistence:true});
}
export function setFlexEntry(id,day,value){
 const s=loadState(),habit=getFlexHabit(id);
 if(!habit||!canEditFlexDay(habit,day,s.meta.globalPauses))return false;
 const g=revisionAt(habit,day),bucket={...getFlexEntries(id)};
 if(value===null||value===0||value===""){delete bucket[day];}
 else {const n=Number(value);if(!Number.isFinite(n)||n<=0||n>1e9||g.kind==="count"&&!Number.isSafeInteger(n))return false;bucket[day]=n;}
 return saveState({...s,flexEntries:{...s.flexEntries,[id]:bucket}},{requirePersistence:true});
}
export function completeFlexHabit(id){
 const h=getFlexHabit(id);if(!h||h.deletedAt||h.archived||completedOn(h))return false;
 const day=todayKey(),breaks=completionBreaks(h);if(breaks.at(-1)&&day<(breaks.at(-1).resumedOn??breaks.at(-1).completedOn))return false;
 return patch(id,{completionBreaks:[...breaks,{completedOn:day,resumedOn:null}]});
}
export function resumeFlexHabit(id){
 const h=getFlexHabit(id);if(!h||h.deletedAt||h.archived||!completedOn(h)||todayKey()<completedOn(h))return false;
 const breaks=[...completionBreaks(h)];breaks[breaks.length-1]={...breaks.at(-1),resumedOn:todayKey()};
 return patch(id,{completionBreaks:breaks});
}
export function archiveFlexHabit(id){return patch(id,{archived:true,archivedOn:todayKey()});}
export function deleteFlexHabit(id){return patch(id,{deletedAt:new Date().toISOString()});}
export function restoreFlexHabit(id){
 const h=getFlexHabit(id);if(!h?.deletedAt)return false;
 const after=dateKeyFromDate(new Date(h.deletedAt)),before=todayKey(),deletionGaps=[...(h.deletionGaps??[])];if(after<before)deletionGaps.push({after,before});
 return patch(id,{deletedAt:null,deletionGaps});
}
export function deleteFlexPermanently(id){
 const s=loadState();if(!getFlexHabit(id)?.deletedAt)return false;const entries={...s.flexEntries};delete entries[id];
 return saveState({...s,flexHabits:s.flexHabits.filter(h=>h.id!==id),flexEntries:entries},{requirePersistence:true});
}
