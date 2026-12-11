import { getObjectAngularSize } from "../fieldSimulator/objectAngularSize";
import { getComboFieldOfView, getFieldFitResult, type FieldFitResult } from "../fieldSimulator/fieldOfView";
import type { FieldSimulatorCombo } from "../fieldSimulator/setupCombos";
import type { CatalogObjectDetail } from "../../types/catalog/CatalogObject";

// `null` : pas de taille angulaire exploitable pour cet objet (étoile, petit corps...) ou pas de
// matériel sélectionné — dans les deux cas, pas de filtre de champ à appliquer (voir
// candidates/exclusionReason.ts, qui ne retient "tooLargeForField" que lorsque ce résultat existe).
export const checkFieldFit = (object: CatalogObjectDetail, combo: FieldSimulatorCombo | null): FieldFitResult | null => {
  if (!combo) return null;

  const angularSize = getObjectAngularSize(object);
  if (!angularSize) return null;

  const fieldOfView = getComboFieldOfView(combo);
  if (!fieldOfView) return null;

  return getFieldFitResult(fieldOfView, angularSize);
};
