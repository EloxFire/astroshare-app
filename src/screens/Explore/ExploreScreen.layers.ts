// Bascules de couches (phase 7 du plan) — un seul endroit pour la forme des données, partagé entre
// ExploreScreen (état + écriture sur les objets three.js) et LayerSettingsPanel (lecture/UI).
export type LayerVisibility = {
  // Lignes/noms/limites de constellation : trois bascules INDÉPENDANTES (retour utilisateur, comme
  // dans les réglages avancés de Stellarium) — avant, un seul "constellations" pilotait à la fois le
  // tracé ET les étiquettes, impossible d'avoir l'un sans l'autre.
  constellationLines: boolean;
  constellationNames: boolean;
  constellationBoundaries: boolean;
  // Mode par défaut (retour utilisateur) : au lieu des 88 constellations à la fois, n'affiche que
  // celle pointée par le centre de la caméra (+ sa limite), recalculée au pan — voir
  // FocusedConstellationLayer.ts. Les 3 bascules ci-dessus restent les interrupteurs "lignes/noms/
  // limites" habituels, juste appliqués à CETTE seule constellation tant que ce mode est actif.
  constellationFocusMode: boolean;
  eqGrid: boolean;
  azGrid: boolean;
  ground: boolean;
  atmosphere: boolean;
};

// Grilles/limites masquées par défaut (comme à la construction de la scène) : utiles pour s'orienter
// mais chargent vite l'écran si elles sont visibles d'emblée. Lignes/noms de constellation, sol,
// atmosphère visibles par défaut (repères de base attendus dès l'ouverture).
export const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  constellationLines: true,
  constellationNames: true,
  constellationBoundaries: false,
  constellationFocusMode: true,
  eqGrid: false,
  azGrid: false,
  ground: true,
  atmosphere: true,
};
