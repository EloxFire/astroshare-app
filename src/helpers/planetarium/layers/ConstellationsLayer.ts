import * as THREE from "three";
import { constellations, type Constellation } from "@observerly/astrometry";
import { raDecToVec3 } from "../utils/coordinates";
import { type BitmapFont, buildTextMesh, configuredLabelScale } from "../utils/BitmapText";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

export const LINE_RADIUS = 9.7;
// Juste à l'intérieur de LINE_RADIUS (évite le z-fight avec les tracés — sans incidence réelle
// puisque le matériau du texte a `depthTest: false`, voir utils/BitmapText.ts).
export const LABEL_RADIUS = 9.65;

const LABEL_CONFIG = PLANETARIUM_CONFIG.labels.constellationName;
const LINE_CONFIG = PLANETARIUM_CONFIG.lines.constellation;
const BOUNDARY_CONFIG = PLANETARIUM_CONFIG.lines.constellationBoundary;

// Matériaux PARTAGÉS (un seul `THREE.Line`/`THREE.LineDashedMaterial` par type, pas un par
// constellation) — réutilisés tels quels par FocusedConstellationLayer.ts pour que le mode "focus"
// ait EXACTEMENT le même rendu que le mode "toutes les constellations", sans dupliquer la couleur.
// Couleurs/épaisseurs réglables dans planetariumConfig.ts (`lines.constellation`/`constellationBoundary`).
export const CONSTELLATION_LINE_MATERIAL = new THREE.LineBasicMaterial({
  color: LINE_CONFIG.color,
  transparent: true,
  opacity: LINE_CONFIG.opacity,
  linewidth: LINE_CONFIG.lineWidth,
});
// Tiret rouille, pas blanc plein comme le tracé, pour qu'on distingue tout de suite limite vs
// astérisme (retour utilisateur : nuancer trait/couleur par type d'objet) — même convention que les
// atlas du ciel papier.
export const CONSTELLATION_BOUNDARY_MATERIAL = new THREE.LineDashedMaterial({
  color: BOUNDARY_CONFIG.color,
  transparent: true,
  opacity: BOUNDARY_CONFIG.opacity,
  linewidth: BOUNDARY_CONFIG.lineWidth,
  dashSize: BOUNDARY_CONFIG.dash.dashSize,
  gapSize: BOUNDARY_CONFIG.dash.gapSize,
});

// Centre "circulaire" (moyenne des vecteurs unitaires, pas une moyenne arithmétique) d'un ensemble
// d'ascensions droites — nécessaire pour la même raison que raDelta (moyenner 359° et 1° doit
// donner 0°, pas 180°).
const circularMeanRa = (raDegrees: number[]): number => {
  const toRad = Math.PI / 180;
  const sinSum = raDegrees.reduce((sum, ra) => sum + Math.sin(ra * toRad), 0);
  const cosSum = raDegrees.reduce((sum, ra) => sum + Math.cos(ra * toRad), 0);
  return ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;
};

// Un `THREE.Line` par polyligne du MultiLineString de tracé d'UNE constellation — factorisé pour
// être réutilisé à l'identique par createConstellationLines (les 88 à la fois) et
// FocusedConstellationLayer.ts (une seule, celle centrée).
export const buildConstellationLineObjects = (constellation: Constellation, material: THREE.Material): THREE.Line[] => {
  const lines: THREE.Line[] = [];
  for (const feature of constellation.feature.features) {
    if (feature.geometry.type !== "MultiLineString") continue;
    for (const line of feature.geometry.coordinates as [number, number][][]) {
      const points = line
        .filter(([ra, dec]) => Number.isFinite(ra) && Number.isFinite(dec))
        .map(([ra, dec]) => raDecToVec3(ra, dec, LINE_RADIUS));
      if (points.length < 2) continue;
      lines.push(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material));
    }
  }
  return lines;
};

// Même principe pour la limite (polygone IAU, `feature.features[1]`, voir le commentaire sur
// CONSTELLATION_BOUNDARY_MATERIAL) — une seule ligne fermée par constellation.
export const buildConstellationBoundaryObjects = (constellation: Constellation, material: THREE.Material): THREE.Line[] => {
  const lines: THREE.Line[] = [];
  for (const feature of constellation.feature.features) {
    if (feature.geometry.type !== "Polygon") continue;
    for (const ring of feature.geometry.coordinates as [number, number][][]) {
      const points = ring
        .filter(([ra, dec]) => Number.isFinite(ra) && Number.isFinite(dec))
        .map(([ra, dec]) => raDecToVec3(ra, dec, LINE_RADIUS));
      if (points.length < 2) continue;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
      // Indispensable pour un `LineDashedMaterial` (pas pour un `LineBasicMaterial`, voir
      // buildConstellationLineObjects) : sans ça, l'attribut `lineDistance` reste à 0 partout et le
      // tiret ne se dessine jamais (la ligne apparaît pleine).
      line.computeLineDistances();
      lines.push(line);
    }
  }
  return lines;
};

// Centre "circulaire" du tracé d'une constellation (voir circularMeanRa) — factorisé pour être
// réutilisé par createConstellationLabels (les 88) et FocusedConstellationLayer.ts (une seule).
export const getConstellationCentroid = (constellation: Constellation): { ra: number; dec: number } | null => {
  const points: { ra: number; dec: number }[] = [];
  for (const feature of constellation.feature.features) {
    if (feature.geometry.type !== "MultiLineString") continue;
    for (const line of feature.geometry.coordinates as [number, number][][]) {
      for (const [ra, dec] of line) {
        if (Number.isFinite(ra) && Number.isFinite(dec)) points.push({ ra, dec });
      }
    }
  }
  if (points.length === 0) return null;
  return { ra: circularMeanRa(points.map((p) => p.ra)), dec: points.reduce((sum, p) => sum + p.dec, 0) / points.length };
};

// Lignes des 88 constellations IAU, directement depuis @observerly/astrometry (même source que
// SkyPreview, pas de jeu de données bundlé séparé à maintenir).
export const createConstellationLines = (): THREE.Group => {
  const group = new THREE.Group();
  constellations.forEach((constellation) => {
    buildConstellationLineObjects(constellation, CONSTELLATION_LINE_MATERIAL).forEach((line) => group.add(line));
  });

  group.renderOrder = RENDER_ORDER.constellations;
  group.name = LAYER_NAMES.constellations;
  return group;
};

// Limites des 88 constellations — voir le commentaire sur CONSTELLATION_BOUNDARY_MATERIAL.
export const createConstellationBoundaries = (): THREE.Group => {
  const group = new THREE.Group();
  group.visible = false;

  constellations.forEach((constellation) => {
    buildConstellationBoundaryObjects(constellation, CONSTELLATION_BOUNDARY_MATERIAL).forEach((line) => group.add(line));
  });

  group.renderOrder = RENDER_ORDER.constellationBoundaries;
  group.name = LAYER_NAMES.constellationBoundaries;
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
    const centroid = getConstellationCentroid(constellation);
    if (!centroid) return;

    // Bleu pâle (pas blanc) : se distingue des noms de DSO (teintés par catégorie, voir
    // DsoOutlineLayer.ts) et des noms du système solaire (blanc chaud, voir SolarSystemLayer.ts) —
    // retour utilisateur, nuancer les couleurs de texte par type d'objet.
    const mesh = buildTextMesh(constellation.abbreviation, font.texture, font.metrics, {
      color: LABEL_CONFIG.color,
      opacity: LABEL_CONFIG.opacity,
      pixelScale: LABEL_CONFIG.pixelScale,
      maxWorldWidth: LABEL_CONFIG.maxWorldWidth,
    });
    mesh.position.copy(raDecToVec3(centroid.ra, centroid.dec, LABEL_RADIUS));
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
  const fovScale = configuredLabelScale(camera, LABEL_CONFIG);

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
