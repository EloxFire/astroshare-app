// Ordre de rendu (THREE.Object3D.renderOrder) et noms (Object3D.name, pour scene.getObjectByName) —
// un seul endroit pour les deux, complété phase après phase (voir le plan du planétarium).
export const RENDER_ORDER = {
  atmosphere: -30,
  solarSystem: -25,
  dso: -21,
  stars: -20,
  azGrid: -10,
  eqGrid: -9,
  constellations: -5,
  ground: 11,
  // Texte bitmap 3D (grilles, constellations, boussole — voir utils/BitmapText.ts) : toujours
  // dessiné en dernier, par-dessus tout le reste (son matériau a `depthTest: false`, l'ordre entre
  // labels eux-mêmes n'a pas d'importance, seulement qu'ils passent après le sol/l'atmosphère).
  labels: 20,
} as const;

export const LAYER_NAMES = {
  stars: "stars",
  dso: "dso",
  solarSystem: "solarSystem",
  ground: "ground",
  atmosphere: "atmosphere",
  constellations: "constellations",
  constellationLabels: "constellationLabels",
  compass: "compass",
  eqGrid: "eqGrid",
  azGrid: "azGrid",
  eqGridLabels: "eqGridLabels",
  azGridLabels: "azGridLabels",
} as const;
