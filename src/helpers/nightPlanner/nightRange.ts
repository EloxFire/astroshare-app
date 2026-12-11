import type { AstronomicalNightWindow } from "../astrometry/night/nightWindow";

export type NightRange = { start: Date; end: Date };

const HOUR_MS = 60 * 60 * 1000;

const addHours = (date: Date, hours: number): Date => new Date(date.getTime() + hours * HOUR_MS);

const clampToWindow = (date: Date, window: AstronomicalNightWindow): Date =>
  date.getTime() > window.end.getTime() ? window.end : date;

// Les 3 raccourcis de la section "Quand ?" du formulaire — traduisent le bouton choisi en bornes
// {start, end} à l'intérieur de la nuit astronomique du jour. Durées fixes faute d'un vrai critère
// pour les déduire automatiquement (météo/équipement) ; ajustables plus tard sans changer la forme
// de retour.

// "Début de nuit" : courte session juste après le crépuscule (ex: sortie rapide, pas de nuit
// complète prévue).
const START_OF_NIGHT_HOURS = 3;
export const getStartOfNightShortcut = (window: AstronomicalNightWindow): NightRange => ({
  start: window.start,
  end: clampToWindow(addHours(window.start, START_OF_NIGHT_HOURS), window),
});

// Bloc "cœur de soirée" : démarre 1h après le crépuscule (le temps de s'installer) pour ~5h —
// la durée qui inspire le libellé d'exemple "20:00 → 01:00" des maquettes.
const MID_EVENING_START_OFFSET_HOURS = 1;
const MID_EVENING_DURATION_HOURS = 5;
export const getMidEveningShortcut = (window: AstronomicalNightWindow): NightRange => {
  const start = clampToWindow(addHours(window.start, MID_EVENING_START_OFFSET_HOURS), window);
  return { start, end: clampToWindow(addHours(start, MID_EVENING_DURATION_HOURS), window) };
};

// "Toute la nuit" : la fenêtre de nuit astronomique entière, telle quelle.
export const getFullNightShortcut = (window: AstronomicalNightWindow): NightRange => ({
  start: window.start,
  end: window.end,
});
