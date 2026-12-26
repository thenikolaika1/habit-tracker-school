// Shared, decorative Alpine panorama. The four section headings reuse
// one original composition; Progress remains dedicated to the ascent.
export function natureHeader(title, subtitle = "") {
  return `
    <header class="view-header nature-header">
      <svg class="nature-panorama" viewBox="0 0 400 144" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="nature-distant" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--nature-distant-top)"/>
            <stop offset="1" stop-color="var(--nature-distant-bottom)"/>
          </linearGradient>
          <linearGradient id="nature-near" x1="0" y1="0" x2="1" y2=".8">
            <stop offset="0" stop-color="var(--nature-mid)"/>
            <stop offset="1" stop-color="var(--nature-near)"/>
          </linearGradient>
          <linearGradient id="nature-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--color-bg)" stop-opacity="0"/>
            <stop offset="1" stop-color="var(--color-bg)"/>
          </linearGradient>
          <linearGradient id="nature-veil-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset=".34" stop-color="black"/>
            <stop offset=".84" stop-color="white"/>
          </linearGradient>
          <mask id="nature-veil" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="144">
            <rect width="400" height="144" fill="url(#nature-veil-gradient)"/>
          </mask>
          <g id="nature-fir">
            <path d="M0 0V-36" stroke="currentColor" stroke-width="1.1" opacity=".72"/>
            <path d="M0-39-7-25-3-26-10-16-5-18-14-6 0-9 14-6 5-18 10-16 3-26 7-25Z" fill="currentColor"/>
            <path d="M0-39 7-25 3-26 10-16 5-18 14-6 0-9Z" fill="var(--nature-tree-glint)" opacity=".32"/>
          </g>
          <g id="nature-shrub" fill="currentColor"><ellipse cx="-7" cy="-3" rx="8" ry="4"/><ellipse cx="1" cy="-6" rx="9" ry="7"/><ellipse cx="10" cy="-2" rx="7" ry="4"/></g>
        </defs>
        <g mask="url(#nature-veil)">
        <circle cx="315" cy="34" r="22" fill="var(--nature-sun)" opacity=".72"/>
        <circle cx="315" cy="34" r="31" fill="var(--nature-sun)" opacity=".16"/>
        <path d="M150 99Q191 62 228 71L274 33 309 63 336 48 366 67 400 53V144H150Z" fill="url(#nature-distant)"/>
        <path d="m257 48 17-15 29 26-18-8-10-8-7 8Z" fill="var(--nature-snow)" opacity=".76"/>
        <path d="M168 116Q233 76 275 91T346 73Q372 59 400 70V144H168Z" fill="var(--nature-mid)" opacity=".76"/>
        <g style="color:var(--nature-distant-tree)" opacity=".88">
          <use href="#nature-fir" transform="translate(274 103) scale(.43)"/><use href="#nature-fir" transform="translate(288 102) scale(.57)"/><use href="#nature-fir" transform="translate(306 100) scale(.38)"/><use href="#nature-fir" transform="translate(330 88) scale(.51)"/><use href="#nature-fir" transform="translate(343 85) scale(.44)"/><use href="#nature-fir" transform="translate(357 85) scale(.6)"/><use href="#nature-fir" transform="translate(377 86) scale(.49)"/>
        </g>
        <path d="M140 132Q224 107 258 114T326 101Q369 90 400 102V144H140Z" fill="url(#nature-near)"/>
        <g style="color:var(--nature-tree)">
          <use href="#nature-fir" transform="translate(324 126) scale(.75)"/><use href="#nature-fir" transform="translate(342 123) scale(1.02)"/><use href="#nature-fir" transform="translate(360 118) scale(.64)"/><use href="#nature-fir" transform="translate(380 128) scale(1.28)"/><use href="#nature-fir" transform="translate(397 125) scale(.86)"/>
          <use href="#nature-shrub" transform="translate(294 130) scale(.75)"/><use href="#nature-shrub" transform="translate(353 132) scale(.7)"/>
        </g>
        <path d="M303 130q5-9 7 0m-2 0q6-13 9-2m68 3q-1-12-8-15m9 15q5-11 9-10" fill="none" stroke="var(--nature-tree)" stroke-width="1.4" stroke-linecap="round"/>
        </g>
        <path d="M0 109H400V144H0Z" fill="url(#nature-fade)"/>
      </svg>
      <div class="nature-brand">
        <span class="nature-brand-mark"><svg viewBox="0 0 38 24" aria-hidden="true"><path d="M1 20Q6 20 15 8Q19 2 22 9L26 15Q29 12 32 15L37 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="m20 7 0-5 6 1-6 2" fill="currentColor"/></svg></span>
        <span>Habit Mountain</span>
      </div>
      <h1>${title}</h1>
      ${subtitle ? `<p class="mountain-month-subtitle">${subtitle}</p>` : ""}
    </header>`;
}
