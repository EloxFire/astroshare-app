import { GpsLocation } from "./gpsLocation";
import { Observatory } from "./observatory";
import { Telescope } from "./gear/Telescope";
import { Mount } from "./gear/Mount";
import { AstronomySession } from "./statistics/AstronomySession";
import { Camera } from "./gear/Camera";
import { Eyepiece } from "./gear/Eyepiece";
import { Filter } from "./gear/Filter";
import { GuideScope } from "./gear/GuideScope";
import { Focuser } from "./gear/Focuser";
import { Setup } from "./gear/Setup";
import { Checklist, ChecklistItem } from "./checklists/Checklist";
import { WorldClockEntry } from "./worldClocks/WorldClockEntry";
import { ObjectObservationRecord } from "./statistics/ObjectObservationRecord";
import { SavedNightPlan } from "./nightPlanner/SavedNightPlan";

export type UserSettingsState = {
  nightMode: false | true;
  locale: string | null; // null = automatique (langue de l'appareil) ; sinon choix explicite de l'utilisateur
  pinnedTools: [string?, string?, string?, string?, string?]; // Max 5 outils épinglés
  observatories: Observatory[];
  activeObservatoryId: string | null; //uuid d'un observatoire - null = position gps actuelle
  lastKnownLocation: GpsLocation | null; // null = pas encore de position gps connue
  trackedSatellites: number[]; // IDs NORAD suivis (outil Satellites, "Mes satellites")
  units: {
    time: "utc" | "local";
    // Ne compte que si time === "local" : null = fuseau horaire de l'appareil (défaut),
    // sinon fuseau IANA explicite (ex: "Europe/Paris") choisi par l'utilisateur — utile
    // quand l'observateur (position GPS ou observatoire enregistré) n'est pas dans le
    // même fuseau que l'appareil, sinon les heures de lever/coucher affichées sont fausses.
    timezone: string | null;
    distance: "km" | "mi";
    temperature: "celsius" | "fahrenheit";
  },
  statistics: {
    astronomySessions: AstronomySession[];
    // Clé = CatalogObjectSummary.id (ex: "NGC1976", "SS-MARS") — jamais l'objet lui-même, voir
    // ObjectObservationRecord.
    objectsObserved: Record<string, ObjectObservationRecord>; // Liste complète des objets observés par l'utilisateur, avec compteurs et notes personnelles.
  },
  gear: {
    telescopes: Telescope[];
    mounts: Mount[];
    eyepieces: Eyepiece[];
    filters: Filter[];
    cameras: Camera[];
    guideScopes: GuideScope[];
    focusers: Focuser[];
    setups: Setup[];
  }
  checklists: Checklist[];
  // Requêtes textuelles (pas des objets résolus) de la recherche globale, la plus récente en tête,
  // plafonné à 10 (voir addRecentSearch) — rejouer une recherche récente relance search(query)
  // plutôt que de naviguer directement vers un id, plus robuste si le même texte renvoie un
  // résultat différent plus tard (catalogue mis à jour).
  recentSearches: string[];
  // Horloges du monde épinglées par l'utilisateur (outil Horloges, "Mes fuseaux") — purement local,
  // recherche libre de ville (pas une liste d'observatoires), même principe que trackedSatellites.
  worldClocks: WorldClockEntry[];
  // Plans générés par le Planificateur de nuit, enregistrés par l'utilisateur pour consultation
  // ultérieure (voir SavedNightPlan) — plusieurs à la fois, pas de limite arbitraire.
  nightPlans: SavedNightPlan[];
}

export type UserSettingsActions = {
  setNightMode: (newNightModeValue: boolean) => void;
  setLocale: (newLocale: string | null) => void;
  setLastKnownLocation: (newLastKnownLocation: GpsLocation | null) => void;
  addObservatory: (newObservatory: Observatory) => void;
  updateObservatory: (observatoryId: string, updatedObservatory: Observatory) => void;
  removeObservatory: (observatoryIdToRemove: string) => void;
  setActiveObservatoryId: (newActiveObservatoryId: string | null) => void;
  addTrackedSatellite: (noradId: number) => void;
  removeTrackedSatellite: (noradId: number) => void;
  setPinnedTools: (newPinnedTools: [string?, string?, string?, string?, string?]) => void;
  setTimeUnit: (newTimeUnit: "utc" | "local") => void;
  setTimezone: (newTimezone: string | null) => void;
  setDistanceUnit: (newDistanceUnit: "km" | "mi") => void;
  setTemperatureUnit: (newTemperatureUnit: "celsius" | "fahrenheit") => void;
  resetUserData: () => void;
  // Statistics actions
  addAstronomySession: (newSession: AstronomySession) => void;
  removeAstronomySession: (sessionIdToRemove: string) => void;
  // Suivi personnel d'un objet (fiche détail) : favori, compteurs, notes, consultation de la fiche —
  // voir ObjectObservationRecord. Toutes créent l'enregistrement de l'objet s'il n'existe pas encore.
  toggleFavoriteObject: (objectId: string) => void;
  incrementObjectObservationCount: (objectId: string, kind: "observation" | "drawing" | "photograph") => void;
  setObjectNotes: (objectId: string, notes: string) => void;
  recordObjectViewed: (objectId: string, summary: { primary: string; name: string; category: string; magnitude: number | null }) => void;
  // Gear management actions
  addTelescope: (newTelescope: Telescope) => void;
  updateTelescope: (telescopeId: string, updatedTelescope: Telescope) => void;
  removeTelescope: (telescopeIdToRemove: string) => void;
  addMount: (newMount: Mount) => void;
  updateMount: (mountId: string, updatedMount: Mount) => void;
  removeMount: (mountIdToRemove: string) => void;
  addEyepiece: (newEyepiece: Eyepiece) => void;
  updateEyepiece: (eyepieceId: string, updatedEyepiece: Eyepiece) => void;
  removeEyepiece: (eyepieceIdToRemove: string) => void;
  addFilter: (newFilter: Filter) => void;
  updateFilter: (filterId: string, updatedFilter: Filter) => void;
  removeFilter: (filterIdToRemove: string) => void;
  addCamera: (newCamera: Camera) => void;
  updateCamera: (cameraId: string, updatedCamera: Camera) => void;
  removeCamera: (cameraIdToRemove: string) => void;
  addGuideScope: (newGuideScope: GuideScope) => void;
  updateGuideScope: (guideScopeId: string, updatedGuideScope: GuideScope) => void;
  removeGuideScope: (guideScopeIdToRemove: string) => void;
  addFocuser: (newFocuser: Focuser) => void;
  updateFocuser: (focuserId: string, updatedFocuser: Focuser) => void;
  removeFocuser: (focuserIdToRemove: string) => void;
  addSetup: (newSetup: Setup) => void;
  updateSetup: (setupId: string, updatedSetup: Setup) => void;
  removeSetup: (setupIdToRemove: string) => void;
  // Checklists actions
  addChecklist: (newChecklist: Checklist) => void;
  updateChecklist: (checklistId: string, updatedChecklist: Checklist) => void;
  removeChecklist: (checklistIdToRemove: string) => void;
  addChecklistItem: (checklistId: string, newItem: ChecklistItem) => void;
  removeChecklistItem: (checklistId: string, itemIdToRemove: string) => void;
  toggleChecklistItem: (checklistId: string, itemId: string) => void;
  uncheckAllChecklistItems: (checklistId: string) => void;
  // Recherche globale
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  // Horloges du monde
  addWorldClock: (newWorldClock: WorldClockEntry) => void;
  removeWorldClock: (worldClockIdToRemove: string) => void;
  // Planificateur de nuit
  addNightPlan: (newNightPlan: SavedNightPlan) => void;
  removeNightPlan: (nightPlanIdToRemove: string) => void;
}

export type UserSettingsData = UserSettingsState & UserSettingsActions;