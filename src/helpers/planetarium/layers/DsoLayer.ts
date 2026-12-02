import * as THREE from "three";
import { PixelRatio } from "react-native";
import { raDecToVec3 } from "../utils/coordinates";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";
import { computeLimitingMagnitude } from "../utils/lod";
import type { CatalogObjectCategory, CatalogObjectSummary } from "../../../types/catalog/CatalogObject";

// Phase 4 du plan : objets du ciel profond en points colorés PAR CATÉGORIE (pas d'image réelle
// disponible, notamment pour les DSO — demande explicite de l'utilisateur) — couleur ET taille de
// base selon `category`, la magnitude ne joue que sur la luminosité/le seuil d'apparition au
// crépuscule (même mécanique que StarsLayer, voir son commentaire). Couleurs/tailles réglables dans
// planetariumConfig.ts (`dso.categoryColors`).
const CATEGORY_STYLE = PLANETARIUM_CONFIG.dso.categoryColors;

const styleForCategory = (category: CatalogObjectCategory | (string & {})): { color: readonly [number, number, number]; baseSize: number } =>
  CATEGORY_STYLE[category as CatalogObjectCategory] ?? CATEGORY_STYLE.other;

// Même couleur par catégorie que le nuage de points ci-dessus, en entier hexadécimal (pas [r,g,b]
// 0-1) — réutilisée par DsoOutlineLayer.ts pour que l'ellipse/le nom d'un DSO brillant aient
// exactement la couleur de son point (retour utilisateur : nuancer couleurs/traits par type d'objet).
export const getCategoryColorHex = (category: CatalogObjectCategory | (string & {})): number => {
  const [r, g, b] = styleForCategory(category).color;
  return (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
};

// La sélection par appui (phase 5) ne raycaste pas ce nuage : elle recherche le point projeté à
// l'écran le plus proche du tap (voir selection/ObjectPicker.ts), d'où l'absence de callback `onTap`
// ici (même choix que StarsLayer).
export const createDsoLayer = (dsoObjects: CatalogObjectSummary[]): THREE.Points => {
  const count = dsoObjects.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const brightness = new Float32Array(count);
  const magnitudes = new Float32Array(count);
  const pixelRatio = PixelRatio.get();

  for (let i = 0; i < count; i++) {
    const dso = dsoObjects[i];
    const position = dso.position;
    if (!position) continue;
    const pos = raDecToVec3(position.ra, position.dec, 10);
    const i3 = i * 3;
    positions[i3] = pos.x;
    positions[i3 + 1] = pos.y;
    positions[i3 + 2] = pos.z;

    const style = styleForCategory(dso.category);
    colors[i3] = style.color[0];
    colors[i3 + 1] = style.color[1];
    colors[i3 + 2] = style.color[2];

    const mag = dso.magnitude ?? 10;
    sizes[i] = style.baseSize * pixelRatio;
    brightness[i] = THREE.MathUtils.clamp((10 - mag) / 10, 0.25, 1.0);
    magnitudes[i] = mag;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aBrightness", new THREE.BufferAttribute(brightness, 1));
  geometry.setAttribute("aMagnitude", new THREE.BufferAttribute(magnitudes, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSunAlt: { value: -100.0 },
      uFovScale: { value: 1.0 },
      // Voir le même uniform dans StarsLayer.ts : écrit depuis la bascule de couche "atmosphère",
      // pas depuis l'altitude réelle du Soleil — court-circuite le seuil de crépuscule ci-dessous
      // quand l'atmosphère est désactivée, pour que les DSO restent visibles même en plein jour.
      uAtmosphereOn: { value: 1.0 },
      // Magnitude limite du LOD (voir utils/lod.ts/updateDsoLod) : au-delà, le point s'estompe —
      // dézoomé, ne garder que les DSO les plus marquants plutôt que de noyer l'écran de points
      // (retour utilisateur) et, de fait, retirer les plus faibles de la liste des candidats au tap
      // (voir ObjectPicker.ts, qui applique le même calcul côté sélection).
      uLimitMag: { value: 99.0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute vec3  aColor;
      attribute float aBrightness;
      attribute float aMagnitude;
      varying   vec3  vColor;
      varying   float vBrightness;
      varying   float vMagnitude;
      uniform   float uFovScale;

      void main() {
        vColor      = aColor;
        vBrightness = aBrightness;
        vMagnitude  = aMagnitude;
        gl_PointSize = aSize * uFovScale;
        gl_Position  = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec3  vColor;
      varying float vBrightness;
      varying float vMagnitude;
      uniform float uSunAlt;
      uniform float uAtmosphereOn;
      uniform float uLimitMag;

      void main() {
        vec2  coord = gl_PointCoord - vec2(0.5);
        float d     = length(coord);
        float shape = exp(-d * d * 6.0);

        // Même seuil de crépuscule que les étoiles (voir StarsLayer) : les DSO les plus brillants
        // apparaissent dès le coucher, les plus faibles attendent le crépuscule astronomique. Ignoré
        // (appear = 1) si la couche atmosphère est désactivée — voir le commentaire de uAtmosphereOn.
        float relMag    = clamp((vMagnitude + 1.5) / 11.5, 0.0, 1.0);
        float threshold = -relMag * 8.5;
        float appear    = mix(1.0, smoothstep(threshold + 1.5, threshold - 1.5, uSunAlt), uAtmosphereOn);

        // LOD : fondu doux de part et d'autre du seuil (±0.5 mag, voir LOD_FEATHER dans utils/lod.ts
        // — à garder synchronisé, GLSL ne peut pas importer cette constante) plutôt qu'une coupure
        // nette, pour ne pas faire "clignoter" les points pile au seuil pendant un pinch.
        float appearLod = smoothstep(uLimitMag + 0.5, uLimitMag - 0.5, vMagnitude);

        float alpha = shape * appear * appearLod * vBrightness;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    depthWrite: false,
    depthTest: true,
    transparent: true,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = RENDER_ORDER.dso;
  points.name = LAYER_NAMES.dso;

  return points;
};

export const updateDsoFovScale = (cloud: THREE.Points, currentFov: number, baseFov = 75): void => {
  const material = cloud.material as THREE.ShaderMaterial;
  if (material.uniforms?.uFovScale) material.uniforms.uFovScale.value = baseFov / Math.max(1, currentFov);
};

// À 60 fps comme updateDsoFovScale (le FOV change en continu pendant un pinch) : voir utils/lod.ts.
export const updateDsoLod = (cloud: THREE.Points, currentFov: number): void => {
  const material = cloud.material as THREE.ShaderMaterial;
  if (material.uniforms?.uLimitMag) material.uniforms.uLimitMag.value = computeLimitingMagnitude(currentFov, PLANETARIUM_CONFIG.lod.dso);
};

export const disposeDsoLayer = (points: THREE.Points): void => {
  points.geometry.dispose();
  (points.material as THREE.Material).dispose();
};
