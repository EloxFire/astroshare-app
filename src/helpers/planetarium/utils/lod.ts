import { MathUtils } from "three";

// Degrés de part et d'autre du seuil où le fondu (shaders DsoLayer/StarsLayer/DsoImageLayer) ramène
// progressivement l'opacité à 0 plutôt qu'une coupure nette — même valeur côté sélection
// (ObjectPicker.ts) pour qu'un objet encore un peu visible (fondu, pas totalement caché) reste
// tappable : garder ces deux usages synchronisés (GLSL ne peut pas importer cette constante).
export const LOD_FEATHER = 0.5;

export type LodConfig = {
  // FOV (degrés) au-delà duquel on reste bloqué sur `wideLimitMagnitude` (dézoomé, vue d'ensemble :
  // ne montrer que les objets les plus marquants pour ne pas noyer l'écran — retour utilisateur).
  wideFovDeg: number;
  // FOV en-deçà duquel on atteint `fullLimitMagnitude` (zoomé : tout ce qui a été récupéré, voir
  // STAR_MAX_MAGNITUDE/DSO_MAX_MAGNITUDE dans SceneBuilder.ts — `fullLimitMagnitude` DOIT rester
  // <= cette limite de récupération, zoomer ne peut pas révéler un objet jamais chargé).
  narrowFovDeg: number;
  wideLimitMagnitude: number;
  fullLimitMagnitude: number;
};

// Magnitude limite (objets plus faibles masqués) pour le FOV courant — interpolée en log2(FOV) entre
// les deux points de calage ci-dessus : le zoom perçu est multiplicatif (passer de 120° à 60° "zoome"
// autant que de 60° à 30°), un calcul linéaire en FOV brut tasserait tout l'effet sur les FOV larges.
export const computeLimitingMagnitude = (fovDeg: number, config: LodConfig): number => {
  const { wideFovDeg, narrowFovDeg, wideLimitMagnitude, fullLimitMagnitude } = config;
  const t = MathUtils.clamp(
    (Math.log2(wideFovDeg) - Math.log2(fovDeg)) / (Math.log2(wideFovDeg) - Math.log2(narrowFovDeg)),
    0,
    1
  );
  return wideLimitMagnitude + t * (fullLimitMagnitude - wideLimitMagnitude);
};
