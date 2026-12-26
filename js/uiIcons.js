// Presentation-only outline icons. Stored habit emoji and reward artwork
// are deliberately untouched; these symbols never enter persistent state.
const paths = {
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  hash: '<path d="M9 3 6 21M18 3l-3 18M4 9h17M3 15h17"/>',
  repeat: '<path d="M4 9V6h13l3 3-3 3M20 15v3H7l-3-3 3-3"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 7v4l3 2M18 5l2-2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 3"/>',
  page: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  drop: '<path d="M12 3c3 4 7 8 7 12a7 7 0 1 1-14 0c0-4 4-8 7-12Z"/>',
  dumbbell: '<path d="M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12"/>',
  flame: '<path d="M12 3c2 5 1 6 3 8l2-3c3 4 4 8 1 11a8 8 0 0 1-12-1c-2-3 0-7 3-10 0 3 1 4 2 4 2-3 2-6 1-9Z"/>',
  cup: '<path d="M5 7h14l-2 13H7ZM9 7l3-4h6"/>',
  footsteps: '<ellipse cx="8" cy="7" rx="2.7" ry="4.1" transform="rotate(-22 8 7)"/><ellipse cx="16" cy="16" rx="2.7" ry="4.1" transform="rotate(22 16 16)"/>',
  mountain: '<path d="m2 20 8-14 5 8 3-5 4 11ZM7 11l3 3 2-1M16 13l2 2 2-1"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v2a5 5 0 0 0 4 5m10-7h4v2a5 5 0 0 1-4 5m-5 2v5m-4 2h8"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M6 3h4l2 6 2-6h4l-3 7m-5 5 2 2 3-4"/>',
  flag: '<path d="M5 21V3m0 1c5-3 8 3 14 0v9c-6 3-9-3-14 0"/>',
  boot: '<path d="M5 3h8v9l7 3v5H3v-4l2-3ZM8 7h5m-5 4h5M3 17h17"/>',
  rainbow: '<path d="M3 18a9 9 0 0 1 18 0M6 18a6 6 0 0 1 12 0M9 18a3 3 0 0 1 6 0"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  star: '<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  full: '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
  partial: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/>',
  empty: '<circle cx="12" cy="12" r="9"/>',
  "ring-full": '<circle cx="12" cy="12" r="9" stroke-width="2.6"/>',
  "ring-partial": '<circle cx="12" cy="12" r="9" stroke-opacity=".25"/><path d="M12 3a9 9 0 0 1 0 18" stroke-width="2.6"/>',
  "ring-empty": '<circle cx="12" cy="12" r="9" stroke-opacity=".4"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  neutral: '<path d="M7 12h10"/>',
};
export function uiIcon(name, extra = "") {
  return `<svg class="ui-icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name] || paths.target}</svg>`;
}
const awardIcons = {first_step:"boot",streak_7:"flame",streak_30:"medal",combo_day:"star",combo_week:"rainbow",fifty_marks:"medal",hundred_club:"target",streak_100:"trophy",summit:"flag"};
export const achievementIcon = id => uiIcon(awardIcons[id] || "trophy");
