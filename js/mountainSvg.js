// Both the painted trail and the marker use the browser's arc-length geometry.
const route = "M352 208 C322 198 325 179 295 176 S244 178 226 153 S201 134 178 129 S151 121 150 111 S157 101 131 91 S115 72 126 61 S135 47 127 42";

export function buildMountainSvg(progress) {
  return `<svg class="mountain-svg" viewBox="0 0 400 230" role="img" aria-label="Гора прогресса">
    <defs><linearGradient id="slope" x2=".8" y2="1"><stop stop-color="var(--mountain-slope-a, #71a363)"/><stop offset="1" stop-color="var(--mountain-slope-b, #bdd198)"/></linearGradient>
    <g id="sprig" fill="#355f39"><path d="M0 10Q-2-15 14-34L12-34Q-4-15-2 10Z"/><ellipse cx="8" cy="-25" rx="4" ry="9" transform="rotate(34 8 -25)"/><ellipse cx="1" cy="-13" rx="4" ry="8" transform="rotate(-35 1 -13)"/><ellipse cx="10" cy="-12" rx="4" ry="8" transform="rotate(52 10 -12)"/></g>
      <g id="alpine-pine">
        <path d="M0 1V-34" stroke="var(--mountain-trunk)" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M0-38-8-24-4-25-12-14-6-16-15-5-5-7-4-3 0-6 4-3 5-7 15-5 6-16 12-14 4-25 8-24Z" fill="currentColor"/>
        <path d="M0-38 8-24 4-25 12-14 6-16 15-5 5-7 4-3 0-6Z" fill="var(--mountain-pine-glint)" opacity=".32"/>
      </g>
      <g id="alpine-shrub" fill="currentColor">
        <ellipse cx="-8" cy="-2" rx="8" ry="5"/><ellipse cx="0" cy="-5" rx="9" ry="7"/><ellipse cx="8" cy="-1" rx="7" ry="4"/>
        <path d="M-7-2Q0-11 7-2" fill="none" stroke="var(--mountain-pine-glint)" stroke-width="1" opacity=".5"/>
      </g>
      <g id="alpine-grass" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.3">
        <path d="M0 0Q-1-7-6-10M0 0Q1-10 3-13M0 0Q5-5 9-6"/>
      </g>
    </defs>
    <path fill="var(--mountain-distant)" d="M0 104Q32 73 53 83T108 90Q161 63 214 91T302 96Q333 85 360 98T400 104V230H0Z"/>
    <path fill="var(--mountain-back)" d="M0 131Q55 117 90 70T127 42Q143 43 172 76T238 114Q291 112 330 139T400 154V230H0Z"/>
    <path fill="url(#slope)" d="M0 158Q61 115 94 77T127 42Q149 63 166 83T226 116Q275 124 313 151T400 171V230H0Z"/>
    <path fill="var(--mountain-ridge)" d="M0 164Q42 146 80 116Q106 96 122 122T177 165Q235 185 279 184T400 191V230H0Z"/>
    <path fill="var(--mountain-meadow)" d="M0 204Q67 166 111 154T190 158Q253 186 312 188T400 197V230H0Z"/>
    <path fill="var(--mountain-front-ridge)" d="M0 224Q81 184 137 179T244 195Q278 207 348 203L400 208V230H0Z"/>
    <g style="color:var(--mountain-far-pine)" opacity=".82">
      <use href="#alpine-pine" transform="translate(31 152) scale(.29)"/>
      <use href="#alpine-pine" transform="translate(43 149) scale(.36)"/>
      <use href="#alpine-pine" transform="translate(52 143) scale(.25)"/>
      <use href="#alpine-pine" transform="translate(62 137) scale(.4)"/>
      <use href="#alpine-pine" transform="translate(73 130) scale(.27)"/>
      <use href="#alpine-pine" transform="translate(89 127) scale(.34)"/>
      <use href="#alpine-pine" transform="translate(179 105) scale(.23)"/>
      <use href="#alpine-pine" transform="translate(191 112) scale(.32)"/>
      <use href="#alpine-pine" transform="translate(203 119) scale(.23)"/>
      <use href="#alpine-pine" transform="translate(260 146) scale(.30)"/>
      <use href="#alpine-pine" transform="translate(272 148) scale(.41)"/>
      <use href="#alpine-pine" transform="translate(284 153) scale(.28)"/>
      <use href="#alpine-pine" transform="translate(302 158) scale(.32)"/>
      <use href="#alpine-pine" transform="translate(318 163) scale(.38)"/>
      <use href="#alpine-pine" transform="translate(333 167) scale(.24)"/>
      <use href="#alpine-pine" transform="translate(380 176) scale(.36)"/>
    </g>
    <g style="color:var(--mountain-mid-pine)">
      <use href="#alpine-pine" transform="translate(24 186) scale(.62)"/>
      <use href="#alpine-pine" transform="translate(41 180) scale(.47)"/>
      <use href="#alpine-pine" transform="translate(60 170) scale(.65)"/>
      <use href="#alpine-pine" transform="translate(75 166) scale(.42)"/>
      <use href="#alpine-pine" transform="translate(98 157) scale(.56)"/>
      <use href="#alpine-pine" transform="translate(110 165) scale(.42)"/>
      <use href="#alpine-shrub" transform="translate(83 185) scale(.56)"/>
      <use href="#alpine-shrub" transform="translate(138 179) scale(.43)"/>
      <use href="#alpine-pine" transform="translate(242 190) scale(.42)"/>
      <use href="#alpine-pine" transform="translate(259 193) scale(.59)"/>
      <use href="#alpine-pine" transform="translate(278 193) scale(.47)"/>
      <use href="#alpine-shrub" transform="translate(310 192) scale(.58)"/>
      <use href="#alpine-pine" transform="translate(383 199) scale(.58)"/>
      <use href="#alpine-pine" transform="translate(397 201) scale(.46)"/>
    </g>
    <path class="ridge-flag" fill="#efb21a" d="M126 42V23h2c5-4 8 5 15 1-4 9-9 6-15 7v11Z"/>
    <path fill="var(--mountain-ground)" d="M0 222Q70 207 152 223T309 216Q361 197 400 201V230H0Z"/>
    <g style="color:var(--mountain-close-pine)">
      <use href="#alpine-pine" transform="translate(12 218) scale(1.04)"/>
      <use href="#alpine-pine" transform="translate(35 220) scale(.73)"/>
      <use href="#alpine-pine" transform="translate(55 220) scale(.93)"/>
      <use href="#alpine-pine" transform="translate(74 213) scale(.56)"/>
      <use href="#alpine-shrub" transform="translate(105 216) scale(.7)"/>
      <use href="#alpine-pine" transform="translate(132 215) scale(.66)"/>
      <use href="#alpine-pine" transform="translate(150 215) scale(.47)"/>
      <use href="#alpine-shrub" transform="translate(168 218) scale(.65)"/>
      <use href="#alpine-pine" transform="translate(196 219) scale(.63)"/>
      <use href="#alpine-pine" transform="translate(211 219) scale(.48)"/>
      <use href="#alpine-shrub" transform="translate(244 223) scale(.63)"/>
      <use href="#alpine-shrub" transform="translate(276 220) scale(.43)"/>
      <use href="#alpine-pine" transform="translate(376 224) scale(.83)"/>
      <use href="#alpine-pine" transform="translate(397 226) scale(1.03)"/>
    </g>
    <g style="color:var(--mountain-grass)" opacity=".85">
      <use href="#alpine-grass" transform="translate(28 229) scale(.66)"/>
      <use href="#alpine-grass" transform="translate(82 225) scale(.7)"/>
      <use href="#alpine-grass" transform="translate(93 229) scale(.42)"/>
      <use href="#alpine-grass" transform="translate(117 228) scale(.64)"/>
      <use href="#alpine-grass" transform="translate(159 227) scale(.5)"/>
      <use href="#alpine-grass" transform="translate(225 227) scale(.73)"/>
      <use href="#alpine-grass" transform="translate(265 229) scale(.48)"/>
      <use href="#alpine-grass" transform="translate(294 228) scale(.69)"/>
      <use href="#alpine-grass" transform="translate(311 224) scale(.44)"/>
      <use href="#alpine-grass" transform="translate(366 229) scale(.59)"/>
    </g>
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
