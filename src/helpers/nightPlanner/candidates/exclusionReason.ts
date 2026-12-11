import type { ObservationalQualityWindow } from "@observerly/astrometry";
import type { ExclusionReason } from "../../../types/nightPlanner/ExclusionReason";
import type { FieldFitResult } from "../../fieldSimulator/fieldOfView";

// Motif affiché dans "Écartés cette nuit". Le champ prime (un objet qui ne rentre pas dans le champ
// choisi n'a pas d'intérêt à être planifié, quelle que soit sa qualité d'observation) ; sinon :
// aucune fenêtre observable du tout → trop bas (ou jamais de nuit) sur toute la plage ; des fenêtres
// existent mais leur qualité reste mauvaise → la Lune (seule contrainte "douce" du jeu utilisé, voir
// buildConstraints.ts — une contrainte dure aurait déjà vidé `windows`).
export const deriveExclusionReason = (windows: ObservationalQualityWindow[] | null, fieldFit: FieldFitResult | null): ExclusionReason => {
  if (fieldFit && !fieldFit.fits) return { code: "tooLargeForField" };
  if (!windows || windows.length === 0) return { code: "tooLow" };

  const bestQuality = Math.max(...windows.map((window) => window.quality));
  return bestQuality < 0 ? { code: "moonGlare" } : { code: "tooLow" };
};
