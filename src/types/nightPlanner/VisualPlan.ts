import { CatalogObjectDetail } from "../catalog/CatalogObject";
import { ExcludedCandidate } from "./ExclusionReason";

export type VisualTimelineItem = {
  object: CatalogObjectDetail;
  startAt: Date;
  endAt: Date;
  altitudeDeg: number;
  azimuthDeg: number;
  // Index de qualité observerly (getObservationalQuality), [-1, 1] — sert au tri, jamais affiché tel quel.
  qualityIndex: number;
};

export type VisualPlanSummary = {
  gearLabel: string | null;
  rangeStart: Date;
  rangeEnd: Date;
  moonIlluminationPercent: number;
  moonsetAt: Date | null;
};

export type VisualPlan = {
  items: VisualTimelineItem[];
  excluded: ExcludedCandidate[];
  summary: VisualPlanSummary;
};
