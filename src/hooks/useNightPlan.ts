import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { getLunarEquatorialCoordinate, getLunarIllumination } from "@observerly/astrometry";
import { useUserDataStore } from "../store/userData.store";
import { getWeather } from "../helpers/api/weather/weather";
import { getAstroConditions } from "../helpers/api/weather/astroConditions";
import { findNextHorizonCrossing } from "../helpers/astrometry/altitude/altitudeCurve";
import { getFieldSimulatorCombos, getComboLabel } from "../helpers/fieldSimulator/setupCombos";
import { checkFieldFit } from "../helpers/nightPlanner/fieldFit";
import { resolveObserver } from "../helpers/nightPlanner/resolveObserver";
import { queryCandidateSummaries } from "../helpers/nightPlanner/candidates/queryCandidateSummaries";
import { resolveCandidateDetails } from "../helpers/nightPlanner/candidates/resolveCandidateDetails";
import { scoreCandidateAstro } from "../helpers/nightPlanner/candidates/scoreCandidate";
import { deriveExclusionReason } from "../helpers/nightPlanner/candidates/exclusionReason";
import { buildVisualConstraints, buildAstrophotoConstraints } from "../helpers/nightPlanner/constraints/buildConstraints";
import { getHourlyObservabilityForecast } from "../helpers/nightPlanner/hourlyWeatherForecast";
import { buildVisualPlan } from "../helpers/nightPlanner/scheduler/buildVisualPlan";
import { buildAstrophotoPlan } from "../helpers/nightPlanner/scheduler/buildAstrophotoPlan";
import type { EvaluatedCandidate } from "../helpers/nightPlanner/candidates/evaluatedCandidate";
import type { ExcludedCandidate } from "../types/nightPlanner/ExclusionReason";
import type { PlannerSettings } from "../types/nightPlanner/PlannerSettings";
import type { VisualPlan } from "../types/nightPlanner/VisualPlan";
import type { AstrophotoPlan } from "../types/nightPlanner/AstrophotoPlan";

// Même seuil que buildVisualPlan.ts/buildAstrophotoPlan.ts/exclusionReason.ts : 0 = neutre sur
// l'index de qualité observerly, sous ce seuil un candidat n'est pas considéré observable.
const MIN_OBSERVABLE_QUALITY = 0;
// Nombre de fiches complètes (/v3/objects/:id) résolues par génération de plan — voir
// resolveCandidateDetails.ts.
const DETAIL_FETCH_CAP = 60;

export type NightPlanError = "noLocation" | "weatherUnavailable" | "unknown";

// Orchestre tout le moteur pur de src/helpers/nightPlanner/ (requête catalogue, fiches complètes,
// scoring astro + météo, allocation) pour produire un plan — seul point d'entrée asynchrone de
// l'écran Planificateur de nuit. Pas de nouveau contexte météo/matériel : useUserDataStore suffit,
// la météo/les conditions astro du LIEU CHOISI (pas forcément la position courante de l'app) sont
// récupérées directement ici via les mêmes helpers API que WeatherDataContext.
export const useNightPlan = () => {
  // Réutilise les clés de secours déjà traduites du simulateur de champ (mêmes 3 cas : instrument/
  // oculaire/caméra sans nom) plutôt que de les dupliquer dans un nouveau namespace.
  const { t } = useTranslation("tools/fieldSimulator");
  const observatories = useUserDataStore((state) => state.observatories);
  const setups = useUserDataStore((state) => state.gear.setups);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<NightPlanError | null>(null);

  const generatePlan = useCallback(async (settings: PlannerSettings): Promise<VisualPlan | AstrophotoPlan | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const observer = resolveObserver(settings.location, observatories);
      if (!observer) {
        setError("noLocation");
        return null;
      }

      const [weather, astro] = await Promise.all([
        getWeather(observer.latitude, observer.longitude),
        getAstroConditions(observer.latitude, observer.longitude),
      ]);

      if (!weather) {
        setError("weatherUnavailable");
        return null;
      }

      const combos = getFieldSimulatorCombos(setups);
      const combo = settings.gearComboId ? combos.find((candidateCombo) => candidateCombo.id === settings.gearComboId) ?? null : null;
      const gearLabel = combo ? getComboLabel(combo, t("combos.unnamedScope"), t("combos.unnamedEyepiece"), t("combos.unnamedCamera")) : null;

      const constraints = settings.mode === "visual" ? buildVisualConstraints(settings) : buildAstrophotoConstraints(settings);
      const interval = { from: settings.nightRange.start, to: settings.nightRange.end };

      const summaries = await queryCandidateSummaries(settings.objectTypes, settings.maxMagnitude);
      const details = await resolveCandidateDetails(summaries, DETAIL_FETCH_CAP);

      const valid: EvaluatedCandidate[] = [];
      const excluded: ExcludedCandidate[] = [];

      for (const detail of details) {
        const fieldFit = checkFieldFit(detail, combo);
        const fitsField = !fieldFit || fieldFit.fits;
        const windows = fitsField ? scoreCandidateAstro(detail, observer, interval, constraints) : null;
        const bestQuality = windows && windows.length > 0 ? Math.max(...windows.map((window) => window.quality)) : null;

        if (bestQuality !== null && bestQuality >= MIN_OBSERVABLE_QUALITY && windows) {
          valid.push({ object: detail, windows });
        } else {
          excluded.push({ object: detail, reason: deriveExclusionReason(windows, fieldFit) });
        }
      }

      const weatherForecast = getHourlyObservabilityForecast(weather, astro, settings.nightRange);
      const moonIlluminationPercent = Math.round(getLunarIllumination(settings.nightRange.start));
      const moonsetAt = findNextHorizonCrossing(settings.nightRange.start, observer, getLunarEquatorialCoordinate, "set", 0) ?? null;

      if (settings.mode === "visual") {
        return buildVisualPlan(valid, excluded, settings, weatherForecast, { observer, gearLabel, moonIlluminationPercent, moonsetAt });
      }
      return buildAstrophotoPlan(valid, excluded, settings, { observer, gearLabel, moonIlluminationPercent, moonsetAt });
    } catch (caughtError) {
      console.error("[useNightPlan] Erreur lors de la génération du plan", caughtError);
      setError("unknown");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [observatories, setups, t]);

  return { generatePlan, isLoading, error };
};
