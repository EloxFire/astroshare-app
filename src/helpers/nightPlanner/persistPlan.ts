import type { FormatDate } from "../../hooks/useAppUnits";
import { formatShortMonth } from "../format";
import { generateCustomId } from "../ids";
import type { AstrophotoPlan } from "../../types/nightPlanner/AstrophotoPlan";
import type { PlannerMode } from "../../types/nightPlanner/PlannerMode";
import type { PlannerSettings } from "../../types/nightPlanner/PlannerSettings";
import type {
  SavedAstrophotoPlan,
  SavedNightPlan,
  SavedPlannerSettings,
  SavedVisualPlan,
} from "../../types/nightPlanner/SavedNightPlan";
import type { VisualPlan } from "../../types/nightPlanner/VisualPlan";

// "Nuit du 19 nov. · Plateau de Valensole" — `nightOfLabel` ("Nuit du") est passé déjà traduit par
// l'appelant (composant, qui a accès à t()) : ce module reste un helper pur, sans dépendance à
// react-i18next, comme le reste du moteur de calcul.
export const buildPlanLabel = (nightOfLabel: string, nightRangeStart: Date, locationLabel: string, formatDate: FormatDate): string =>
  `${nightOfLabel} ${formatDate(nightRangeStart).format("D")} ${formatShortMonth(formatDate(nightRangeStart))} · ${locationLabel}`;

const serializeSettings = (settings: PlannerSettings): SavedPlannerSettings => ({
  ...settings,
  date: settings.date.getTime(),
  nightRange: { start: settings.nightRange.start.getTime(), end: settings.nightRange.end.getTime() },
});

const serializeVisualPlan = (plan: VisualPlan): SavedVisualPlan => ({
  items: plan.items.map((item) => ({
    object: item.object,
    startAt: item.startAt.getTime(),
    endAt: item.endAt.getTime(),
    altitudeDeg: item.altitudeDeg,
    azimuthDeg: item.azimuthDeg,
    qualityIndex: item.qualityIndex,
  })),
  excluded: plan.excluded,
  summary: {
    gearLabel: plan.summary.gearLabel,
    rangeStart: plan.summary.rangeStart.getTime(),
    rangeEnd: plan.summary.rangeEnd.getTime(),
    moonIlluminationPercent: plan.summary.moonIlluminationPercent,
    moonsetAt: plan.summary.moonsetAt?.getTime() ?? null,
  },
});

const serializeAstrophotoPlan = (plan: AstrophotoPlan): SavedAstrophotoPlan => ({
  targets: plan.targets.map((target) => ({
    object: target.object,
    windows: target.windows.map((window) => ({
      interval: { from: window.interval.from.getTime(), to: window.interval.to.getTime() },
      quality: window.quality,
    })),
    moonBadge: target.moonBadge,
    exposureCount: target.exposureCount,
    subExposureSeconds: target.subExposureSeconds,
    totalIntegrationMinutes: target.totalIntegrationMinutes,
    maxAltitudeDeg: target.maxAltitudeDeg,
  })),
  excluded: plan.excluded,
  summary: {
    gearLabel: plan.summary.gearLabel,
    rangeStart: plan.summary.rangeStart.getTime(),
    rangeEnd: plan.summary.rangeEnd.getTime(),
    moonIlluminationPercent: plan.summary.moonIlluminationPercent,
  },
});

// `excluded` ne contient aucun champ `Date` (voir ExclusionReason.ts) : reporté tel quel dans les
// deux sens, jamais besoin de le convertir.
export const serializePlanForStorage = (mode: PlannerMode, settings: PlannerSettings, plan: VisualPlan | AstrophotoPlan, label: string): SavedNightPlan => ({
  id: generateCustomId(),
  createdAt: Date.now(),
  label,
  mode,
  settings: serializeSettings(settings),
  plan: mode === "visual" ? serializeVisualPlan(plan as VisualPlan) : serializeAstrophotoPlan(plan as AstrophotoPlan),
});

const deserializeSettings = (saved: SavedPlannerSettings): PlannerSettings => ({
  ...saved,
  date: new Date(saved.date),
  nightRange: { start: new Date(saved.nightRange.start), end: new Date(saved.nightRange.end) },
});

const deserializeVisualPlan = (saved: SavedVisualPlan): VisualPlan => ({
  items: saved.items.map((item) => ({
    object: item.object,
    startAt: new Date(item.startAt),
    endAt: new Date(item.endAt),
    altitudeDeg: item.altitudeDeg,
    azimuthDeg: item.azimuthDeg,
    qualityIndex: item.qualityIndex,
  })),
  excluded: saved.excluded,
  summary: {
    gearLabel: saved.summary.gearLabel,
    rangeStart: new Date(saved.summary.rangeStart),
    rangeEnd: new Date(saved.summary.rangeEnd),
    moonIlluminationPercent: saved.summary.moonIlluminationPercent,
    moonsetAt: saved.summary.moonsetAt !== null ? new Date(saved.summary.moonsetAt) : null,
  },
});

const deserializeAstrophotoPlan = (saved: SavedAstrophotoPlan): AstrophotoPlan => ({
  targets: saved.targets.map((target) => ({
    object: target.object,
    windows: target.windows.map((window) => ({
      interval: { from: new Date(window.interval.from), to: new Date(window.interval.to) },
      quality: window.quality,
    })),
    moonBadge: target.moonBadge,
    exposureCount: target.exposureCount,
    subExposureSeconds: target.subExposureSeconds,
    totalIntegrationMinutes: target.totalIntegrationMinutes,
    maxAltitudeDeg: target.maxAltitudeDeg,
  })),
  excluded: saved.excluded,
  summary: {
    gearLabel: saved.summary.gearLabel,
    rangeStart: new Date(saved.summary.rangeStart),
    rangeEnd: new Date(saved.summary.rangeEnd),
    moonIlluminationPercent: saved.summary.moonIlluminationPercent,
  },
});

// Inverse de serializePlanForStorage : permet de réafficher un plan enregistré dans les écrans
// résultat SANS recalcul (pas de nouvel appel catalogue/météo), donc toujours identique à ce qui
// avait été généré au moment de l'enregistrement.
export const deserializeSavedPlan = (saved: SavedNightPlan): { settings: PlannerSettings; plan: VisualPlan | AstrophotoPlan } => ({
  settings: deserializeSettings(saved.settings),
  plan: saved.mode === "visual" ? deserializeVisualPlan(saved.plan as SavedVisualPlan) : deserializeAstrophotoPlan(saved.plan as SavedAstrophotoPlan),
});
