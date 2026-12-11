import type { GpsLocation } from "../../types/gpsLocation";
import type { Observatory } from "../../types/observatory";
import type { Setup } from "../../types/gear/Setup";
import type { SessionObservedObject } from "../../types/statistics/AstronomySession";
import type { SavedNightPlan } from "../../types/nightPlanner/SavedNightPlan";
import { deserializeSavedPlan } from "./persistPlan";

export type SessionDraftFromPlan = {
  startDate: Date;
  endDate: Date;
  venueType: "observatory" | "gps" | "unresolved";
  observatoryId: string | null;
  setupIds: string[];
  observedObjects: SessionObservedObject[];
};

// Tolérance de coordonnées (~0,01° ≈ 1km à l'équateur) pour considérer qu'un lieu "coordonnées
// manuelles" du plan correspond à la position GPS actuelle de l'utilisateur — absorbe une légère
// dérive GPS entre deux lectures sans confondre deux lieux réellement différents.
const GPS_MATCH_TOLERANCE_DEG = 0.01;

const matchesCurrentGps = (location: GpsLocation, currentGpsLocation: GpsLocation | null): boolean =>
  currentGpsLocation !== null &&
  Math.abs(location.latitude - currentGpsLocation.latitude) <= GPS_MATCH_TOLERANCE_DEG &&
  Math.abs(location.longitude - currentGpsLocation.longitude) <= GPS_MATCH_TOLERANCE_DEG;

// AddSession ne connaît aujourd'hui que deux lieux possibles : un observatoire enregistré, ou "la
// position GPS actuelle" (voir AddSession.tsx, selectedVenueType) — jamais des coordonnées
// arbitraires. Un plan généré à partir de coordonnées manuelles différentes de la position GPS
// actuelle (ou d'un observatoire depuis supprimé) n'a donc pas de correspondance : "unresolved",
// l'écran affiche alors une bannière et laisse l'utilisateur choisir un lieu lui-même plutôt que de
// forcer un mauvais mapping. Limitation documentée, pas un bug à corriger ici.
const resolveVenue = (
  savedSettings: SavedNightPlan["settings"],
  userObservatories: Observatory[],
  currentGpsLocation: GpsLocation | null
): { venueType: SessionDraftFromPlan["venueType"]; observatoryId: string | null } => {
  const location = savedSettings.location;
  if (location === null) return { venueType: "unresolved", observatoryId: null };

  if (location.kind === "observatory") {
    const stillExists = userObservatories.some((observatory) => observatory.id === location.observatoryId);
    return stillExists ? { venueType: "observatory", observatoryId: location.observatoryId } : { venueType: "unresolved", observatoryId: null };
  }

  return matchesCurrentGps(location.location, currentGpsLocation)
    ? { venueType: "gps", observatoryId: null }
    : { venueType: "unresolved", observatoryId: null };
};

// Un FieldSimulatorCombo.id est `${setupId}:eyepiece:${eyepieceId}` ou `${setupId}:camera:${cameraId}`
// (voir setupCombos.ts) : le setup se retrouve en reprenant la première partie.
const resolveSetupIds = (gearComboId: string | null, userSetups: Setup[]): string[] => {
  if (!gearComboId) return [];
  const setupId = gearComboId.split(":")[0];
  return userSetups.some((setup) => setup.id === setupId) ? [setupId] : [];
};

// Construit un brouillon de session prérempli à partir d'un plan enregistré, consommé par
// AddSession.tsx (paramètre de route fromNightPlanId) pour initialiser son état plutôt que de
// renvoyer vers un formulaire vide. Mode Visuel : un objet par élément de la timeline, "observé à
// l'oculaire" (même valeur par défaut que l'ajout manuel). Mode Astrophoto : un par cible,
// "photographié" — `astrophotos: true` se déduit automatiquement à l'enregistrement
// (AstronomySession, AddSession.handleSaveSession, inchangé).
export const buildSessionDraftFromPlan = (
  saved: SavedNightPlan,
  userObservatories: Observatory[],
  userSetups: Setup[],
  currentGpsLocation: GpsLocation | null
): SessionDraftFromPlan => {
  const { settings, plan } = deserializeSavedPlan(saved);
  const venue = resolveVenue(saved.settings, userObservatories, currentGpsLocation);

  const observedObjects: SessionObservedObject[] = "items" in plan
    ? plan.items.map((item) => ({ object: item.object, observedAtEyepiece: true, photographed: false, sketched: false }))
    : plan.targets.map((target) => ({ object: target.object, observedAtEyepiece: false, photographed: true, sketched: false }));

  return {
    startDate: settings.nightRange.start,
    endDate: settings.nightRange.end,
    venueType: venue.venueType,
    observatoryId: venue.observatoryId,
    setupIds: resolveSetupIds(settings.gearComboId, userSetups),
    observedObjects,
  };
};
