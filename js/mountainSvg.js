// Both the painted trail and the marker use the browser's arc-length geometry.
const route = "M352 208 C322 198 325 179 295 176 S244 178 226 153 S201 134 178 129 S151 121 150 111 S157 101 131 91 S115 72 126 61 S135 47 127 42";

export function buildMountainSvg(progress) {
  return `<svg class="mountain-svg" viewBox="0 0 400 230" role="img" aria-label="Гора прогресса">
    <defs><linearGradient id="slope" x2=".8" y2="1"><stop stop-color="#71a363"/><stop offset="1" stop-color="#bdd198"/></linearGradient>
    <g id="sprig" fill="#355f39"><path d="M0 10Q-2-15 14-34L12-34Q-4-15-2 10Z"/><ellipse cx="8" cy="-25" rx="4" ry="9" transform="rotate(34 8 -25)"/><ellipse cx="1" cy="-13" rx="4" ry="8" transform="rotate(-35 1 -13)"/><ellipse cx="10" cy="-12" rx="4" ry="8" transform="rotate(52 10 -12)"/></g></defs>
    <path fill="#dbe7d8" d="M0 104Q32 73 53 83T108 90Q161 63 214 91T302 96Q333 85 360 98T400 104V230H0Z"/>
    <path fill="#aec69e" d="M0 131Q55 117 90 70T127 42Q143 43 172 76T238 114Q291 112 330 139T400 154V230H0Z"/>
    <path fill="url(#slope)" d="M0 158Q61 115 94 77T127 42Q149 63 166 83T226 116Q275 124 313 151T400 171V230H0Z"/>
    <path fill="#4a8050" d="M0 164Q42 146 80 116Q106 96 122 122T177 165Q235 185 279 184T400 191V230H0Z"/>
    <path fill="#83aa70" d="M0 204Q67 166 111 154T190 158Q253 186 312 188T400 197V230H0Z"/>
    <path fill="#527f50" d="M0 224Q81 184 137 179T244 195Q278 207 348 203L400 208V230H0Z"/>
    <path class="ridge-flag" fill="#efb21a" d="M126 42V23h2c5-4 8 5 15 1-4 9-9 6-15 7v11Z"/>
    <path fill="#93b37d" d="M0 222Q70 207 152 223T309 216Q361 197 400 201V230H0Z"/>
    <path class="route-base" d="${route}"/><path class="mountain-trail-walked" pathLength="1" d="${route}" stroke-dasharray="${progress} 1"/>
    <path class="route-marker" d="M0 -6 6 0 0 6 -6 0Z"/>

    <g class="ridge-leaves"><use href="#sprig" transform="translate(10 225) scale(1.3)"/><use href="#sprig" transform="translate(28 228) rotate(18)"/><use href="#sprig" transform="translate(363 204) rotate(-32) scale(.62)"/><use href="#sprig" transform="translate(381 202) scale(.75)"/></g></svg>`;
}

const motions = new WeakMap();
export function setMountainProgress(svg, progress) {
  const path = svg.querySelector(".mountain-trail-walked");
  const marker = svg.querySelector(".route-marker");
  const previous = motions.get(svg);
  if (previous?.target === progress) return;
  if (previous) cancelAnimationFrame(previous.frame);
  const start = previous?.value ?? progress;
  const motion = {target: progress, value: start, frame: 0};
  motions.set(svg, motion);
  const length = path.getTotalLength();
  const time = performance.now();
  function paint(now) {
    const t = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : Math.min(1, (now-time)/380);
    motion.value = start + (progress-start)*(1-(1-t)**3);
    const point = path.getPointAtLength(length*motion.value);
    marker.setAttribute("transform", `translate(${point.x} ${point.y})`);
    path.setAttribute("stroke-dasharray", `${motion.value} 1`);
    if (t < 1 && start !== progress && svg.isConnected) motion.frame = requestAnimationFrame(paint);
  }
  paint(time);
}
