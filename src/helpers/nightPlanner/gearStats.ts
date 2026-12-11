import { getCalculationById } from "../calculations/calculations";
import { getComboFieldOfView, type FieldOfView } from "../fieldSimulator/fieldOfView";
import type { FieldSimulatorCombo } from "../fieldSimulator/setupCombos";

export type GearSummaryStats = {
  limitingMagnitude: number | null;
  fieldOfView: FieldOfView | null;
};

// Réutilise le registre de calculs existant (écran "Calculs astronomiques") plutôt que de redupliquer
// la formule de magnitude limite — un seul calcul, `compute`, est pur et ne dépend que de `aperture`.
export const computeGearSummaryStats = (combo: FieldSimulatorCombo | null): GearSummaryStats => {
  if (!combo) return { limitingMagnitude: null, fieldOfView: null };

  const limitingMagnitudeCalculation = getCalculationById("limitingMagnitude");
  const limitingMagnitude = limitingMagnitudeCalculation?.compute({ aperture: combo.scope.aperture }) ?? null;

  return { limitingMagnitude, fieldOfView: getComboFieldOfView(combo) };
};
