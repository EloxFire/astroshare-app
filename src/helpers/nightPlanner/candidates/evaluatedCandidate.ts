import type { ObservationalQualityWindow } from "@observerly/astrometry";
import type { CatalogObjectDetail } from "../../../types/catalog/CatalogObject";

// Candidat ayant passé le filtre de champ et disposant d'au moins une fenêtre d'observation
// observerly — produit par le hook d'orchestration (useNightPlan) à partir de
// resolveCandidateDetails/checkFieldFit/scoreCandidateAstro, et consommé par les deux schedulers
// (buildVisualPlan/buildAstrophotoPlan). Les candidats écartés avant ce stade (tooLow, moonGlare,
// tooLargeForField) ne passent jamais par ce type : ils sont déjà des ExcludedCandidate.
export type EvaluatedCandidate = {
  object: CatalogObjectDetail;
  windows: ObservationalQualityWindow[];
};
