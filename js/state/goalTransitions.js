// Explicit boundary changes create a successor instead of reinterpreting
// old boolean/numeric marks or moving them into the other ledger.
import {loadState,saveState} from "./storage.js";
import {makeDailyHabit} from "./habits.js";
import {makeFlexHabit} from "./flexibleHabits.js";
import {todayKey,completedOn,completionBreaks} from "../logic/dateUtils.js";
import {validateGoal} from "../logic/flexibleGoals.js";
export function convertGoal(sourceId,input){
 const state=loadState(),goal=validateGoal(input),day=todayKey();
 if(!goal||!String(input.name??"").trim())return null;
 const sourceFlex=state.flexHabits.find(h=>h.id===sourceId),source=sourceFlex??state.habits.find(h=>h.id===sourceId);
 if(!source||source.archived||source.deletedAt||completedOn(source))return null;
 const last=completionBreaks(source).at(-1);
 if(last&&day<(last.resumedOn??last.completedOn))return null;
 const closed={...source,completionBreaks:[...completionBreaks(source),{completedOn:day,resumedOn:null}]};
 const next={...state,meta:{...state.meta},habits:[...state.habits],flexHabits:[...state.flexHabits],flexEntries:{...state.flexEntries}};
 if(sourceFlex)next.flexHabits=next.flexHabits.map(h=>h.id===sourceId?closed:h);
 else next.habits=next.habits.map(h=>h.id===sourceId?closed:h);
 let created;
 if(goal.period==="day"){
  created=makeDailyHabit({...input,type:goal.kind==="count"&&goal.target===1?"boolean":"numeric",target:goal.target,unit:goal.unit,goalKind:goal.kind,color:source.color,icon:source.icon},next);
  if(next.meta.firstAscentStart===null&&next.habits.length===0)next.meta.firstAscentStart=day;
  next.habits.push(created);
 }else{
  created=makeFlexHabit({...input,color:source.color,icon:source.icon});
  if(!created)return null;next.flexHabits.push(created);next.flexEntries[created.id]={};
 }
 return saveState(next,{requirePersistence:true})?created:null;
}
