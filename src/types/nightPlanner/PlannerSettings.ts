import { GpsLocation } from "../gpsLocation";
import { ObjectTypeFilterId } from "./ObjectTypeFilter";
import { PlannerMode } from "./PlannerMode";

// Lieu choisi dans le formulaire : soit un observatoire enregistré (par id, résolu au moment du
// calcul pour rester à jour s'il est modifié entre-temps), soit des coordonnées saisies à la main —
// jamais les deux en même temps.
export type PlannerLocationChoice =
  | { kind: "observatory"; observatoryId: string }
  | { kind: "coordinates"; location: GpsLocation };

export type PlannerSettings = {
  location: PlannerLocationChoice | null;
  date: Date;
  nightRange: { start: Date; end: Date };
  adaptToWeather: boolean;
  // Id d'un FieldSimulatorCombo (src/helpers/fieldSimulator/setupCombos.ts) — null si aucun
  // matériel sélectionné (pas de filtre de champ appliqué).
  gearComboId: string | null;
  minutesPerObject: number;
  maxObjects: number;
  minAltitudeDeg: number;
  maxMagnitude: number;
  objectTypes: ObjectTypeFilterId[];
  mode: PlannerMode;
  // Utilisé seulement si mode === "astrophoto" (nombre de poses = minutesPerObject*60 / ce temps).
  subExposureSeconds: number;
};
