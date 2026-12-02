import * as THREE from "three";
import { Renderer } from "expo-three";
import type { ExpoWebGLRenderingContext } from "expo-gl";
import type { TFunction } from "i18next";
import {
  convertEquatorialToHorizontal,
  convertHorizontalToEquatorial,
  getSolarEquatorialCoordinate,
  type GeographicCoordinate,
} from "@observerly/astrometry";
import { filterUnsupportedPixelStorei } from "../expoGL";
import { listObjects } from "../api/catalog/objects";
import type { CatalogObjectSummary } from "../../types/catalog/CatalogObject";
import { CameraController } from "./core/CameraController";
import { raDecToVec3 } from "./utils/coordinates";
import { loadBitmapFont } from "./utils/BitmapText";
import { createBackgroundLayer } from "./layers/BackgroundLayer";
import { createGroundLayer } from "./layers/GroundLayer";
import { createAtmosphereLayer, updateAtmosphere } from "./layers/AtmosphereLayer";
import { createStarsLayer } from "./layers/StarsLayer";
import { createDsoLayer } from "./layers/DsoLayer";
import { createDsoImageLayer } from "./layers/DsoImageLayer";
import { createDsoOutlineLayer, fetchDsoOutlineCandidates, type DsoOutlineLayerResult } from "./layers/DsoOutlineLayer";
import { createConstellationBoundaries, createConstellationLabels, createConstellationLines } from "./layers/ConstellationsLayer";
import { FocusedConstellationLayer } from "./layers/FocusedConstellationLayer";
import { createGridLayer, orientAzGridToHorizon, type GridLayerResult } from "./layers/GridLayer";
import { GridLabelsLayer } from "./layers/GridLabelsLayer";
import { createCompassLayer, updateCompassPositions } from "./layers/CompassLayer";
import { computeSolarSystemSnapshot, createSolarSystemLabels, createSolarSystemLayer } from "./layers/SolarSystemLayer";

// Limite de magnitude des étoiles chargées (phase 1) : ~1700 étoiles de tout le ciel, une seule
// requête (le serveur plafonne à 2000/page, voir listObjects) — pas de requête par zone visible pour
// l'instant (voir le plan, affinement possible plus tard si la densité le justifie).
const STAR_MAX_MAGNITUDE = 5.5;
const STAR_FETCH_LIMIT = 2000;

// Même principe que les étoiles (une seule requête plein ciel) : les DSO visibles à l'œil nu/aux
// jumelles vont nettement plus profond en magnitude que les étoiles affichées (le catalogue Messier/
// NGC/IC couvre bien plus large), d'où un plafond plus haut.
const DSO_MAX_MAGNITUDE = 12;
const DSO_FETCH_LIMIT = 2000;

export type SceneRefs = {
  renderer: Renderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controller: CameraController;
  background: THREE.Mesh;
  ground: THREE.Mesh;
  atmosphere: THREE.Mesh;
  starsCloud: THREE.Points;
  dsoCloud: THREE.Points;
  dsoImages: THREE.Group;
  dsoOutlines: DsoOutlineLayerResult;
  // Données sources des deux nuages de points ci-dessus, dans le MÊME ORDRE que leurs attributs de
  // géométrie (l'index d'un point retrouvé par la sélection — phase 5 — pointe directement dans ces
  // tableaux).
  stars: CatalogObjectSummary[];
  dsoObjects: CatalogObjectSummary[];
  constellationLines: THREE.Group;
  constellationLabels: THREE.Group;
  constellationBoundaries: THREE.Group;
  focusedConstellation: FocusedConstellationLayer;
  eqGrid: THREE.Group;
  azGrid: THREE.Group;
  gridLabels: GridLabelsLayer;
  compass: THREE.Group;
  solarSystem: THREE.Points;
  solarSystemLabels: THREE.Group;
  zenithVec: THREE.Vector3;
  glViewWidth: number;
  glViewHeight: number;
};

const fetchStars = async (): Promise<CatalogObjectSummary[]> => {
  const response = await listObjects({ kind: "star", maxMag: STAR_MAX_MAGNITUDE, limit: STAR_FETCH_LIMIT });
  return response?.data.filter((star) => star.position) ?? [];
};

const fetchDso = async (): Promise<CatalogObjectSummary[]> => {
  const response = await listObjects({ kind: "dso", maxMag: DSO_MAX_MAGNITUDE, limit: DSO_FETCH_LIMIT });
  return response?.data.filter((dso) => dso.position) ?? [];
};

// Construit la scène three.js complète (sol/horizon, atmosphère, étoiles, DSO, constellations,
// grilles, système solaire) — appelé une seule fois depuis `onContextCreate` de la GLView.
export const buildScene = async (
  gl: ExpoWebGLRenderingContext,
  observer: GeographicCoordinate,
  date: Date,
  t: TFunction,
  // Petit indicateur de chargement en bas à droite (voir ExploreScreen) : désignations courtes des
  // photos de DSO encore en vol, jamais attendu ici (voir le commentaire de createDsoImageLayer).
  onPendingImagesChange?: (labels: readonly string[]) => void
): Promise<SceneRefs> => {
  const glViewWidth = gl.drawingBufferWidth;
  const glViewHeight = gl.drawingBufferHeight;

  filterUnsupportedPixelStorei(gl);

  const renderer = new Renderer({ gl, width: glViewWidth, height: glViewHeight, pixelRatio: 1 });
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, glViewWidth / glViewHeight, 0.01, 200);

  const zenithEq = convertHorizontalToEquatorial(date, observer, { alt: 90, az: 0 });
  const zenithVec = raDecToVec3(zenithEq.ra, zenithEq.dec, 1).normalize();

  const controller = new CameraController(zenithEq.ra, Math.min(89, observer.latitude + 20), 75);
  controller.setZenith(zenithVec);

  // Chargés en parallèle des requêtes catalogue : le texte bitmap (grille/constellations/boussole/
  // système solaire, voir utils/BitmapText.ts) a besoin de l'atlas avant de construire le moindre
  // mesh de texte, et le dôme de fond a besoin de sa texture avant d'être ajouté à la scène.
  const [stars, dsoObjects, font, background] = await Promise.all([fetchStars(), fetchDso(), loadBitmapFont(), createBackgroundLayer()]);
  scene.add(background);

  const ground = createGroundLayer(observer, date);
  scene.add(ground);

  const sunCoord = getSolarEquatorialCoordinate(date);
  const sunHorizontal = convertEquatorialToHorizontal(date, observer, sunCoord);
  const atmosphere = createAtmosphereLayer({ ra: sunCoord.ra, dec: sunCoord.dec, altitudeDeg: sunHorizontal.alt });
  scene.add(atmosphere);

  const starsCloud = createStarsLayer(stars);
  scene.add(starsCloud);

  const dsoCloud = createDsoLayer(dsoObjects);
  scene.add(dsoCloud);

  // Remplace le point générique par la vraie photo pour les DSO qui en ont une calée sur le ciel
  // (chargement réseau, jamais attendu ici — voir le commentaire de createDsoImageLayer) : groupe
  // vide au départ, rempli au fur et à mesure que chaque texture finit de charger.
  const dsoImages = createDsoImageLayer(dsoObjects, dsoCloud, onPendingImagesChange);
  scene.add(dsoImages);

  // Ellipse + nom pour les DSO brillants (mag < 4) ou de grand champ apparent (> 1°, voir le
  // commentaire de fetchDsoOutlineCandidates) — un sous-ensemble minuscule du nuage de points
  // ci-dessus, quelques dizaines de requêtes réseau individuelles (jamais fait pour les ~2000 DSO du
  // nuage, voir ce même commentaire).
  const dsoOutlineCandidates = await fetchDsoOutlineCandidates(dsoObjects);
  const dsoOutlines = createDsoOutlineLayer(dsoOutlineCandidates, font);
  scene.add(dsoOutlines.lines, dsoOutlines.labels);

  updateAtmosphere(atmosphere, { ra: sunCoord.ra, dec: sunCoord.dec, altitudeDeg: sunHorizontal.alt }, starsCloud, zenithVec);

  const constellationLines = createConstellationLines();
  scene.add(constellationLines);
  const constellationLabels = createConstellationLabels(font);
  scene.add(constellationLabels);
  const constellationBoundaries = createConstellationBoundaries();
  scene.add(constellationBoundaries);
  const focusedConstellation = new FocusedConstellationLayer(font);
  scene.add(focusedConstellation.linesGroup, focusedConstellation.boundaryGroup, focusedConstellation.labelGroup);

  const { eqGrid, azGrid }: GridLayerResult = createGridLayer();
  orientAzGridToHorizon(azGrid, observer, date);
  scene.add(eqGrid);
  scene.add(azGrid);

  const gridLabels = new GridLabelsLayer(font);
  scene.add(gridLabels.eqLabelsGroup, gridLabels.azLabelsGroup);

  const compass = createCompassLayer(font);
  updateCompassPositions(compass, observer, date);
  scene.add(compass);

  const solarSystemSnapshot = computeSolarSystemSnapshot(date, observer);
  const solarSystem = createSolarSystemLayer(solarSystemSnapshot);
  scene.add(solarSystem);

  const solarSystemLabels = createSolarSystemLabels(font, t);
  scene.add(solarSystemLabels);

  const ambient = new THREE.AmbientLight(0xffffff, 1);
  scene.add(ambient);

  return {
    renderer,
    scene,
    camera,
    controller,
    background,
    ground,
    atmosphere,
    starsCloud,
    dsoCloud,
    dsoImages,
    dsoOutlines,
    stars,
    dsoObjects,
    constellationLines,
    constellationLabels,
    constellationBoundaries,
    focusedConstellation,
    eqGrid,
    azGrid,
    gridLabels,
    compass,
    solarSystem,
    solarSystemLabels,
    zenithVec,
    glViewWidth,
    glViewHeight,
  };
};
