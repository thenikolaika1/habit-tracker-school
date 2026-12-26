import { uiIcon } from "../uiIcons.js";

// Fixed catalog of units for numeric habits — a dropdown instead of free
// text, so "раз"/"мин"/"минуты" etc. don't fragment into inconsistent
// variants across habits.
export const UNITS = ["раз", "минуты", "часы", "страницы", "км", "литры", "подходы", "калории", "мл", "шагов"];

/** Presentation-only icons; unit strings and stored values are unchanged. */
export const UNIT_ICONS = Object.fromEntries(Object.entries({
  раз:"repeat", минуты:"timer", часы:"clock", страницы:"page", км:"pin",
  литры:"drop", подходы:"dumbbell", калории:"flame", мл:"cup", шагов:"footsteps",
}).map(([unit, symbol]) => [unit, uiIcon(symbol)]));
