import { CatalogObjectDetail } from "../catalog/CatalogObject";
import { ExcludedCandidate } from "./ExclusionReason";

export type AstrophotoTargetWindow = {
  interval: { from: Date; to: Date };
  quality: number; // -1..1, observerly
};

export type AstrophotoTarget = {
  object: CatalogObjectDetail;
  windows: AstrophotoTargetWindow[];
  moonBadge: "present" | "lowAfter" | "none";
  exposureCount: number;
  subExposureSeconds: number;
  totalIntegrationMinutes: number;
  maxAltitudeDeg: number;
};

export type AstrophotoPlanSummary = {
  gearLabel: string | null;
  rangeStart: Date;
  rangeEnd: Date;
  moonIlluminationPercent: number;
};

export type AstrophotoPlan = {
  targets: AstrophotoTarget[];
  excluded: ExcludedCandidate[];
  summary: AstrophotoPlanSummary;
};
