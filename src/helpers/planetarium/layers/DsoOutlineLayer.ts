import * as THREE from "three";
import { getObjectById, searchObjects } from "../../api/catalog/objects";
import type { CatalogObjectCategory, CatalogObjectSummary } from "../../../types/catalog/CatalogObject";
import { getLocalTangentBasis, raDecToVec3 } from "../utils/coordinates";
import { type BitmapFont, buildTextMesh, configuredLabelScale, foldToAsciiForBitmapFont, measureTextWidth } from "../utils/BitmapText";
import { getCategoryColorHex } from "./DsoLayer";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

// Même rayon que le nuage de points DSO (DsoLayer.ts) : l'ellipse doit entourer le MÊME point, et
// profite du même test de profondeur contre le sol (voir GroundLayer) pour disparaître sous
// l'horizon sans logique de filtrage dédiée (contrairement à l'étiquette, voir plus bas).
const RADIUS = 10;
const SEGMENTS = 64;
const DEG2RAD = Math.PI / 180;

const LABEL_CONFIG = PLANETARIUM_CONFIG.labels.dsoName;
const LINE_CONFIG = PLANETARIUM_CONFIG.lines.dsoOutline;
// Magnitude seuil : DSO brillants (M31, M42, Pléiades...), indépendamment de leur taille.
const MAGNITUDE_THRESHOLD = PLANETARIUM_CONFIG.dso.magnitudeThreshold;
// Diamètre apparent seuil (degrés) : grandes nébuleuses, même faibles.
const FIELD_THRESHOLD_DEG = PLANETARIUM_CONFIG.dso.fieldThresholdDeg;

// Liste courte et modifiable à la main (retour utilisateur, préféré à un appel réseau supplémentaire
// par objet du catalogue — voir le commentaire de fetchDsoOutlineCandidates) : grandes nébuleuses
// connues pour dépasser 1° de champ apparent, mais trop faibles (mag ≥ 4) pour être trouvées par le
// seul critère de magnitude. Résolue par NOM via `searchObjects` (pas par id codé en dur : le format
// des id du catalogue varie par source, ex. les Pléiades sont "Mel022", pas "M45") puis revérifiée
// contre la vraie taille renvoyée par la fiche complète — une entrée qui se révèle en fait petite/
// introuvable est silencieusement ignorée, pas la peine de garder cette liste exacte à 100%.
export const LARGE_FAINT_DSO_NAMES = [
  "NGC 7000", // North America Nebula
  "IC 5070", // Pelican Nebula
  "NGC 1499", // California Nebula
  "NGC 2237", // Rosette Nebula
  "M 33", // Triangulum Galaxy
  "IC 1396", // Trompe d'éléphant (Céphée)
  "IC 1805", // Heart Nebula
  "IC 1848", // Soul Nebula
  "NGC 6960", // Veil Nebula (Witch's Broom)
  "NGC 6992", // Veil Nebula (Eastern)
  "Sh2-155", // Cave Nebula
  "Coalsack Nebula",
  "Rho Ophiuchi",
];

export type DsoOutlineCandidate = {
  id: string;
  name: string;
  // Désignation courte (ex: "NGC 7000", "M 42") — utilisée à la place de `name` quand le nom commun
  // est trop long pour tenir dans `labels.dsoName.maxWorldWidth` sans trop rapetisser (voir
  // createDsoOutlineLayer, retour utilisateur). Toujours courte, jamais le `id` interne du catalogue
  // (qui lui n'a pas d'espace, ex. "NGC0292").
  primary: string;
  category: CatalogObjectCategory | (string & {});
  ra: number;
  dec: number;
  majorDeg: number;
  minorDeg: number;
  paDeg: number;
};

// Résout `LARGE_FAINT_DSO_NAMES` en objets catalogue (par recherche libre, voir le commentaire de la
// liste), fusionne avec les DSO brillants déjà en main (`dsoSummaries`, le nuage de points déjà
// chargé — pas de requête supplémentaire pour ceux-là), récupère la fiche complète (taille/angle de
// position, absents du format liste) de l'union, puis ne garde que ceux qui passent VRAIMENT le
// critère magnitude/taille — une recherche qui retrouve un objet plus petit que prévu, ou un nom
// introuvable, est filtrée ici plutôt que de planter ou d'afficher une ellipse fantaisiste.
export const fetchDsoOutlineCandidates = async (dsoSummaries: CatalogObjectSummary[]): Promise<DsoOutlineCandidate[]> => {
  const brightCandidates = dsoSummaries.filter((dso) => dso.magnitude != null && dso.magnitude < MAGNITUDE_THRESHOLD);

  const searchResults = await Promise.all(LARGE_FAINT_DSO_NAMES.map((name) => searchObjects(name, 3)));
  const resolvedByName = searchResults
    .map((results) => results?.find((result) => result.kind === "dso") ?? null)
    .filter((result): result is CatalogObjectSummary => result != null);

  const byId = new Map<string, CatalogObjectSummary>();
  for (const dso of [...brightCandidates, ...resolvedByName]) byId.set(dso.id, dso);

  const details = await Promise.all([...byId.keys()].map((id) => getObjectById(id)));

  const candidates: DsoOutlineCandidate[] = [];
  details.forEach((detail) => {
    if (!detail || !detail.position) return;
    const size = detail.dso?.size;
    const majorArcmin = size?.major ?? null;
    const majorDeg = majorArcmin != null ? majorArcmin / 60 : null;
    const isBright = detail.magnitude != null && detail.magnitude < MAGNITUDE_THRESHOLD;
    const isLarge = majorDeg != null && majorDeg > FIELD_THRESHOLD_DEG;
    if (!isBright && !isLarge) return;

    candidates.push({
      id: detail.id,
      name: detail.name,
      primary: detail.primary,
      category: detail.category,
      ra: detail.position.ra,
      dec: detail.position.dec,
      majorDeg: majorDeg ?? 0.3, // repli : petit cercle si la taille est inconnue (reste visible)
      minorDeg: size?.minor != null ? size.minor / 60 : (majorDeg ?? 0.3),
      paDeg: size?.pa ?? 0,
    });
  });

  return candidates;
};

// Ellipse tangente à la sphère céleste au point RA/Dec de l'objet — approximation plan tangent
// (valide ici : même les plus grands DSO ne dépassent pas quelques degrés, l'erreur de cette
// approximation est négligeable à cette échelle). `paDeg` est l'angle de position astronomique
// standard (mesuré depuis le Nord vers l'Est) de l'axe majeur.
const buildEllipsePoints = (candidate: DsoOutlineCandidate): THREE.Vector3[] => {
  const { east, north } = getLocalTangentBasis(candidate.ra, candidate.dec);
  const dir = raDecToVec3(candidate.ra, candidate.dec, 1).normalize();
  const pa = candidate.paDeg * DEG2RAD;
  const majorDir = north.clone().multiplyScalar(Math.cos(pa)).add(east.clone().multiplyScalar(Math.sin(pa)));
  const minorDir = north.clone().multiplyScalar(-Math.sin(pa)).add(east.clone().multiplyScalar(Math.cos(pa)));
  const semiMajorRad = (candidate.majorDeg / 2) * DEG2RAD;
  const semiMinorRad = (candidate.minorDeg / 2) * DEG2RAD;

  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const angle = (i / SEGMENTS) * Math.PI * 2;
    const offset = majorDir
      .clone()
      .multiplyScalar(semiMajorRad * Math.cos(angle))
      .addScaledVector(minorDir, semiMinorRad * Math.sin(angle));
    points.push(dir.clone().add(offset).normalize().multiplyScalar(RADIUS));
  }
  return points;
};

export type DsoOutlineLayerResult = { lines: THREE.Group; labels: THREE.Group };

export const createDsoOutlineLayer = (candidates: DsoOutlineCandidate[], font: BitmapFont): DsoOutlineLayerResult => {
  const lines = new THREE.Group();
  lines.name = LAYER_NAMES.dsoOutlines;
  const labels = new THREE.Group();
  labels.name = LAYER_NAMES.dsoOutlineLabels;

  candidates.forEach((candidate) => {
    // Couleur par catégorie (galaxie/nébuleuse/amas...), PAS une couleur unique pour tous — retour
    // utilisateur, nuancer les couleurs pour aider à différencier le type d'objet. Même couleur que
    // le point correspondant dans le nuage DSO (voir DsoLayer.ts) : l'ellipse/le nom s'identifient
    // directement au point qu'ils entourent. Un matériau PROPRE par ellipse (pas un seul partagé,
    // contrairement aux lignes de constellation) puisque la couleur varie d'un candidat à l'autre.
    const color = getCategoryColorHex(candidate.category);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: LINE_CONFIG.opacity, linewidth: LINE_CONFIG.lineWidth });
    const geometry = new THREE.BufferGeometry().setFromPoints(buildEllipsePoints(candidate));
    const line = new THREE.LineLoop(geometry, material);
    line.renderOrder = RENDER_ORDER.dso;
    lines.add(line);

    // Nom commun trop long ("Nébuleuse Amérique du Nord") → désignation courte ("NGC 7000") plutôt
    // que de le laisser rétrécir sous `maxWorldWidth` (retour utilisateur) : un texte qui tiendrait
    // de toute façon en dessous du plafond garde son vrai nom tel quel, `maxWorldWidth` reste un
    // filet de sécurité pour les cas déjà passés par cette bascule (ou une désignation elle-même
    // longue) plutôt que le mécanisme principal.
    const foldedName = foldToAsciiForBitmapFont(candidate.name);
    const nameWidth = measureTextWidth(foldedName, font.metrics, LABEL_CONFIG.pixelScale);
    const labelText = nameWidth > LABEL_CONFIG.maxWorldWidth ? foldToAsciiForBitmapFont(candidate.primary) : foldedName;

    const label = buildTextMesh(labelText, font.texture, font.metrics, {
      color,
      opacity: LABEL_CONFIG.opacity,
      pixelScale: LABEL_CONFIG.pixelScale,
      maxWorldWidth: LABEL_CONFIG.maxWorldWidth,
    });
    label.renderOrder = RENDER_ORDER.labels;
    // Décalée au-dessus de l'ellipse (demi-axe majeur + une marge) plutôt qu'au centre, pour ne pas
    // se superposer au tracé.
    const { north } = getLocalTangentBasis(candidate.ra, candidate.dec);
    label.position
      .copy(raDecToVec3(candidate.ra, candidate.dec, RADIUS))
      .addScaledVector(north, Math.max(candidate.majorDeg, candidate.minorDeg) * 0.5 * DEG2RAD * RADIUS + 0.15);
    labels.add(label);
  });

  return { lines, labels };
};

// Billboard + échelle invariante au zoom + filtrage sous l'horizon des étiquettes (le tracé de
// l'ellipse, lui, dépend de la profondeur normale contre le sol — voir le commentaire de RADIUS) —
// même mécanique que ConstellationsLayer.updateConstellationLabelSizes, appelée à chaque frame.
export const updateDsoOutlineLabels = (labels: THREE.Group, camera: THREE.PerspectiveCamera, zenithVec: THREE.Vector3, groundVisible: boolean): void => {
  const zenith = groundVisible ? zenithVec.clone().normalize() : null;
  const scale = configuredLabelScale(camera, LABEL_CONFIG);

  labels.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.quaternion.copy(camera.quaternion);
    child.scale.setScalar(scale);
    if (zenith) child.visible = child.position.clone().normalize().dot(zenith) >= 0;
  });
};

// Chaque ellipse a son PROPRE matériau (couleur par catégorie, voir createDsoOutlineLayer) —
// contrairement à `disposeLineGroup` dans SceneShutdown.ts (un seul matériau partagé pour tout le
// groupe), on dispose donc le matériau de CHAQUE ligne, pas une seule fois pour le groupe entier.
export const disposeDsoOutlineLayer = (result: DsoOutlineLayerResult): void => {
  result.lines.children.forEach((child) => {
    if (!(child instanceof THREE.LineLoop)) return;
    child.geometry.dispose();
    (child.material as THREE.Material).dispose();
  });
  result.labels.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    (child.material as THREE.Material).dispose();
  });
};
