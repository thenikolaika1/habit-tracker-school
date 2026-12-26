const prior = new Map();
/** Only animate genuinely changed totals, never replay an identical count. */
export function animateCount(element,key,value,suffix=""){
  if(!element)return;
  const start=prior.get(key);
  prior.set(key,value);
  if(start===undefined || start===value || matchMedia("(prefers-reduced-motion: reduce)").matches){element.textContent=value+suffix;return;}
  const t0=performance.now();
  function frame(now){
    if(!element.isConnected)return;
    const t=Math.min(1,(now-t0)/240);
    element.textContent=Math.round(start+(value-start)*(1-(1-t)**3))+suffix;
    if(t<1)requestAnimationFrame(frame);
  }
  element.textContent=start+suffix;requestAnimationFrame(frame);
}
