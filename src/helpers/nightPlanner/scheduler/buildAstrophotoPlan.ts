import type { GeographicCoordinate } from "@observerly/astrometry";
import { getAltitudeCurve } from "../../astrometry/altitude/altitudeCurve";
import { getObjectEquatorialCoordinateResolver } from "../../catalog/objectEphemeris";
import type { CatalogObjectDetail } from "../../../types/catalog/CatalogObject";
import type { AstrophotoPlan, AstrophotoTarget, AstrophotoTargetWindow } from "../../../types/nightPlanner/AstrophotoPlan";
import type { ExcludedCandidate } from "../../../types/nightPlanner/ExclusionReason";
import type { PlannerSettings } from "../../../types/nightPlanner/PlannerSettings";
import type { EvaluatedCandidate } from "../candidates/evaluatedCandidate";

// Même seuil que buildVisualPlan.ts/exclusionReason.ts : 0 = neutre sur l'index observerly.
const MIN_SCHEDULABLE_QUALITY = 0;
// Lune jugée "gênante" au-delà de cette illumination — sert uniquement au badge par cible
// (moonBadge), pas au scoring (déjà pris en compte par MoonIlluminationConstraint, voir
// buildConstraints.ts).
const MOON_BRIGHT_ILLUMINATION_PERCENT = 40;

const computeMaxAltitudeDeg = (object: CatalogObjectDetail, observer: GeographicCoordinate, nightRange: { start: Date; end: Date }): number => {
  const resolver = getObjectEquatorialCoordinateResolver(object, observer);
  if (!resolver) return 0;

  const curve = getAltitudeCurve(nightRange.start, observer, resolver);
  const inRange = curve.filter((point) => point.date.getTime() >= nightRange.start.getTime() && point.date.getTime() <= nightRange.end.getTime());
  const points = inRange.length > 0 ? inRange : curve;
  return Math.max(...points.map((point) => point.altitude));
};

// "present" : Lune brillante encore levée sur toute la fenêtre d'observation de la cible ;
// "lowAfter" : elle se couche pendant cette fenêtre (dégagé après son coucher, utile à savoir pour
// décider de démarrer la prise de vue avant ou après) ; "none" : pas de gêne (Lune peu lumineuse, ou
// déjà couchée avant le début).
const deriveMoonBadge = (windows: AstrophotoTargetWindow[], moonIlluminationPercent: number, moonsetAt: Date | null): AstrophotoTarget["moonBadge"] => {
  if (moonIlluminationPercent < MOON_BRIGHT_ILLUMINATION_PERCENT || !moonsetAt) return "none";

  const windowStart = windows[0]?.interval.from;
  const windowEnd = windows[windows.length - 1]?.interval.to;
  if (!windowStart || !windowEnd) return "none";

  if (moonsetAt.getTime() <= windowStart.getTime()) return "none";
  if (moonsetAt.getTime() >= windowEnd.getTime()) return "present";
  return "lowAfter";
};

export type AstrophotoPlanContext = {
  observer: GeographicCoordinate;
  gearLabel: string | null;
  moonIlluminationPercent: number;
  moonsetAt: Date | null;
};

// Pas d'allocation de créneaux (contrairement au mode Visuel) : en astrophoto, chaque cible retenue
// garde toutes ses fenêtres observables de la nuit (affichées en Gantt), l'utilisateur décide lequel
// de ses instruments/nuits il dédie à laquelle — ce module se limite à classer les candidats par
// qualité et à ne garder que les `maxObjects` meilleurs.
export const buildAstrophotoPlan = (
  candidates: EvaluatedCandidate[],
  preExcluded: ExcludedCandidate[],
  settings: PlannerSettings,
  context: AstrophotoPlanContext
): AstrophotoPlan => {
  const ranked = candidates
    .map((candidate) => ({ candidate, bestQuality: Math.max(...candidate.windows.map((window) => window.quality)) }))
    .filter(({ bestQuality }) => bestQuality >= MIN_SCHEDULABLE_QUALITY)
    .sort((a, b) => b.bestQuality - a.bestQuality);

  const kept = ranked.slice(0, settings.maxObjects);
  const overflow = ranked.slice(settings.maxObjects);

  const exposureCount = Math.floor((settings.minutesPerObject * 60) / settings.subExposureSeconds);
  const totalIntegrationMinutes = (exposureCount * settings.subExposureSeconds) / 60;

  const targets: AstrophotoTarget[] = kept.map(({ candidate }) => {
    const windows: AstrophotoTargetWindow[] = [...candidate.windows]
      .sort((a, b) => a.interval.from.getTime() - b.interval.from.getTime())
      .map((window) => ({ interval: window.interval, quality: window.quality }));

    return {
      object: candidate.object,
      windows,
      moonBadge: deriveMoonBadge(windows, context.moonIlluminationPercent, context.moonsetAt),
      exposureCount,
      subExposureSeconds: settings.subExposureSeconds,
      totalIntegrationMinutes,
      maxAltitudeDeg: computeMaxAltitudeDeg(candidate.object, context.observer, settings.nightRange),
    };
  });

  const capacityExceeded: ExcludedCandidate[] = overflow.map(({ candidate }) => ({
    object: candidate.object,
    reason: { code: "capacityExceeded" },
  }));

  return {
    targets,
    excluded: [...preExcluded, ...capacityExceeded],
    summary: {
      gearLabel: context.gearLabel,
      rangeStart: settings.nightRange.start,
      rangeEnd: settings.nightRange.end,
      moonIlluminationPercent: context.moonIlluminationPercent,
    },
  };
};
