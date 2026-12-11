import { PlannerMode } from "./PlannerMode";
import { PlannerSettings } from "./PlannerSettings";
import { VisualPlan } from "./VisualPlan";
import { AstrophotoPlan } from "./AstrophotoPlan";

// Forme PERSISTÉE (store) d'un plan généré : contrairement à PlannerSettings/VisualPlan/
// AstrophotoPlan (forme "moteur", avec de vrais `Date`), tous les champs de date sont ici des
// timestamps `number` — même convention que AstronomySession.startTime/endTime — pour rester
// sérialisables sans ambiguïté par le `persist` AsyncStorage de userData.store.ts. Voir
// persistPlan.ts pour la conversion dans les deux sens.
export type SavedPlannerSettings = Omit<PlannerSettings, "date" | "nightRange"> & {
  date: number;
  nightRange: { start: number; end: number };
};

export type SavedVisualTimelineItem = {
  object: VisualPlan["items"][number]["object"];
  startAt: number;
  endAt: number;
  altitudeDeg: number;
  azimuthDeg: number;
  qualityIndex: number;
};

export type SavedVisualPlan = {
  items: SavedVisualTimelineItem[];
  excluded: VisualPlan["excluded"];
  summary: Omit<VisualPlan["summary"], "rangeStart" | "rangeEnd" | "moonsetAt"> & {
    rangeStart: number;
    rangeEnd: number;
    moonsetAt: number | null;
  };
};

export type SavedAstrophotoTarget = {
  object: AstrophotoPlan["targets"][number]["object"];
  windows: { interval: { from: number; to: number }; quality: number }[];
  moonBadge: AstrophotoPlan["targets"][number]["moonBadge"];
  exposureCount: number;
  subExposureSeconds: number;
  totalIntegrationMinutes: number;
  maxAltitudeDeg: number;
};

export type SavedAstrophotoPlan = {
  targets: SavedAstrophotoTarget[];
  excluded: AstrophotoPlan["excluded"];
  summary: Omit<AstrophotoPlan["summary"], "rangeStart" | "rangeEnd"> & {
    rangeStart: number;
    rangeEnd: number;
  };
};

export type SavedNightPlan = {
  id: string;
  createdAt: number;
  // Généré automatiquement à l'enregistrement (ex: "Nuit du 19 nov. · Plateau de Valensole"),
  // non éditable en v1.
  label: string;
  mode: PlannerMode;
  settings: SavedPlannerSettings;
  plan: SavedVisualPlan | SavedAstrophotoPlan;
};
