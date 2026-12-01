import * as THREE from "three";
import { loadBundledTextureAsync } from "../utils/loadBundledTextureAsync";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

const BACKGROUND_CONFIG = PLANETARIUM_CONFIG.background;

// Porté depuis `main` (layers/BackgroundLayer.ts) : dôme de fond (voie lactée) en-dessous de tout le
// reste — `renderOrder` plus bas que l'atmosphère (voir renderOrders.ts), pour rester visible à
// travers elle la nuit (ou quand la couche atmosphère est désactivée) sans jamais passer DEVANT le
// ciel étoilé/les DSO/le système solaire, qui doivent toujours se détacher dessus.
export const createBackgroundLayer = async (): Promise<THREE.Mesh> => {
  const texture = await loadBundledTextureAsync(require("../../../../assets/images/textures/milkyway.png"));
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.BackSide,
    transparent: false,
    depthWrite: false,
    // Multiplie la texture par cette couleur plutôt que de jouer sur l'opacité (qui passerait par la
    // file transparente, rendue APRÈS les objets opaques et donc sujette au test de profondeur —
    // `depthWrite: false` seul suffit à ne jamais écrire dans le depth buffer, sans fondu réel
    // nécessaire) : plus sombre = voie lactée plus discrète, 0.05 reste visible sans dominer le ciel.
    color: new THREE.Color(BACKGROUND_CONFIG.nightBrightness, BACKGROUND_CONFIG.nightBrightness, BACKGROUND_CONFIG.nightBrightness),
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(90, 64, 32), material);
  // +PI/2 autour de X : fait correspondre le +Y de three.js (haut de la sphère) au +Z de notre repère
  // équatorial (pôle céleste nord, voir utils/coordinates.ts) — même rotation que sur `main`.
  mesh.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  mesh.renderOrder = RENDER_ORDER.background;
  mesh.name = LAYER_NAMES.background;

  return mesh;
};

// Même principe que uAtmosphereOn dans StarsLayer.ts/DsoLayer.ts, mais calculé côté JS (pas un
// uniform de shader) : ce mesh n'a qu'une seule couleur plate pour toute la sphère, pas besoin d'un
// ShaderMaterial par-pixel pour un fondu qui ne dépend que de l'heure, pas de la position à l'écran.
// Appelé au rythme de l'éphéméride (voir ExploreScreen), pas à chaque frame. Seuils réglables dans
// planetariumConfig.ts (`background`).
export const updateBackgroundLayer = (mesh: THREE.Mesh, sunAltitudeDeg: number, atmosphereOn: boolean): void => {
  const material = mesh.material as THREE.MeshBasicMaterial;
  const { nightBrightness, fadeStartSunAltDeg, fadeEndSunAltDeg } = BACKGROUND_CONFIG;
  if (!atmosphereOn) {
    material.color.setScalar(nightBrightness);
    return;
  }
  const t = THREE.MathUtils.clamp((fadeStartSunAltDeg - sunAltitudeDeg) / (fadeStartSunAltDeg - fadeEndSunAltDeg), 0, 1);
  const smooth = t * t * (3 - 2 * t); // même polynôme que le smoothstep GLSL des autres couches
  material.color.setScalar(nightBrightness * smooth);
};

export const disposeBackgroundLayer = (mesh: THREE.Mesh): void => {
  mesh.geometry.dispose();
  (mesh.material as THREE.Material).dispose();
};
