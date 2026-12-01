import * as THREE from "three";
import { getConstellation, type Constellation, type ConstellationName } from "@observerly/astrometry";
import { raDecToVec3 } from "../utils/coordinates";
import { type BitmapFont, buildTextMesh, configuredLabelScale } from "../utils/BitmapText";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import {
  buildConstellationBoundaryObjects,
  buildConstellationLineObjects,
  CONSTELLATION_BOUNDARY_MATERIAL,
  CONSTELLATION_LINE_MATERIAL,
  getConstellationCentroid,
  LABEL_RADIUS,
} from "./ConstellationsLayer";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

const LABEL_CONFIG = PLANETARIUM_CONFIG.labels.constellationName;

// Mode par défaut (retour utilisateur) : plutôt que les 88 constellations à la fois, affiche
// seulement celle pointée par le centre de la caméra (+ sa limite) — exactement le même tracé/même
// limite que le mode "toutes les constellations" (mêmes matériaux PARTAGÉS, voir
// ConstellationsLayer.ts), juste restreint à une seule à la fois pour un ciel moins encombré.
//
// Contrairement à `main` (qui cherche le centre "circulaire" le plus proche par produit scalaire,
// une approximation), ici on utilise `getConstellation()` d'@observerly/astrometry — un VRAI test
// d'appartenance au polygone IAU (table de Nancy Roman), déjà utilisé ailleurs dans l'app (ex.
// SkyPreview) : plus exact qu'une simple distance au centroïde pour des constellations allongées.
export class FocusedConstellationLayer {
  readonly linesGroup: THREE.Group;
  readonly boundaryGroup: THREE.Group;
  readonly labelGroup: THREE.Group;

  private currentName: ConstellationName | null = null;
  private readonly font: BitmapFont;

  constructor(font: BitmapFont) {
    this.font = font;
    this.linesGroup = new THREE.Group();
    this.linesGroup.name = LAYER_NAMES.focusedConstellationLines;
    this.linesGroup.renderOrder = RENDER_ORDER.constellations;

    this.boundaryGroup = new THREE.Group();
    this.boundaryGroup.name = LAYER_NAMES.focusedConstellationBoundary;
    this.boundaryGroup.renderOrder = RENDER_ORDER.constellationBoundaries;

    this.labelGroup = new THREE.Group();
    this.labelGroup.name = LAYER_NAMES.focusedConstellationLabel;
  }

  // À appeler au rythme de l'éphéméride (pas chaque frame, voir ExploreScreen) : ne reconstruit QUE
  // si la constellation centrée a changé depuis le dernier appel — un pan qui reste dans la même
  // constellation ne coûte qu'un lookup, jamais une reconstruction de géométrie.
  update(lookRa: number, lookDec: number): void {
    const found = getConstellation({ ra: lookRa, dec: lookDec });
    if (!found || found.name === this.currentName) return;
    this.currentName = found.name;
    this.rebuild(found);
  }

  private clearGroup(group: THREE.Group): void {
    group.children.forEach((child) => {
      if (child instanceof THREE.Line || child instanceof THREE.Mesh) child.geometry.dispose();
      // Les matériaux des lignes sont PARTAGÉS avec ConstellationsLayer.ts (jamais à disposer ici,
      // voir CONSTELLATION_LINE_MATERIAL/CONSTELLATION_BOUNDARY_MATERIAL) — seul le matériau du
      // mesh de texte (propre à chaque étiquette) doit l'être.
      if (child instanceof THREE.Mesh) (child.material as THREE.Material).dispose();
    });
    group.clear();
  }

  private rebuild(constellation: Constellation): void {
    this.clearGroup(this.linesGroup);
    this.clearGroup(this.boundaryGroup);
    this.clearGroup(this.labelGroup);

    buildConstellationLineObjects(constellation, CONSTELLATION_LINE_MATERIAL).forEach((line) => this.linesGroup.add(line));
    buildConstellationBoundaryObjects(constellation, CONSTELLATION_BOUNDARY_MATERIAL).forEach((line) => this.boundaryGroup.add(line));

    const centroid = getConstellationCentroid(constellation);
    if (centroid) {
      const label = buildTextMesh(constellation.abbreviation, this.font.texture, this.font.metrics, {
        color: LABEL_CONFIG.color,
        opacity: 0.8,
        pixelScale: LABEL_CONFIG.pixelScale,
        maxWorldWidth: LABEL_CONFIG.maxWorldWidth,
      });
      label.position.copy(raDecToVec3(centroid.ra, centroid.dec, LABEL_RADIUS));
      label.renderOrder = RENDER_ORDER.labels;
      this.labelGroup.add(label);
    }
  }

  // Billboard + échelle invariante au zoom de l'étiquette — même mécanique que
  // ConstellationsLayer.updateConstellationLabelSizes, appelée à chaque frame. Pas de filtrage sous
  // l'horizon ici (contrairement au mode "toutes les constellations") : en mode focus, l'utilisateur
  // regarde PAR DÉFINITION vers cette constellation, la cacher sous l'horizon n'aurait pas de sens.
  updateLabelBillboard(camera: THREE.PerspectiveCamera): void {
    const fovScale = configuredLabelScale(camera, LABEL_CONFIG);
    this.labelGroup.children.forEach((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.quaternion.copy(camera.quaternion);
      child.scale.setScalar(fovScale);
    });
  }

  dispose(): void {
    this.clearGroup(this.linesGroup);
    this.clearGroup(this.boundaryGroup);
    this.clearGroup(this.labelGroup);
  }
}
