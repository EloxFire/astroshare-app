import { IsNight, MoonIlluminationConstraint, MoonSeparationConstraint, TargetAltitudeConstraint, type Constraint } from "@observerly/astrometry";
import type { PlannerSettings } from "../../../types/nightPlanner/PlannerSettings";

// Seul fichier qui importe les classes Constraint d'observerly — toute la logique de scoring
// astronomique (altitude cible, nuit, lune) passe par ce module, jamais directement ailleurs. L'axe
// météo (nuages/seeing/vent/humidité, computeObservabilityScore) reste entièrement séparé, combiné
// seulement au niveau du scheduler (src/helpers/nightPlanner/scheduler/).

export const buildVisualConstraints = (settings: PlannerSettings): Constraint[] => [
  new TargetAltitudeConstraint({ minimum: settings.minAltitudeDeg }),
  new IsNight(),
  new MoonSeparationConstraint(),
  new MoonIlluminationConstraint(),
];

// Même base que le mode Visuel, mais la Lune pèse plus lourd : en astrophoto, un halo lunaire même
// modéré dégrade nettement le signal/bruit d'une pose longue, bien plus qu'une simple gêne visuelle
// à l'oculaire.
const ASTROPHOTO_MOON_WEIGHT = 2;

export const buildAstrophotoConstraints = (settings: PlannerSettings): Constraint[] => [
  new TargetAltitudeConstraint({ minimum: settings.minAltitudeDeg }),
  new IsNight(),
  new MoonSeparationConstraint({ weight: ASTROPHOTO_MOON_WEIGHT }),
  new MoonIlluminationConstraint({ weight: ASTROPHOTO_MOON_WEIGHT }),
];
