import { getObservationalQualityWindows, type Constraint, type GeographicCoordinate, type ObservationalQualityWindow } from "@observerly/astrometry";
import { getObjectEquatorialCoordinateResolver } from "../../catalog/objectEphemeris";
import type { CatalogObjectDetail } from "../../../types/catalog/CatalogObject";

// Résout la position de l'objet une seule fois, au milieu de l'intervalle demandé (approximation
// consciente : négligeable sur une seule nuit, y compris pour les planètes — voir
// getObjectEquatorialCoordinateResolver), puis délègue tout le scoring astro à observerly.
// `null` si l'objet n'a ni position fixe ni éphéméride exploitable (ex: provider inconnu).
export const scoreCandidateAstro = (
  object: CatalogObjectDetail,
  observer: GeographicCoordinate,
  interval: { from: Date; to: Date },
  constraints: Constraint[]
): ObservationalQualityWindow[] | null => {
  const resolver = getObjectEquatorialCoordinateResolver(object, observer);
  if (!resolver) return null;

  const midDate = new Date((interval.from.getTime() + interval.to.getTime()) / 2);
  const target = resolver(midDate);

  return getObservationalQualityWindows(interval, observer, target, constraints);
};
