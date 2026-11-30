import * as THREE from "three";
import { constellations } from "@observerly/astrometry";
import { raDecToVec3 } from "../utils/coordinates";
import { type BitmapFont, buildTextMesh } from "../utils/BitmapText";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

const LINE_RADIUS = 9.7;
// Juste à l'intérieur de LINE_RADIUS (évite le z-fight avec les tracés — sans incidence réelle
// puisque le matériau du texte a `depthTest: false`, voir utils/BitmapText.ts).
const LABEL_RADIUS = 9.65;
const LABEL_PIXEL_SCALE = 0.005;
const REF_FOV = 75;

function fovLabelScale(camera: THREE.PerspectiveCamera): number {
  return Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) / Math.tan(THREE.MathUtils.degToRad(REF_FOV * 0.5));
}

// Centre "circulaire" (moyenne des vecteurs unitaires, pas une moyenne arithmétique) d'un ensemble
// d'ascensions droites — nécessaire pour la même raison que raDelta (moyenner 359° et 1° doit
// donner 0°, pas 180°).
const circularMeanRa = (raDegrees: number[]): number => {
  const toRad = Math.PI / 180;
  const sinSum = raDegrees.reduce((sum, ra) => sum + Math.sin(ra * toRad), 0);
  const cosSum = raDegrees.reduce((sum, ra) => sum + Math.cos(ra * toRad), 0);
  return ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;
};

// Lignes des 88 constellations IAU, directement depuis @observerly/astrometry (même source que
// SkyPreview, pas de jeu de données bundlé séparé à maintenir) : un `THREE.Line` par polyligne du
// MultiLineString de chaque constellation.
export const createConstellationLines = (): THREE.Group => {
  const group = new THREE.Group();
  const material = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });

  constellations.forEach((constellation) => {
    for (const feature of constellation.feature.features) {
      if (feature.geometry.type !== "MultiLineString") continue;
      for (const line of feature.geometry.coordinates as [number, number][][]) {
        const points = line
          .filter(([ra, dec]) => Number.isFinite(ra) && Number.isFinite(dec))
          .map(([ra, dec]) => raDecToVec3(ra, dec, LINE_RADIUS));
        if (points.length < 2) continue;
        group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
      }
    }
  });

  group.renderOrder = RENDER_ORDER.constellations;
  group.name = LAYER_NAMES.constellations;
  return group;
};

// Étiquette de chaque constellation (abréviation IAU, 3 lettres ASCII — jamais traduite, donc
// compatible avec l'atlas de police qui ne couvre que l'ASCII) — un vrai THREE.Mesh de texte bitmap
// positionné une seule fois au centre "circulaire" du tracé (ne dépend pas de la date/l'heure), comme
// sur `main` : remplace l'ancien overlay React Native (voir ExploreScreen/updateConstellationLabelSizes
// pour la mise à jour par frame — billboard + échelle + filtrage sous l'horizon, aucun rendu React).
export const createConstellationLabels = (font: BitmapFont): THREE.Group => {
  const group = new THREE.Group();
  group.name = LAYER_NAMES.constellationLabels;
  group.visible = false;

  constellations.forEach((constellation) => {
    const points: { ra: number; dec: number }[] = [];
    for (const feature of constellation.feature.features) {
      if (feature.geometry.type !== "MultiLineString") continue;
      for (const line of feature.geometry.coordinates as [number, number][][]) {
        for (const [ra, dec] of line) {
          if (Number.isFinite(ra) && Number.isFinite(dec)) points.push({ ra, dec });
        }
      }
    }
    if (points.length === 0) return;

    const raDeg = circularMeanRa(points.map((p) => p.ra));
    const decDeg = points.reduce((sum, p) => sum + p.dec, 0) / points.length;

    const mesh = buildTextMesh(constellation.abbreviation, font.texture, font.metrics, {
      color: 0xffffff,
      opacity: 0.55,
      pixelScale: LABEL_PIXEL_SCALE,
    });
    mesh.position.copy(raDecToVec3(raDeg, decDeg, LABEL_RADIUS));
    mesh.renderOrder = RENDER_ORDER.labels;
    group.add(mesh);
  });

  return group;
};

// Billboard + échelle invariante au zoom + filtrage sous l'horizon — appelé à CHAQUE frame (pas
// throttlé : ce ne sont que des écritures de propriétés sur des meshes déjà construits, sans
// réconciliation React, voir le commentaire en tête d'utils/BitmapText.ts).
export const updateConstellationLabelSizes = (
  group: THREE.Group,
  camera: THREE.PerspectiveCamera,
  zenithVec: THREE.Vector3 | null,
  groundVisible: boolean
): void => {
  if (!group.children.length) return;

  const shouldCull = groundVisible && zenithVec != null;
  const zenith = shouldCull ? zenithVec!.clone().normalize() : null;
  const fovScale = fovLabelScale(camera);

  group.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh)) return;

    child.quaternion.copy(camera.quaternion);
    child.scale.setScalar(fovScale);

    if (zenith) {
      child.visible = group.visible && child.position.clone().normalize().dot(zenith) >= 0;
    } else {
      child.visible = group.visible;
    }
  });
};
