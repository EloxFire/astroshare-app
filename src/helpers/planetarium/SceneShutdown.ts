import * as THREE from "three";
import { disposeBackgroundLayer } from "./layers/BackgroundLayer";
import { disposeStarsLayer } from "./layers/StarsLayer";
import { disposeDsoLayer } from "./layers/DsoLayer";
import { disposeDsoImageLayer } from "./layers/DsoImageLayer";
import { disposeDsoOutlineLayer } from "./layers/DsoOutlineLayer";
import { disposeSolarSystemLayer } from "./layers/SolarSystemLayer";
import type { SceneRefs } from "./SceneBuilder";

// Libère géométrie(s)/matériau(x) GPU d'un mesh — `material` peut être un tableau (THREE.Mesh
// l'autorise), même si aucune couche du planétarium n'en construit pour l'instant.
export const disposeMesh = (mesh: THREE.Mesh): void => {
  mesh.geometry.dispose();
  const material = mesh.material;
  if (Array.isArray(material)) material.forEach((m) => m.dispose());
  else material.dispose();
};

// Groupe de lignes (constellations, grilles) : une géométrie + un matériau PARTAGÉ par enfant (voir
// GridLayer/ConstellationsLayer, un seul THREE.LineBasicMaterial réutilisé pour tous les segments) —
// ne disposer le matériau qu'une fois, pas une fois par enfant.
const disposeLineGroup = (group: THREE.Group): void => {
  let materialDisposed = false;
  group.children.forEach((child) => {
    if (!(child instanceof THREE.Line)) return;
    child.geometry.dispose();
    if (!materialDisposed) {
      const material = child.material;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material.dispose();
      materialDisposed = true;
    }
  });
};

// Groupe de texte bitmap (constellations/grille/boussole, voir utils/BitmapText.ts) : CHAQUE mesh a
// sa PROPRE géométrie ET son propre matériau (contrairement à `disposeLineGroup`) — seule la texture
// d'atlas est partagée, et volontairement jamais disposée ici : elle est mise en cache au niveau du
// module (voir loadBitmapFont) et réutilisée telle quelle au prochain montage de l'écran, même
// principe que les textures de MoonPhase.
const disposeLabelGroup = (group: THREE.Group): void => {
  group.children.forEach((child) => {
    if (child instanceof THREE.Mesh) disposeMesh(child);
  });
};

// À appeler au démontage de l'écran : sans ça, chaque passage sur le planétarium fuit de la mémoire
// GPU (géométries/matériaux/textures du contexte GL précédent jamais libérés).
export const shutdownScene = (refs: SceneRefs): void => {
  disposeBackgroundLayer(refs.background);
  disposeStarsLayer(refs.starsCloud);
  disposeDsoLayer(refs.dsoCloud);
  disposeDsoImageLayer(refs.dsoImages);
  disposeDsoOutlineLayer(refs.dsoOutlines);
  disposeSolarSystemLayer(refs.solarSystem);
  disposeMesh(refs.ground);
  disposeMesh(refs.atmosphere);
  disposeLineGroup(refs.constellationLines);
  disposeLineGroup(refs.constellationBoundaries);
  refs.focusedConstellation.dispose();
  disposeLineGroup(refs.eqGrid);
  disposeLineGroup(refs.azGrid);
  disposeLabelGroup(refs.constellationLabels);
  disposeLabelGroup(refs.gridLabels.eqLabelsGroup);
  disposeLabelGroup(refs.gridLabels.azLabelsGroup);
  disposeLabelGroup(refs.compass);
  disposeLabelGroup(refs.solarSystemLabels);
};
