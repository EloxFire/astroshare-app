import { AstronomySession } from "../../types/statistics/AstronomySession";
import { ObjectObservationRecord } from "../../types/statistics/ObjectObservationRecord";
import { getObservedObjects } from "./sessions";

export type AchievementStats = {
  messierObserved: number;
  messierPhotographed: number;
  messierSketched: number;
  categoryObserved: Record<string, number>;
  sessionsWithNotes: number;
  maxMagnitudeObserved: number;
  observedIds: Set<string>;
};

// Agrégats dérivés du store (sessions + compteurs rapides, voir getObservedObjects), calculés une
// fois et réutilisés par toutes les conditions de succès (achievements.config.ts/achievementProgress.ts).
export const getAchievementStats = (
  sessions: AstronomySession[],
  objectsObserved: Record<string, ObjectObservationRecord>
): AchievementStats => {
  const observed = getObservedObjects(sessions, objectsObserved);

  let messierObserved = 0;
  let messierPhotographed = 0;
  let messierSketched = 0;
  let maxMagnitudeObserved = 0;
  const categoryObserved: Record<string, number> = {};

  for (const { primary, category, magnitude, photographedCount, sketchedCount } of observed.values()) {
    categoryObserved[category] = (categoryObserved[category] ?? 0) + 1;
    if (magnitude != null) maxMagnitudeObserved = Math.max(maxMagnitudeObserved, magnitude);

    if (/^M\s?\d/.test(primary)) {
      messierObserved += 1;
      if (photographedCount > 0) messierPhotographed += 1;
      if (sketchedCount > 0) messierSketched += 1;
    }
  }

  return {
    messierObserved,
    messierPhotographed,
    messierSketched,
    categoryObserved,
    sessionsWithNotes: sessions.filter((session) => !!session.notes?.trim()).length,
    maxMagnitudeObserved,
    observedIds: new Set(observed.keys()),
  };
};
