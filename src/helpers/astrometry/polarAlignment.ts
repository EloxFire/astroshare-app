import { getConstellation, getHourAngle } from "@observerly/astrometry";

// Ascension droite de Polaris (alpha Ursae Minoris), en degrés. 37.9546° (2h 31m 49s) est la
// valeur catalogue J2000.0 ; 45.27° (valeur reprise de la V2) donne un résultat qui correspond à
// celui de SynScan (référence terrain validée) — on garde donc cette dernière plutôt que la
// valeur J2000 brute. Partagé entre PolarScopeScreen et PolarScopeWidget (accueil) : une seule
// source de vérité pour cette valeur réglée empiriquement.
export const POLARIS_RIGHT_ASCENSION_DEGREES = 45.27;

// σ Octantis : étoile de référence pour l'alignement polaire austral (pas d'étoile polaire
// brillante au pôle sud céleste). Coordonnées également quasi-fixes sur l'échelle de temps de
// cette fonctionnalité.
export const SIGMA_OCTANTIS_RIGHT_ASCENSION_DEGREES = 317.19; // 21h 08m 47s
export const SIGMA_OCTANTIS_DECLINATION_DEGREES = -88.9566;

export type PolarAlignmentHemisphere = "north" | "south";

// Hémisphère déduit de la latitude : au nord on s'aligne sur Polaris, au sud sur l'astérisme de
// σ Octantis (pas d'étoile brillante exactement sur le pôle sud céleste).
export const detectHemisphere = (latitude: number): PolarAlignmentHemisphere => (latitude >= 0 ? "north" : "south");

// Nom de la constellation dérivé d'Observerly (getConstellation) plutôt que codé en dur, pour
// rester cohérent avec son propre référentiel (limites IAU) plutôt qu'une source séparée.
export const SOUTH_CONSTELLATION_LABEL = (() => {
  const constellation = getConstellation({ ra: SIGMA_OCTANTIS_RIGHT_ASCENSION_DEGREES, dec: SIGMA_OCTANTIS_DECLINATION_DEGREES });
  return constellation ? `σ ${constellation.abbreviation}` : "";
})();

// Angle horaire (degrés, 0° = haut du réticule, sens horaire) de l'étoile/astérisme de référence
// pour l'hémisphère donné — Polaris au nord, σ Octantis au sud. Même calcul utilisé par
// PolarScopeScreen (écran complet) et PolarScopeWidget (accueil).
export const getReferenceStarAngleDegrees = (date: Date, longitude: number, hemisphere: PolarAlignmentHemisphere): number =>
  hemisphere === "south"
    ? getHourAngle(date, longitude, SIGMA_OCTANTIS_RIGHT_ASCENSION_DEGREES)
    : getHourAngle(date, longitude, POLARIS_RIGHT_ASCENSION_DEGREES);
