// Shared motion primitives. No continuous JavaScript animation loops;
// finite transitions settle immediately outside the viewport or in a
// hidden/reduced-motion document. Haptics only on a genuine saved action.
export function motionAllowed(el) {
 if(document.hidden||matchMedia("(prefers-reduced-motion: reduce)").matches)return false;
 if(!el)return true;
 if(!el.isConnected||el.closest("[inert]"))return false;
 const r=el.getBoundingClientRect();
 return r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;
}
export function completionHaptic() {
 if(document.hidden||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 if(typeof navigator.vibrate==="function")try{navigator.vibrate(12);}catch{/* optional enhancement */}
}
const frames=new WeakMap();
export function animateNumber(el,value,suffix="",from=parseInt(el?.textContent,10)){
 if(!el)return;
 cancelAnimationFrame(frames.get(el));
 if(!Number.isFinite(from)||from===value||!motionAllowed(el)){el.textContent=value+suffix;return;}
 const start=performance.now();
 function paint(now){
  if(!el.isConnected)return;
  const t=motionAllowed(el)?Math.min(1,(now-start)/260):1;
  el.textContent=Math.round(from+(value-from)*(1-(1-t)**3))+suffix;
  if(t<1)frames.set(el,requestAnimationFrame(paint));
 }
 frames.set(el,requestAnimationFrame(paint));
}
