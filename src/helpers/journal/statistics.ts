import { AstronomySession } from "../../types/statistics/AstronomySession";
import { ObjectObservationRecord } from "../../types/statistics/ObjectObservationRecord";
import { ObservedObject, getSessionMinutes } from "./sessions";
import { formatLocationLabel } from "../format";

// "a, b et c" — jointure localisée sans `Intl.ListFormat` (absent de Hermes, le moteur JS de React
// Native : `new Intl.ListFormat(...)` y plante, "undefined cannot be used as a constructor").
export const joinWithAnd = (items: string[], andWord: string): string => {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ${andWord} ${items[items.length - 1]}`;
};

export const getSessionsPerMonth = (sessions: AstronomySession[]): number[] => {
  const counts = new Array(12).fill(0);
  for (const session of sessions) counts[new Date(session.startTime).getMonth()] += 1;
  return counts;
};

// Objets distincts observés chaque mois (un même objet revu le même mois ne compte qu'une fois,
// mais compte à nouveau dans un autre mois). Photo/dessin comptent comme "observé" au même titre
// que l'oculaire : avoir pu le photographier ou le dessiner suppose de l'avoir déjà vu. Compte aussi
// les compteurs rapides (fiche objet, voir incrementObjectObservationCount) même sans session : sans
// ça, un objet uniquement suivi depuis sa fiche n'apparaissait jamais dans ce graphique.
// `sessions` est déjà filtré par période par l'appelant (voir Statistics.tsx) ; `objectsObserved` ne
// l'est pas (ses timestamps n'ont pas de notion de "session"), donc `year` filtre ses timestamps —
// `null` pour "depuis le début".
export const getObjectsPerMonth = (
  sessions: AstronomySession[],
  objectsObserved: Record<string, ObjectObservationRecord>,
  year: number | null
): number[] => {
  const perMonth: Set<string>[] = Array.from({ length: 12 }, () => new Set());

  for (const session of sessions) {
    const month = new Date(session.startTime).getMonth();
    for (const { object } of session.observedObjects) perMonth[month].add(object.id);
  }

  for (const [objectId, record] of Object.entries(objectsObserved)) {
    const timestamps = [
      ...(record.observationTimestamps ?? []),
      ...(record.drawingTimestamps ?? []),
      ...(record.photographTimestamps ?? []),
    ];
    for (const timestamp of timestamps) {
      const date = new Date(timestamp);
      if (year !== null && date.getFullYear() !== year) continue;
      perMonth[date.getMonth()].add(objectId);
    }
  }

  return perMonth.map((ids) => ids.size);
};

// Entrées (mois, catégorie...) à égalité à la valeur la plus haute d'un tableau — `null` si vide
// (max = 0). Générique : sert aux sessions comme aux objets distincts par mois.
export const getMostActiveMonths = (monthCounts: number[]): { monthIndices: number[]; count: number } | null => {
  const count = Math.max(...monthCounts);
  if (count === 0) return null;
  const monthIndices = monthCounts.reduce<number[]>((acc, value, index) => (value === count ? [...acc, index] : acc), []);
  return { monthIndices, count };
};

export type LocationRanking = {
  key: string;
  name: string;
  sessionCount: number;
  totalMinutes: number;
  averageGrade: number | null; // moyenne des 3 notes confondues (seeing/transparence/noirceur)
};

// Même clé de déduplication que getVisitedPlacesCount (sessions.ts) : id d'observatoire sinon
// coordonnées GPS arrondies (~100m).
export const getLocationRankings = (sessions: AstronomySession[], unknownLabel: string): LocationRanking[] => {
  const places = new Map<string, LocationRanking & { gradeSum: number; gradeCount: number }>();

  for (const session of sessions) {
    const key = session.observatoryId ?? `${session.location.latitude.toFixed(3)},${session.location.longitude.toFixed(3)}`;
    let place = places.get(key);
    if (!place) {
      place = { key, name: formatLocationLabel(session.location, unknownLabel), sessionCount: 0, totalMinutes: 0, averageGrade: null, gradeSum: 0, gradeCount: 0 };
      places.set(key, place);
    }
    place.sessionCount += 1;
    place.totalMinutes += getSessionMinutes(session);

    const grades = [session.grades.seeing, session.grades.transparency, session.grades.darkness].filter((g): g is number => g != null);
    if (grades.length > 0) {
      place.gradeSum += grades.reduce((acc, g) => acc + g, 0) / grades.length;
      place.gradeCount += 1;
    }
  }

  return Array.from(places.values())
    .map(({ gradeSum, gradeCount, ...place }) => ({ ...place, averageGrade: gradeCount > 0 ? gradeSum / gradeCount : null }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
};

export type SetupUsage = { id: string; name: string; sessionCount: number; totalMinutes: number };

// session.setups garde une copie des Setup au moment de l'enregistrement (voir AddSession) : pas
// besoin de les retrouver dans le store, leur nom reste celui d'alors même si renommés/supprimés depuis.
export const getSetupUsage = (sessions: AstronomySession[]): SetupUsage[] => {
  const setups = new Map<string, SetupUsage>();
  for (const session of sessions) {
    for (const setup of session.setups ?? []) {
      let usage = setups.get(setup.id);
      if (!usage) {
        usage = { id: setup.id, name: setup.name, sessionCount: 0, totalMinutes: 0 };
        setups.set(setup.id, usage);
      }
      usage.sessionCount += 1;
      usage.totalMinutes += getSessionMinutes(session);
    }
  }
  return Array.from(setups.values()).sort((a, b) => b.sessionCount - a.sessionCount);
};

export type SessionEventCounts = {
  photos: number;
  drawings: number;
  meteors: number;
  comets: number;
  eclipses: number;
  transits: number;
  occultations: number;
};

// Nombre de sessions où chaque évènement a été coché — pas un compte d'objets, un compte de sessions.
export const getSessionEventCounts = (sessions: AstronomySession[]): SessionEventCounts => {
  const counts: SessionEventCounts = { photos: 0, drawings: 0, meteors: 0, comets: 0, eclipses: 0, transits: 0, occultations: 0 };
  for (const session of sessions) {
    if (session.astrophotos) counts.photos += 1;
    if (session.drawings) counts.drawings += 1;
    if (session.observations.meteors) counts.meteors += 1;
    if (session.observations.comets) counts.comets += 1;
    if (session.observations.eclipses) counts.eclipses += 1;
    if (session.observations.transits) counts.transits += 1;
    if (session.observations.occultations) counts.occultations += 1;
  }
  return counts;
};

export type CategoryBreakdown = { category: string; distinctCount: number; totalObservations: number };

export const getCategoryBreakdown = (observed: Map<string, ObservedObject>): CategoryBreakdown[] => {
  const byCategory = new Map<string, CategoryBreakdown>();
  for (const entry of observed.values()) {
    let bucket = byCategory.get(entry.category);
    if (!bucket) {
      bucket = { category: entry.category, distinctCount: 0, totalObservations: 0 };
      byCategory.set(entry.category, bucket);
    }
    bucket.distinctCount += 1;
    bucket.totalObservations += entry.observedCount;
  }
  return Array.from(byCategory.values()).sort((a, b) => b.distinctCount - a.distinctCount);
};

// Classement "objets favoris" : seulement ceux avec une vraie activité sur cette dimension (un
// objet seulement favorisé, sans compteur, n'y apparaît pas).
export const getTopObjects = (
  observed: Map<string, ObservedObject>,
  dimension: "observedCount" | "photographedCount" | "sketchedCount",
  limit = 5
): ObservedObject[] =>
  Array.from(observed.values())
    .filter((entry) => entry[dimension] > 0)
    .sort((a, b) => b[dimension] - a[dimension])
    .slice(0, limit);
