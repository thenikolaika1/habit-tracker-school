import { animateNumber } from "./motion.js";
const prior = new Map();
/** Only animate genuinely changed totals, never replay an identical count. */
export function animateCount(element,key,value,suffix=""){
 if(!element)return;
 const from=prior.get(key);prior.set(key,value);
 animateNumber(element,value,suffix,from??value);
}
