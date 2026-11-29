import { getLocalSiderealTime, type GeographicCoordinate } from "@observerly/astrometry";
import { listObjects } from "../api/catalog/objects";
import type { CatalogObjectSummary } from "../../types/catalog/CatalogObject";

// Demi-largeur (en heures d'ascension droite) de la bande autour du méridien dans laquelle on va
// chercher un exemple d'objet connu "qui passe au sud maintenant" — assez large pour trouver un
// Messier brillant la plupart du temps (ils ne sont pas répartis uniformément en RA), assez étroit
// pour rester une approximation raisonnable de "en ce moment".
const MERIDIAN_RA_HALF_WINDOW_HOURS = 1;
const MERIDIAN_MAX_MAGNITUDE = 7;
const MERIDIAN_FETCH_LIMIT = 20;
const MERIDIAN_EXAMPLE_COUNT = 2;

// `getLocalSiderealTime` (@observerly/astrometry) renvoie des heures, mais PAS bornées à [0, 24[
// (ex: longitude 180° peut renvoyer une valeur > 24, voir le commentaire du calcul). Toujours
// repasser par cette fonction avant d'afficher ou de convertir en degrés.
export const getNormalizedLocalSiderealTimeHours = (date: Date, observer: GeographicCoordinate): number => {
  const hours = getLocalSiderealTime(date, observer.longitude);
  return ((hours % 24) + 24) % 24;
};

// "1h 23m 45s" → "01:23:45" (jamais négatif après normalisation ci-dessus, mais on sécurise quand
// même l'arrondi : 59,9995s ne doit pas afficher "60" secondes).
export const formatHoursAsClock = (hours: number): string => {
  const totalSeconds = Math.round(hours * 3600) % 86400;
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (value: number) => value.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

// "1h 23m 45s" → "1h23" (format "Xh YY" déjà utilisé ailleurs dans l'app pour une ascension droite,
// plus court que l'horloge complète, pour les exemples d'objets au méridien).
export const formatHoursAsShortRa = (hours: number): string => {
  const totalMinutes = Math.round(hours * 60) % 1440;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h${m.toString().padStart(2, "0")}`;
};

export type MeridianHighlight = { object: CatalogObjectSummary; raHours: number };

// Un ou deux objets du ciel profond connus dont l'ascension droite est proche du méridien local
// MAINTENANT (donc visibles plein sud, à leur plus haute altitude de la nuit) — purement illustratif
// ("Ex. M 31... passe plein sud"), pas une liste exhaustive de tout ce qui transite. `null` si rien
// d'assez brillant dans la bande (rare, mais possible selon l'heure).
export const getMeridianHighlights = async (lstHours: number): Promise<MeridianHighlight[] | null> => {
  const raCenterDeg = lstHours * 15;
  const raHalfWindowDeg = MERIDIAN_RA_HALF_WINDOW_HOURS * 15;
  const raMin = ((raCenterDeg - raHalfWindowDeg) % 360 + 360) % 360;
  const raMax = ((raCenterDeg + raHalfWindowDeg) % 360 + 360) % 360;

  const response = await listObjects({
    kind: "dso",
    bbox: { raMin, raMax, decMin: -90, decMax: 90 },
    maxMag: MERIDIAN_MAX_MAGNITUDE,
    limit: MERIDIAN_FETCH_LIMIT,
  });
  const candidates = response?.data.filter((object) => object.position && object.magnitude != null) ?? [];
  if (candidates.length === 0) return null;

  const sortedByBrightness = [...candidates].sort((a, b) => (a.magnitude ?? 99) - (b.magnitude ?? 99));
  return sortedByBrightness.slice(0, MERIDIAN_EXAMPLE_COUNT).map((object) => ({
    object,
    raHours: object.position!.ra / 15,
  }));
};
