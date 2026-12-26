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


// Immersive Mountain is only mounted on the main screen. The original
// illustration above remains the onboarding and summit-ceremony artwork.
// Coordinates correspond to the approved portrait composition, not to
// progress. Only setMountainProgress determines the location of the marker.
const immersiveRoute="M105 306 C127 292 154 290 183 283 C214 275 244 275 229 263 C217 254 206 252 226 240 C246 228 295 222 313 207 C333 190 282 189 284 177 C286 165 336 166 332 153 C328 142 290 147 294 134 C297 126 320 128 311 119";
const imMassif="M0 294 C52 282 90 268 124 251 C152 238 181 214 204 188 C220 171 231 164 246 147 L253 151 C263 134 273 145 284 132 L297 121 Q307 111 314 120 L338 140 Q345 132 351 144 L362 159 Q371 157 379 174 L400 187 V410 H0Z";
function imForest(points,count,min,max,seed=1){
  // Stable spaced tree silhouettes, not random DOM mutations on render.
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  let nodes="";
  for(let i=0;i<count;i++){
    const t=i/(count-1)*(points.length-1),j=Math.min(points.length-2,Math.floor(t)),f=t-j;
    const x=points[j][0]+(points[j+1][0]-points[j][0])*f+(random()-.5)*3;
    const y=points[j][1]+(points[j+1][1]-points[j][1])*f+(random()-.5)*4;
    const s=min+(max-min)*random();
    nodes+=`<use href="#${i%4===1?"im-fir":"im-pine"}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s*(.87+random()*.26)).toFixed(2)} ${s.toFixed(2)})"/>`;
  }
  return nodes;
}
export function buildImmersiveMountainSvg(progress){
 const value=Math.min(1,Math.max(0,Number.isFinite(progress)?progress:0));
 return `<svg class="mountain-svg living-world immersive-mountain" data-period="${worldPeriod()}" data-stage="${worldStage(value)}" viewBox="0 0 400 410" role="img" aria-label="Гора прогресса">
 <defs>
   <linearGradient id="im-sky" x1="1" y1="0" x2=".12" y2="1"><stop class="sky-top"/><stop offset=".46" class="sky-middle"/><stop offset="1" class="sky-horizon"/></linearGradient>
   <radialGradient id="im-sun"><stop stop-color="var(--world-light)" stop-opacity=".77"/><stop offset=".35" stop-color="var(--world-light)" stop-opacity=".50"/><stop offset="1" stop-color="var(--world-light)" stop-opacity="0"/></radialGradient>
   <linearGradient id="im-far" x2=".12" y2="1"><stop class="far-top"/><stop offset="1" class="far-low"/></linearGradient>
   <linearGradient id="im-face" x1=".23" y1=".12" x2=".78" y2=".94"><stop class="face-light"/><stop offset=".5" class="face-mid"/><stop offset="1" class="face-deep"/></linearGradient>
   <linearGradient id="im-shadow" x2=".65" y2="1"><stop class="shade-top"/><stop offset="1" class="shade-bottom"/></linearGradient>
   <linearGradient id="im-meadow" x1=".2" y1="0" x2=".75" y2="1"><stop class="meadow-light"/><stop offset="1" class="meadow-dark"/></linearGradient>
   <linearGradient id="im-near" x2=".28" y2="1"><stop class="near-top"/><stop offset="1" class="near-low"/></linearGradient>
   <linearGradient id="im-lake" x2=".1" y2="1"><stop stop-color="var(--im-water)"/><stop offset=".56" stop-color="var(--mist-color)"/><stop offset="1" stop-color="var(--im-water)"/></linearGradient>
   <radialGradient id="im-copy-mist"><stop stop-color="var(--world-sky-middle)" stop-opacity=".78"/><stop offset=".55" stop-color="var(--world-sky-middle)" stop-opacity=".28"/><stop offset="1" stop-color="var(--world-sky-middle)" stop-opacity="0"/></radialGradient>
   <linearGradient id="im-fade" x2="0" y2="1"><stop stop-color="var(--color-bg)" stop-opacity="0"/><stop offset=".65" stop-color="var(--color-bg)" stop-opacity=".72"/><stop offset="1" stop-color="var(--color-bg)"/></linearGradient>
   <radialGradient id="im-marker"><stop stop-color="#faffd6" stop-opacity=".95"/><stop offset=".45" stop-color="#d6f68a" stop-opacity=".6"/><stop offset="1" stop-color="#d6f68a" stop-opacity="0"/></radialGradient>
   <radialGradient id="im-summit"><stop stop-color="#fff2b3" stop-opacity=".68"/><stop offset="1" stop-color="#fff2b3" stop-opacity="0"/></radialGradient>
   <clipPath id="im-massif"><path d="${imMassif}"/></clipPath>
   <g id="im-pine">
     <path d="M0 2V-17" stroke="var(--tree-trunk)" stroke-width="1.3" stroke-linecap="round"/>
     <path d="M0-35 Q-1-29-5-24 Q-5-22-2-23 Q-5-17-10-14 Q-12-11-6-12 Q-10-6-14-4 Q-15-1-9-2 Q-5-3-2-5 L0 1 Q4-1 7-3 Q13 0 14-4 Q8-6 6-12 Q12-11 10-14 Q5-18 2-23 Q5-22 5-24 Q1-30 0-35Z" fill="currentColor"/>
     <path d="M0-33 Q-1-27-5-24L-2-23 Q-5-17-10-14L-6-12Q-10-6-14-4Q-9-3-2-5Z" fill="var(--tree-light)" opacity=".15"/>
   </g>
   <g id="im-fir"><path d="M0 1V-18" stroke="var(--tree-trunk)" stroke-width="1.1"/><path d="M0-34Q-3-28-5-26Q-7-22-4-22Q-9-17-10-13Q-12-10-8-10Q-12-6-12-2Q-8 0-3-4L0 0 3-4Q8 0 12-2Q12-6 8-10Q12-10 10-13Q9-17 4-22Q7-22 5-26Q3-28 0-34Z" fill="currentColor"/></g>
 </defs>
 <rect width="400" height="410" fill="url(#im-sky)"/>
 <g class="world-sun"><circle cx="292" cy="101" r="62" fill="url(#im-sun)"/><circle cx="292" cy="101" r="19" fill="var(--world-light)" stroke="#fff8d9" stroke-opacity=".5" stroke-width="1.3"/></g>
 <g class="world-night"><g fill="#f5f3d2" opacity=".86">${[[216,36,.6],[248,48,.8],[277,30,.65],[350,22,.9],[369,83,.8],[321,53,.65],[388,46,.6],[203,83,.55],[273,69,.8],[340,107,.6]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g><circle cx="292" cy="101" r="51" fill="url(#im-sun)" opacity=".55"/><path d="M300 83a19 19 0 1 0 12 27 18 18 0 0 1-12-27Z" fill="#f1efd2"/></g>
 <!-- Billowing ivory clouds and a pair of birds, high above the trail. -->
 <g class="world-cloud cloud-one" fill="var(--world-cloud)"><path d="M160 151Q172 147 181 147Q190 138 198 142Q201 130 216 128Q230 127 233 141Q244 136 250 149Q266 152 261 152Z"/><path d="M258 117q12-6 21 0ZM235 136q13-6 20 0Z"/></g>
 <g class="world-cloud cloud-two" fill="var(--world-cloud)"><path d="M346 107Q356 102 366 102Q370 86 384 92Q388 79 400 78V111Z"/><path d="M354 139Q364 133 372 137Q378 128 387 133Q394 136 395 139Z"/><path d="M335 76q12-6 23 0Z"/></g>
 <g fill="var(--far-tree)" opacity=".9" class="im-birds"><path d="M224 76Q230 73 236 79Q242 73 248 76Q241 77 237 81Q235 82 233 80Q230 77 224 76Z"/><path d="M218 99Q223 96 227 101Q231 97 236 99Q231 99 228 103Q227 104 226 103Q223 100 218 99Z"/></g>
 <!-- Low, overlapping blue-green ridgelines on the left keep the copy clear. -->
 <path d="M0 222Q24 215 53 222T105 208Q133 195 163 185Q171 175 181 180L200 191Q213 177 229 169Q239 163 247 171L278 186Q308 167 334 184L380 165Q393 159 400 166V410H0Z" fill="url(#im-far)" opacity=".67"/>
 <path class="far-ridge" opacity=".66" d="M0 231Q37 237 66 229T114 221Q143 215 166 208Q190 202 212 184Q222 181 244 190L283 199 329 186 400 190V410H0Z"/>
 <path class="middle-ridge" opacity=".67" d="M0 252Q29 259 51 248T81 240Q98 243 110 239Q134 230 146 228T173 231L199 222 219 212 249 222 281 213 400 235V410H0Z"/>
 <path d="${imMassif}" fill="url(#im-face)"/>
 <g clip-path="url(#im-massif)">
   <!-- Folded rock and meadow faces, each in the same atmospheric palette. -->
   <path d="M311 118 Q291 143 281 161L253 181 238 209 201 235 167 251 111 271 63 289 0 310V410H160L201 300 230 277 246 230 282 204 306 169 316 144Z" fill="url(#im-meadow)" opacity=".8"/>
   <path d="M312 119 L338 140 351 144 362 159 379 174 400 187V282L354 265 329 231 314 210 293 188 285 167 305 150Z" fill="url(#im-shadow)" opacity=".92"/>
   <path class="light-facet" opacity=".69" d="M309 119L299 127 285 149 274 168 287 158 295 145 306 140 313 128Z M318 125L339 144 352 162 342 160 328 145 319 142Z"/>
   <path class="deep-facet" opacity=".55" d="M314 130L329 150 347 165 358 182 380 197 397 202 362 193 335 174 322 148Z M286 150L272 172 252 187 263 167Z"/>
   <path fill="url(#im-meadow)" d="M190 229Q234 199 261 181T300 169Q323 170 343 190L362 205Q331 194 305 192T252 211Q220 222 190 229Z" opacity=".95"/>
   <path fill="url(#im-shadow)" d="M135 272Q189 247 215 219Q236 195 261 203T310 213Q338 218 359 233L400 259V410H180Z"/>
   <g style="color:var(--far-tree)" opacity=".86">${imForest([[152,254],[194,238],[223,208],[237,203]],15,.20,.46,36)}${imForest([[267,174],[283,166],[295,163]],8,.16,.34,5)}${imForest([[320,216],[350,229],[382,248],[400,255]],18,.24,.50,47)}</g>
   <path fill="url(#im-meadow)" d="M0 277Q62 273 113 263T209 239Q240 230 264 236T327 264Q366 287 400 275V410H0Z"/>
   <path class="valley-line" opacity=".66" d="M0 295Q52 280 92 281T170 260Q212 247 244 254T308 284Q357 303 400 291V410H0Z"/>
   <g style="color:var(--far-tree)" opacity=".9">${imForest([[70,285],[124,275],[161,264],[212,251]],22,.19,.48,43)}${imForest([[271,259],[304,269],[337,280],[369,284]],18,.23,.53,876)}</g>
 </g>
 <!-- Hills flow into a glacial lake; staggered treelines extend to the edges. -->
 <path fill="url(#im-meadow)" d="M0 271Q31 278 65 285T132 291Q185 282 217 270T270 272Q293 284 329 270Q367 260 400 271V410H0Z"/>
 <path class="valley-line" opacity=".75" d="M0 294Q49 280 82 293Q133 307 171 281T237 280Q271 291 317 283T400 298V410H0Z"/>
 <g style="color:var(--middle-tree)" opacity=".8">${imForest([[6,297],[64,291],[105,300]],15,.25,.52,56)}${imForest([[129,295],[178,282],[213,279],[240,285]],17,.2,.45,849)}${imForest([[305,284],[350,275],[398,279]],17,.28,.61,131)}</g>
 <path d="M77 302Q105 290 150 304Q180 309 201 302Q217 297 232 304L253 321Q196 332 150 324T77 310Z" fill="url(#im-lake)"/>
 <path d="M100 306Q134 303 156 306M148 314Q187 312 209 314M167 319Q192 318 218 320" fill="none" stroke="var(--mist-color)" stroke-width="1.15" opacity=".83" stroke-linecap="round"/>
 <path fill="url(#im-meadow)" d="M0 302Q29 294 64 313Q99 333 145 329Q193 325 227 307T300 274Q346 253 400 278V410H0Z"/>
 <g style="color:var(--middle-tree)">${imForest([[196,329],[233,315],[266,304],[297,288],[332,281],[365,280],[400,294]],32,.29,.65,52)}</g>
 <path fill="url(#im-near)" d="M0 317Q31 321 65 337T136 352Q185 339 222 329Q259 317 293 303T355 284Q385 282 400 291V410H0Z"/>
 <g style="color:var(--near-tree)">${imForest([[7,307],[35,308],[66,329]],11,.34,.92,41)}${imForest([[98,337],[141,343],[180,350]],11,.28,.61,13)}${imForest([[247,341],[293,323],[342,314],[393,305]],20,.38,.95,52)}<use href="#im-pine" transform="translate(15 309) scale(1.7)"/><use href="#im-pine" transform="translate(386 312) scale(1.65)"/><use href="#im-pine" transform="translate(35 314) scale(1.08)"/></g>
 <path fill="url(#im-meadow)" d="M0 303Q30 295 57 316Q90 341 142 349T223 356Q274 344 312 337T400 309V410H0Z"/>
 <path class="near-bank" opacity=".67" d="M0 328Q35 334 71 353Q116 373 165 363T250 350Q299 358 342 337L400 321V410H0Z"/>
 <g fill="var(--near-tree)" opacity=".73"><path d="M8 347Q9 334 1 320Q13 324 14 337Q14 318 25 310Q26 325 17 337Q25 326 35 329Q27 340 15 343L15 353Z"/><path d="M389 350Q390 339 397 325Q385 328 383 339Q384 323 376 317Q371 331 381 343Q373 336 364 337Q369 347 382 350L381 355Z"/></g>
 <!-- A light atmospheric veil protects the left-hand status copy without a card. -->
 <ellipse cx="100" cy="202" rx="170" ry="63" fill="url(#im-copy-mist)" opacity=".82"/>
 <!-- Same path for every stroke, and one continuous marker, exactly at p*length. -->
 <path class="route-bed" d="${immersiveRoute}"/><path class="route-base" d="${immersiveRoute}"/>
 <path class="trail-halo" pathLength="1" d="${immersiveRoute}" stroke-dasharray="${value} 1"/>
 <path class="trail-edge" pathLength="1" d="${immersiveRoute}" stroke-dasharray="${value} 1"/>
 <path class="mountain-trail-walked" pathLength="1" d="${immersiveRoute}" stroke-dasharray="${value} 1"/>
 <g class="summit-flag"><circle class="summit-flash" cx="311" cy="119" r="24" fill="url(#im-summit)" opacity="0"/><path class="flag-pole" d="M311 119V98" stroke-width="1.25" stroke-linecap="round"/><path class="ridge-flag" d="M312 100Q319 97 324 100T335 101L331 106 335 109Q327 111 324 108T312 108Z"/><circle class="flag-tip" cx="311" cy="98" r="1.1"/></g>
 <g class="route-marker"><circle class="marker-gain" r="21" fill="url(#im-marker)" opacity="0"/><circle class="marker-pulse" r="13.5" fill="url(#im-marker)"/><circle class="marker-ring" r="7" stroke-width="1.5"/><circle class="marker-core" r="4.3"/></g>
 <rect y="337" width="400" height="73" fill="url(#im-fade)" pointer-events="none"/>
 </svg>`;
}

const motions = new WeakMap();
export function setMountainProgress(svg, progress, {emphasize=true}={}) {
  progress=Math.min(1,Math.max(0,Number.isFinite(progress)?progress:0));
  svg.dataset.stage=worldStage(progress);
  // Direct month browsing patches the scene without a global app render.
  if(svg.classList.contains("immersive-mountain")){
    const stage=svg.parentElement?.querySelector(".world-caption");
    if(stage)stage.textContent=ASCENT_STAGES[Number(svg.dataset.stage)];
  }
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
  if (current.classList.contains("immersive-mountain")) {
    current.parentElement.dataset.period=period;
    const greeting=current.parentElement.querySelector(".immersive-greeting");
    greeting.textContent={morning:"Доброе утро!",day:"Добрый день!",evening:"Добрый вечер!",night:"Доброй ночи!"}[period];
    if(caption)caption.textContent=ASCENT_STAGES[Number(current.dataset.stage)];
  } else if (caption) caption.textContent = PERIOD_LABELS[period] + " · " + ASCENT_STAGES[Number(current.dataset.stage)];
}
