import { motionAllowed } from "./components/motion.js";
import { worldPeriod, worldStage, ASCENT_STAGES, PERIOD_LABELS } from "./logic/livingWorld.js";

// Art direction: a quiet alpine valley, asymmetric high ridge and a contour
// trail that follows the right face. All three trail strokes and the marker
// share this single arc-length geometry. No relationship to business math.
const route = "M345 232 C326 229 309 222 312 211 C315 201 338 200 327 190 C315 181 288 190 274 177 C260 164 278 156 256 151 C236 146 216 151 203 139 C190 128 205 121 187 113 C174 107 151 111 150 100 C149 92 169 88 155 78 C145 70 132 72 137 61 C140 55 139 49 138 43";
const massif = "M0 174 28 154 45 133 59 128 76 96 85 108 101 87 111 77 118 67 126 62 138 43 145 55 153 65 164 73 177 91 188 94 203 116 221 125 239 147 261 151 283 170 311 175 337 187 372 200 400 203 V254 H0Z";
const pines = (coordinates) => coordinates.map(([x,y,scale]) => `<use href="#alpine-pine" transform="translate(${x} ${y}) scale(${scale})"/>`).join("");

export function buildMountainSvg(progress) {
  const value=Math.min(1,Math.max(0,Number.isFinite(progress)?progress:0));
  return `<svg class="mountain-svg living-world living-mountain-2" data-period="${worldPeriod()}" data-stage="${worldStage(value)}" viewBox="0 0 400 254" role="img" aria-label="Гора прогресса">
    <defs>
      <linearGradient id="world-sky" x2="0" y2="1"><stop class="sky-top"/><stop offset=".68" class="sky-middle"/><stop offset="1" class="sky-horizon"/></linearGradient>
      <radialGradient id="world-glow"><stop stop-color="var(--world-light)" stop-opacity=".65"/><stop offset=".45" stop-color="var(--world-light)" stop-opacity=".21"/><stop offset="1" stop-color="var(--world-light)" stop-opacity="0"/></radialGradient>
      <radialGradient id="valley-mist"><stop stop-color="var(--mist-color)" stop-opacity=".64"/><stop offset="1" stop-color="var(--mist-color)" stop-opacity="0"/></radialGradient>
      <linearGradient id="distant-face" x2=".18" y2="1"><stop class="far-top"/><stop offset="1" class="far-low"/></linearGradient>
      <linearGradient id="main-face" x1=".02" y1=".14" x2=".83" y2=".93"><stop class="face-light"/><stop offset=".48" class="face-mid"/><stop offset="1" class="face-deep"/></linearGradient>
      <linearGradient id="shadow-face" x2=".75" y2="1"><stop class="shade-top"/><stop offset="1" class="shade-bottom"/></linearGradient>
      <linearGradient id="meadow-face" x2=".15" y2="1"><stop class="meadow-light"/><stop offset="1" class="meadow-dark"/></linearGradient>
      <linearGradient id="near-face" x2="0" y2="1"><stop class="near-top"/><stop offset="1" class="near-low"/></linearGradient>
      <radialGradient id="marker-halo"><stop stop-color="var(--trail-core)" stop-opacity=".63"/><stop offset=".5" stop-color="var(--trail-glow)" stop-opacity=".3"/><stop offset="1" stop-color="var(--trail-glow)" stop-opacity="0"/></radialGradient>
      <radialGradient id="summit-aura"><stop stop-color="#e8ffd5" stop-opacity=".72"/><stop offset=".48" stop-color="#bbefaa" stop-opacity=".22"/><stop offset="1" stop-color="#bbefaa" stop-opacity="0"/></radialGradient>
      <clipPath id="massif-clip"><path d="${massif}"/></clipPath>
      <g id="alpine-pine">
        <path d="M0 1 1-31" stroke="var(--tree-trunk)" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M1-37-6-25-3-26-10-16-6-18-13-7-6-9-9-3-3-5 0-3 4-6 10-4 7-9 13-7 7-18 4-17 8-25 3-25Z" fill="currentColor"/>
        <path d="M1-37-6-25-3-26-10-16-6-18-13-7-6-9-9-3-3-5 1-3 0-18Z" fill="var(--tree-light)" opacity=".24"/>
      </g>
      <g id="alpine-tuft" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"><path d="M0 0Q-1-5-5-8M0 0Q0-8 2-10M0 0Q5-5 7-5"/></g>
    </defs>
    <rect width="400" height="254" fill="url(#world-sky)"/>
    <g class="world-sun"><circle cx="64" cy="55" r="61" fill="url(#world-glow)"/><circle cx="64" cy="55" r="13" fill="var(--world-light)" opacity=".92"/></g>
    <g class="world-night">
      <g fill="#f3f5d9" opacity=".8"><circle cx="18" cy="16" r=".8"/><circle cx="32" cy="37" r=".55"/><circle cx="64" cy="12" r="1"/><circle cx="95" cy="27" r=".7"/><circle cx="112" cy="13" r=".55"/><circle cx="167" cy="18" r=".85"/><circle cx="187" cy="46" r=".6"/><circle cx="222" cy="22" r="1"/><circle cx="247" cy="46" r=".6"/><circle cx="287" cy="15" r=".9"/><circle cx="323" cy="48" r=".7"/><circle cx="354" cy="15" r=".55"/><circle cx="382" cy="52" r=".85"/></g>
      <circle cx="64" cy="44" r="39" fill="url(#world-glow)" opacity=".47"/>
      <path d="M67 32a14 14 0 1 0 12 19A13 13 0 0 1 67 32Z" fill="#e8edcf"/>
    </g>
    <!-- Two almost transparent ribbons of cirrus, not cartoon cloud icons. -->
    <g class="world-cloud cloud-one" fill="var(--world-cloud)">
      <path d="M-31 49Q5 41 24 45T68 41Q91 38 111 43T155 42Q127 49 86 48T20 53Z"/>
      <path d="M5 58Q42 53 69 55T122 53Q91 59 48 60Z" opacity=".48"/>
    </g>
    <g class="world-cloud cloud-two" fill="var(--world-cloud)">
      <path d="M177 64Q204 57 232 61T276 55Q311 51 342 56T428 54Q399 63 342 62T260 65Z"/>
      <path d="M230 72Q258 67 294 70T373 65Q340 74 291 75Z" opacity=".37"/>
    </g>
    <!-- Atmospheric silhouettes. The distant right summit balances the
         foreground mountain; lower-contrast shapes recede into mist. -->
    <path class="far-range" d="M0 123 21 105 35 93 42 98 55 78 69 88 79 83 102 112 119 107 145 128 181 116 205 95 224 99 245 78 260 84 276 65 286 78 300 72 320 101 335 94 354 117 371 108 400 123V254H0Z" fill="url(#distant-face)"/>
    <path class="far-ridge" d="M0 140 25 124 48 118 65 101 82 115 102 122 125 144 160 143 202 120 224 111 245 90 260 106 276 65 283 88 300 101 314 122 330 118 353 136 380 127 400 141V254H0Z"/>
    <path class="far-snow" d="M245 90 260 106 276 65 283 88 292 96 277 87 269 93 263 88 256 99Z" opacity=".45"/>
    <ellipse class="world-mist" cx="286" cy="142" rx="142" ry="49" fill="url(#valley-mist)" opacity=".78"/>
    <path class="middle-ridge" d="M0 165 30 143 51 141 75 120 94 132 117 127 147 151 179 155 206 149 236 131 253 137 272 121 291 137 304 140 328 163 350 169 377 156 400 167V254H0Z"/>
    <!-- Main mountain: crisp folds of the rock face, soft valley color,
         and a little geological detail. No bitmap/filter assets. -->
    <path d="${massif}" fill="url(#main-face)"/>
    <g clip-path="url(#massif-clip)">
      <path d="M138 43 126 62 114 93 112 111 90 134 76 153 53 175 9 208 0 210V254H120L150 193 165 160 145 145 152 125 131 103 143 86 131 74Z" fill="url(#shadow-face)"/>
      <path class="rock-facet light-facet" d="M138 43 153 65 167 78 153 73 151 90 169 96 187 114 172 104 149 105 135 93 143 78 132 73Z" opacity=".62"/>
      <path class="rock-facet deep-facet" d="M76 96 85 108 101 87 111 77 104 112 91 139 65 157 76 132 64 130Z" opacity=".62"/>
      <path class="rock-facet light-facet" d="M115 94 105 130 114 143 102 162 128 149 147 146 132 132 133 114Z" opacity=".42"/>
      <path class="rock-facet deep-facet" d="M177 91 203 116 221 125 239 147 216 138 190 137 180 124 160 120 172 111Z" opacity=".43"/>
      <path class="rock-facet light-facet" d="M153 125 183 129 203 144 227 149 246 167 200 160 179 151 161 156 140 146Z" opacity=".48"/>
      <path class="rock-facet deep-facet" d="M145 145 164 159 150 193 179 210 138 254 87 254 103 207 124 189Z" opacity=".31"/>
      <path class="rock-facet light-facet" d="M239 147 261 151 283 170 311 175 337 187 320 189 279 188 253 176 230 174 216 155Z" opacity=".35"/>
      <path class="ridge-line" d="M138 43 131 65 143 78 135 93 151 111M128 64 121 88 112 111 93 134M111 77 103 104 89 123M153 65 160 84 172 96M177 91 183 110 197 119 214 127M120 138 104 160 80 179M155 156 143 182 121 200M202 145 226 158 242 173M261 151 280 170 304 177" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width=".85"/>
      <path class="ridge-detail" d="M127 81l-7 13-4 4m-4 10-5 8m18-9-7 13m-7 5-8 11m37-21 7 15m15 2 11 7m13 8 16 5m-88-5-8 14m-17 10-11 9m94-3 11 10m22-17 17 7m-106 18-13 12m-16 2-12 13m138-25 22 8m15-1 13 6" fill="none" stroke-width=".7" stroke-linecap="round"/>
      <path class="peak-light" d="M126 62 138 43 153 65 147 63 139 57 132 72 131 63Z" opacity=".82"/>
    </g>
    <path class="meadow-layer" d="M0 191Q40 165 83 168T141 182Q167 191 187 181T237 178Q266 175 294 189T341 199L400 207V254H0Z" fill="url(#meadow-face)"/>
    <ellipse cx="83" cy="191" rx="81" ry="25" fill="url(#valley-mist)" opacity=".38"/>
    <g style="color:var(--far-tree)" opacity=".86">
      ${pines([[16,169,.31],[28,160,.23],[39,153,.32],[52,148,.23],[64,142,.27],[84,155,.34],[96,161,.25],[109,171,.3],[174,172,.27],[186,174,.35],[199,170,.24],[222,173,.28],[234,171,.32],[248,175,.26],[281,184,.32],[297,191,.26],[368,201,.32],[385,205,.24]])}
    </g>
    <path class="valley-line" d="M0 209Q49 184 82 191T144 204Q171 211 209 196T269 195Q301 207 323 211L400 219V254H0Z"/>
    <path class="stream" d="M0 225Q23 207 58 211T119 221Q143 224 162 213Q137 232 117 230T60 219Q28 216 0 239Z" opacity=".55"/>
    <path fill="url(#near-face)" d="M0 227Q43 211 68 221T125 233Q158 237 191 226T253 218Q290 222 317 231T400 227V254H0Z"/>
    <g style="color:var(--middle-tree)">
      ${pines([[11,209,.57],[30,202,.44],[45,208,.6],[66,216,.47],[80,217,.37],[118,225,.57],[151,224,.46],[181,222,.61],[211,210,.41],[230,208,.5],[250,214,.42],[270,216,.52],[379,220,.52],[393,225,.6]])}
    </g>
    <path class="near-bank" d="M0 245Q49 232 95 243T188 244Q241 235 278 240T400 243V254H0Z"/>
    <g style="color:var(--near-tree)">
      ${pines([[9,247,1.12],[31,250,.67],[47,246,.83],[72,251,.54],[164,248,.56],[185,248,.79],[210,245,.56],[263,248,.62],[380,248,.86],[398,251,1.06]])}
    </g>
    <g style="color:var(--tuft-color)" opacity=".84">
      ${[[57,250,.8],[99,246,.7],[114,251,.6],[141,249,.65],[232,251,.65],[282,249,.7],[301,251,.58],[354,249,.65]].map(([x,y,s])=>`<use href="#alpine-tuft" transform="translate(${x} ${y}) scale(${s})"/>`).join("")}
    </g>
    <g class="world-growth growth-one"><path class="route-landmark" d="M289 200l5-3 5 3-5 2Z M215 180l4-4 4 3-4 2Z"/></g>
    <g class="world-growth growth-two"><path class="route-landmark" d="M159 129l4-3 4 3-4 2Z"/></g>
    <g class="world-growth growth-three"><circle cx="138" cy="43" r="22" fill="url(#world-glow)" opacity=".36"/></g>
    <g class="world-growth growth-four"><circle cx="138" cy="34" r="33" fill="url(#summit-aura)"/></g>
    <!-- Dark route bed keeps a luminous, restrained green core readable on
         every terrain palette, including the bright summit. -->
    <path class="route-bed" d="${route}"/>
    <path class="route-base" d="${route}"/>
    <path class="trail-halo" pathLength="1" d="${route}" stroke-dasharray="${value} 1"/>
    <path class="trail-edge" pathLength="1" d="${route}" stroke-dasharray="${value} 1"/>
    <path class="mountain-trail-walked" pathLength="1" d="${route}" stroke-dasharray="${value} 1"/>
    <g class="summit-flag">
      <circle class="summit-flash" cx="138" cy="32" r="32" fill="url(#summit-aura)" opacity="0"/>
      <path class="flag-pole" d="M138 43V18" stroke-width="1.65" stroke-linecap="round"/>
      <path class="ridge-flag" d="M139 19Q146 16 151 20T164 19L159 27Q153 29 148 26T139 27Z"/>
      <circle cx="138" cy="18" r="1.4" class="flag-tip"/>
    </g>
    <g class="route-marker">
      <circle class="marker-gain" r="21" fill="url(#marker-halo)" opacity="0"/>
      <circle class="marker-pulse" r="13.5" fill="url(#marker-halo)"/>
      <circle class="marker-ring" r="6" stroke-width="1.1"/>
      <circle class="marker-core" r="3.5"/>
      <circle cx="-.9" cy="-1" r="1.15" fill="#fcfff1" opacity=".85"/>
    </g>
  </svg>`;
}

const motions = new WeakMap();
export function setMountainProgress(svg, progress, {emphasize=true}={}) {
  progress=Math.min(1,Math.max(0,Number.isFinite(progress)?progress:0));
  svg.dataset.stage=worldStage(progress);
  svg.setAttribute("aria-label",`Гора прогресса: ${progress===1?100:Math.min(99,Math.round(progress*100))}%`);
  const path=svg.querySelector(".mountain-trail-walked"),marker=svg.querySelector(".route-marker");
  const previous=motions.get(svg);
  if(previous?.target===progress)return;
  if(previous){cancelAnimationFrame(previous.frame);previous.gain?.cancel();previous.flash?.cancel();}
  const layers=[path,svg.querySelector(".trail-halo"),svg.querySelector(".trail-edge")];
  const start=previous?.value??progress,length=previous?.length??path.getTotalLength();
  const motion={target:progress,value:start,length,frame:0,finish:null};
  motions.set(svg,motion);
  const active=motionAllowed(svg),time=performance.now();
  function apply(value){
    motion.value=value;
    const point=path.getPointAtLength(length*value);
    marker.setAttribute("transform",`translate(${point.x} ${point.y})`);
    for(const layer of layers){layer.setAttribute("stroke-dasharray",`${value} 1`);layer.style.opacity=value>0?"":"0";}
  }
  function finish(){cancelAnimationFrame(motion.frame);motion.frame=0;apply(progress);}
  motion.finish=finish;
  if(!active||start===progress){finish();return;}
  if(emphasize&&previous&&progress>previous.target){
    motion.gain=marker.querySelector(".marker-gain").animate([{opacity:0,transform:"scale(.6)"},{opacity:.93,transform:"scale(1.04)",offset:.28},{opacity:0,transform:"scale(1.5)"}],{duration:900,easing:"ease-out"});
    if(progress===1)motion.flash=svg.querySelector(".summit-flash").animate([{opacity:0,transform:"scale(.65)"},{opacity:1,transform:"scale(1)",offset:.55},{opacity:0,transform:"scale(1.25)"}],{duration:1400,easing:"ease-out",delay:260});
  }
  function paint(now){
    if(!svg.isConnected){motion.gain?.cancel();motion.flash?.cancel();return;}
    if(!motionAllowed(svg)){finish();motion.gain?.cancel();motion.flash?.cancel();return;}
    const t=Math.min(1,(now-time)/520);
    apply(t===1?progress:start+(progress-start)*(1-(1-t)**3));
    if(t<1)motion.frame=requestAnimationFrame(paint);else motion.frame=0;
  }
  paint(time);
}

// One observer for the mounted landscape. Disconnected scenes never keep
// timers or animation loops running. Refresh on local clock/visibility.
let observed = null;
let observer = null;
let inView = false;
export function syncLivingWorld() {
  const current = document.querySelector(".progress-view .living-world");
  if (current !== observed) {
    observer?.disconnect();
    if(observed){const motion=motions.get(observed);if(motion?.frame){if(observed.isConnected)motion.finish();else cancelAnimationFrame(motion.frame);}motion?.gain?.cancel();motion?.flash?.cancel();observed.classList.remove("world-moving");}
    observed = current;
    inView = !("IntersectionObserver" in window);
    if (current && !inView) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.target !== observed) return;
        inView = entry.isIntersecting;
        syncLivingWorld();
      }, {threshold: .05});
      observer.observe(current);
    }
  }
  if (!current) return;
  const period = worldPeriod();
  current.dataset.period = period;
  const moving=inView&&!document.hidden&&!current.closest("[inert]");
  current.classList.toggle("world-moving", moving);
  if(!moving){const motion=motions.get(current);if(motion?.frame)motion.finish();motion?.gain?.cancel();motion?.flash?.cancel();}
  const caption = current.parentElement.querySelector(".world-caption");
  if (caption) caption.textContent = PERIOD_LABELS[period] + " · " + ASCENT_STAGES[Number(current.dataset.stage)];
}
