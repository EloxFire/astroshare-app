import type { GeographicCoordinate } from "@observerly/astrometry";
import type { Observatory } from "../../types/observatory";
import type { PlannerLocationChoice } from "../../types/nightPlanner/PlannerSettings";

// Résout la coordonnée géographique de l'observateur à partir du lieu choisi dans le formulaire :
// soit un observatoire enregistré (par id, toujours relu depuis le store pour rester à jour),
// soit des coordonnées saisies à la main. Partagé entre useNightPlan (génération du plan) et
// NightPlannerContext (calcul live de la fenêtre de nuit astronomique pendant que l'utilisateur
// règle le formulaire).
export const resolveObserver = (location: PlannerLocationChoice | null, observatories: Observatory[]): GeographicCoordinate | null => {
  if (!location) return null;

  const gpsLocation = location.kind === "observatory"
    ? observatories.find((observatory) => observatory.id === location.observatoryId) ?? null
    : location.location;
  if (!gpsLocation) return null;

  return { latitude: gpsLocation.latitude, longitude: gpsLocation.longitude, elevation: gpsLocation.elevation ?? undefined };
};
