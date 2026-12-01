import * as THREE from "three";
import { convertHorizontalToEquatorial, type GeographicCoordinate } from "@observerly/astrometry";
import { raDecToVec3 } from "../utils/coordinates";
import { type BitmapFont, buildTextMesh } from "../utils/BitmapText";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

// Boussole (N/E/S/O) en texte bitmap 3D (voir utils/BitmapText.ts), comme la grille et les
// constellations — remplace l'ancien overlay React Native (variant "compass" de
// PlanetariumLabelsOverlay), qui forçait un `setState` à chaque frame où la caméra bougeait.
// Contrairement à `main` (sprites PNG par lettre), ces lettres sont de simples caractères ASCII :
// pas besoin d'assets séparés, l'atlas de police déjà chargé pour la grille suffit.
const COMPASS_RADIUS = 1.3;
const LABEL_CONFIG = PLANETARIUM_CONFIG.labels.compass;

export const CARDINAL_AZIMUTHS = [0, 90, 180, 270] as const;
export const CARDINAL_LETTERS = ["N", "E", "S", "O"] as const;

export const createCompassLayer = (font: BitmapFont): THREE.Group => {
  const group = new THREE.Group();
  group.name = LAYER_NAMES.compass;

  CARDINAL_AZIMUTHS.forEach((azimuth, index) => {
    const mesh = buildTextMesh(CARDINAL_LETTERS[index], font.texture, font.metrics, {
      color: LABEL_CONFIG.color,
      opacity: LABEL_CONFIG.opacity,
      pixelScale: LABEL_CONFIG.pixelScale,
    });
    mesh.renderOrder = RENDER_ORDER.labels;
    mesh.userData.azimuth = azimuth;
    group.add(mesh);
  });

  return group;
};

// Repositionne les 4 lettres sur l'horizon réel (dépend de la date/du lieu) — appelé au rythme
// throttlé de l'éphéméride (voir ExploreScreen), pas à chaque frame : contrairement au billboard
// (orientation caméra), la direction des points cardinaux ne change pas frame par frame.
export const updateCompassPositions = (group: THREE.Group, observer: GeographicCoordinate, date: Date): void => {
  group.children.forEach((child) => {
    const azimuth = child.userData.azimuth as number | undefined;
    if (azimuth === undefined) return;
    const eq = convertHorizontalToEquatorial(date, observer, { alt: 0, az: azimuth });
    child.position.copy(raDecToVec3(eq.ra, eq.dec, COMPASS_RADIUS));
  });
};

// Billboard (pas d'échelle invariante au zoom, contrairement à la grille/aux constellations — la
// boussole garde une taille monde fixe, comme sur `main`) — appelé à chaque frame.
export const updateCompassBillboard = (group: THREE.Group, camera: THREE.PerspectiveCamera): void => {
  group.children.forEach((child) => {
    child.quaternion.copy(camera.quaternion);
  });
};
