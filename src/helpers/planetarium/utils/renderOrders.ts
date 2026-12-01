// Ordre de rendu (THREE.Object3D.renderOrder) et noms (Object3D.name, pour scene.getObjectByName) —
// un seul endroit pour les deux, complété phase après phase (voir le plan du planétarium).
export const RENDER_ORDER = {
  background: -35,
  atmosphere: -30,
  solarSystem: -25,
  dso: -21,
  stars: -20,
  azGrid: -10,
  eqGrid: -9,
  constellations: -5,
  constellationBoundaries: -4,
  ground: 11,
  // Texte bitmap 3D (grilles, constellations, boussole — voir utils/BitmapText.ts) : toujours
  // dessiné en dernier, par-dessus tout le reste (son matériau a `depthTest: false`, l'ordre entre
  // labels eux-mêmes n'a pas d'importance, seulement qu'ils passent après le sol/l'atmosphère).
  labels: 20,
} as const;

export const LAYER_NAMES = {
  background: "background",
  stars: "stars",
  dso: "dso",
  dsoOutlines: "dsoOutlines",
  dsoOutlineLabels: "dsoOutlineLabels",
  solarSystem: "solarSystem",
  solarSystemLabels: "solarSystemLabels",
  ground: "ground",
  atmosphere: "atmosphere",
  constellations: "constellations",
  constellationLabels: "constellationLabels",
  constellationBoundaries: "constellationBoundaries",
  focusedConstellationLines: "focusedConstellationLines",
  focusedConstellationBoundary: "focusedConstellationBoundary",
  focusedConstellationLabel: "focusedConstellationLabel",
  compass: "compass",
  eqGrid: "eqGrid",
  azGrid: "azGrid",
  eqGridLabels: "eqGridLabels",
  azGridLabels: "azGridLabels",
} as const;
