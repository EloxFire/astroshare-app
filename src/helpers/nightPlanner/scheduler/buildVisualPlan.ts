import { convertEquatorialToHorizontal, type GeographicCoordinate, type ObservationalQualityWindow } from "@observerly/astrometry";
import { getObjectEquatorialCoordinateResolver } from "../../catalog/objectEphemeris";
import type { ExcludedCandidate } from "../../../types/nightPlanner/ExclusionReason";
import type { PlannerSettings } from "../../../types/nightPlanner/PlannerSettings";
import type { VisualPlan, VisualTimelineItem } from "../../../types/nightPlanner/VisualPlan";
import type { EvaluatedCandidate } from "../candidates/evaluatedCandidate";
import type { HourlyObservabilityPoint } from "../hourlyWeatherForecast";

// Index de qualité observerly : 0 = neutre, même seuil que celui qui motive l'exclusion "moonGlare"
// (candidates/exclusionReason.ts) — sous ce seuil, un créneau n'est pas considéré "observable" pour
// l'allocation.
const MIN_SCHEDULABLE_QUALITY = 0;
const MINUTE_MS = 60 * 1000;

type Slot = { start: Date; end: Date };
type Interval = { from: Date; to: Date };

// Découpe la fenêtre choisie en créneaux consécutifs de `minutesPerObject` : un objet observé à la
// fois en mode visuel, donc pas de chevauchement entre créneaux. Le dernier créneau peut être plus
// court (clippé à la fin de la fenêtre), conservé quand même : un candidat peut n'avoir besoin que de
// ce temps restant.
const buildSequentialSlots = (nightRange: { start: Date; end: Date }, minutesPerObject: number): Slot[] => {
  const slots: Slot[] = [];
  const stepMs = minutesPerObject * MINUTE_MS;
  for (let time = nightRange.start.getTime(); time < nightRange.end.getTime(); time += stepMs) {
    slots.push({ start: new Date(time), end: new Date(Math.min(time + stepMs, nightRange.end.getTime())) });
  }
  return slots;
};

const intersect = (a: Interval, b: Slot): Interval | null => {
  const from = new Date(Math.max(a.from.getTime(), b.start.getTime()));
  const to = new Date(Math.min(a.to.getTime(), b.end.getTime()));
  return from.getTime() < to.getTime() ? { from, to } : null;
};

// Parmi les fenêtres observerly d'un candidat, celle qui recoupe ce créneau avec la meilleure
// qualité — `null` si aucune fenêtre ne recoupe le créneau.
const bestOverlapForSlot = (windows: ObservationalQualityWindow[], slot: Slot): { quality: number; interval: Interval } | null => {
  let best: { quality: number; interval: Interval } | null = null;
  for (const window of windows) {
    const interval = intersect(window.interval, slot);
    if (!interval) continue;
    if (!best || window.quality > best.quality) best = { quality: window.quality, interval };
  }
  return best;
};

// Dans l'intervalle observable retenu, le point de la prévision météo horaire au score le plus
// haut — repli sur le début de l'intervalle si "adapter à la météo" est désactivé ou qu'aucune
// donnée météo n'est disponible sur cet intervalle.
const pickAdaptedStart = (interval: Interval, adaptToWeather: boolean, weatherForecast: HourlyObservabilityPoint[] | null): Date => {
  if (!adaptToWeather || !weatherForecast || weatherForecast.length === 0) return interval.from;
  const inRange = weatherForecast.filter((point) => point.time.getTime() >= interval.from.getTime() && point.time.getTime() < interval.to.getTime());
  if (inRange.length === 0) return interval.from;
  const best = inRange.reduce((best, point) => ((point.score?.total ?? 0) > (best.score?.total ?? 0) ? point : best));
  return best.time;
};

export type VisualPlanContext = {
  observer: GeographicCoordinate;
  gearLabel: string | null;
  moonIlluminationPercent: number;
  moonsetAt: Date | null;
};

// Allocation séquentielle, créneau par créneau : pour chaque créneau de la nuit, retient le candidat
// restant à la meilleure qualité à cet instant, jusqu'à épuisement des créneaux ou de `maxObjects`.
// `preExcluded` (tooLow/moonGlare/tooLargeForField, déjà déterminés en amont par le hook
// d'orchestration) est simplement reporté dans le résultat final : ce module ne produit lui-même que
// le motif "capacityExceeded", pour les candidats valables mais jamais retenus faute de créneau.
export const buildVisualPlan = (
  candidates: EvaluatedCandidate[],
  preExcluded: ExcludedCandidate[],
  settings: PlannerSettings,
  weatherForecast: HourlyObservabilityPoint[] | null,
  context: VisualPlanContext
): VisualPlan => {
  const slots = buildSequentialSlots(settings.nightRange, settings.minutesPerObject);
  const pool = [...candidates];
  const items: VisualTimelineItem[] = [];

  for (const slot of slots) {
    if (items.length >= settings.maxObjects) break;

    // Boucle `for` classique plutôt que `pool.forEach` : TS ne suit pas correctement la narrowing
    // d'une variable réaffectée à l'intérieur d'une closure, une boucle évite le problème.
    let bestPoolIndex = -1;
    let bestOverlap: { quality: number; interval: Interval } | null = null;
    for (let index = 0; index < pool.length; index++) {
      const overlap = bestOverlapForSlot(pool[index].windows, slot);
      if (overlap && overlap.quality >= MIN_SCHEDULABLE_QUALITY && (!bestOverlap || overlap.quality > bestOverlap.quality)) {
        bestOverlap = overlap;
        bestPoolIndex = index;
      }
    }

    if (bestPoolIndex === -1 || !bestOverlap) continue;
    const overlap = bestOverlap;
    const [candidate] = pool.splice(bestPoolIndex, 1);

    const startAt = pickAdaptedStart(overlap.interval, settings.adaptToWeather, weatherForecast);
    const endAt = new Date(Math.min(startAt.getTime() + settings.minutesPerObject * MINUTE_MS, overlap.interval.to.getTime()));

    const resolver = getObjectEquatorialCoordinateResolver(candidate.object, context.observer);
    const horizontal = resolver ? convertEquatorialToHorizontal(startAt, context.observer, resolver(startAt)) : null;

    items.push({
      object: candidate.object,
      startAt,
      endAt,
      altitudeDeg: horizontal?.alt ?? 0,
      azimuthDeg: horizontal?.az ?? 0,
      qualityIndex: overlap.quality,
    });
  }

  // Candidats restants mais toujours valables (fenêtre observable existante) : la nuit était pleine
  // avant leur tour. Les autres (déjà invalides) n'arrivent normalement jamais ici — `candidates` est
  // censé ne contenir que des candidats déjà validés par le hook — mais le filtre reste une garde.
  const capacityExceeded: ExcludedCandidate[] = pool
    .filter((candidate) => candidate.windows.some((window) => window.quality >= MIN_SCHEDULABLE_QUALITY))
    .map((candidate) => ({ object: candidate.object, reason: { code: "capacityExceeded" } }));

  items.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

  return {
    items,
    excluded: [...preExcluded, ...capacityExceeded],
    summary: {
      gearLabel: context.gearLabel,
      rangeStart: settings.nightRange.start,
      rangeEnd: settings.nightRange.end,
      moonIlluminationPercent: context.moonIlluminationPercent,
      moonsetAt: context.moonsetAt,
    },
  };
};
