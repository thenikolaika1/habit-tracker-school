// Local clock affects scenery only; the user's UI theme is independent.
export const ASCENT_STAGES = Object.freeze(["Начало пути","Подножие","Середина маршрута","Рядом с вершиной","Вершина покорена"]);
export function worldPeriod(date = new Date()) {
  const hour = date.getHours();
  return hour >= 5 && hour < 10 ? "morning" : hour >= 10 && hour < 17 ? "day" : hour >= 17 && hour < 21 ? "evening" : "night";
}
export function worldStage(progress) {
  return Math.min(4, Math.max(0, Math.floor((Number.isFinite(progress) ? progress : 0)*4)));
}
export const PERIOD_LABELS = Object.freeze({morning:"Рассвет",day:"День",evening:"Закат",night:"Ночь"});
