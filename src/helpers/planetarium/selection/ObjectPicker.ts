import type * as THREE from "three";
import { raDecToVec3 } from "../utils/coordinates";
import { projectRaDecToScreen } from "../utils/screenProjection";
import { SOLAR_SYSTEM_BODY_IDS, type SolarSystemBodyId, type SolarSystemSnapshot } from "../layers/SolarSystemLayer";
import { computeLimitingMagnitude, LOD_FEATHER } from "../utils/lod";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import type { CatalogObjectSummary } from "../../../types/catalog/CatalogObject";

export type PickedObject =
  | { kind: "solar_system"; bodyId: SolarSystemBodyId }
  | { kind: "star"; object: CatalogObjectSummary }
  | { kind: "dso"; object: CatalogObjectSummary };

// Rayon de tolérance du tap par catégorie (points logiques) : généreux pour le système solaire (gros
// points, peu nombreux, priorité absolue), plus serré pour étoiles/DSO (des milliers de points fins,
// un rayon trop large ferait rater systématiquement l'objet voisin le plus pertinent).
const TAP_RADIUS_SOLAR_SYSTEM = 26;
const TAP_RADIUS_STAR = 20;
const TAP_RADIUS_DSO = 22;

// Au-delà de ce FOV (degrés — rappel : FOV grand = dézoomé, voir CameraController, MIN_FOV=0.5,
// MAX_FOV=120, ~75 au repos), les étoiles se densifient à l'écran bien plus vite que les DSO
// (beaucoup plus nombreuses) : un tap "proche" d'un DSO attrape alors presque toujours une étoile
// voisine à la place, avant même d'essayer les DSO (voir l'ordre ci-dessous) — retour utilisateur,
// pas mesuré précisément. Sous ce seuil (zoomé), l'ordre inverse reste préférable : les étoiles sont
// alors assez espacées pour qu'on puisse viser une étoile précise sans qu'un DSO proche ne la vole.
const DSO_PRIORITY_FOV_DEGREES = 30;

type PickContext = {
  camera: THREE.PerspectiveCamera;
  width: number;
  height: number;
  zenith: THREE.Vector3;
  solarSystemSnapshot: SolarSystemSnapshot;
  stars: CatalogObjectSummary[];
  dsoObjects: CatalogObjectSummary[];
};

// Plus proche voisin projeté à l'écran, dans un rayon donné, parmi les objets AU-DESSUS de
// l'horizon — pas un raycast 3D façon `THREE.Raycaster` (la taille à l'écran de nos points varie
// avec le FOV via `uFovScale`, un seuil de raycast en unités monde serait à recalibrer sans arrêt) :
// une recherche 2D sur la même projection déjà utilisée pour les étiquettes, plus simple et robuste.
const nearestWithin = <T>(
  items: readonly T[],
  getRaDec: (item: T) => { ra: number; dec: number } | null | undefined,
  tapX: number,
  tapY: number,
  radius: number,
  ctx: PickContext
): T | null => {
  let best: T | null = null;
  let bestDistSq = radius * radius;

  for (const item of items) {
    const coord = getRaDec(item);
    if (!coord) continue;

    const direction = raDecToVec3(coord.ra, coord.dec, 1).normalize();
    if (direction.dot(ctx.zenith) < 0) continue; // sous l'horizon : pas sélectionnable

    const point = projectRaDecToScreen(ctx.camera, coord.ra, coord.dec, ctx.width, ctx.height);
    if (!point) continue;

    const dx = point.x - tapX;
    const dy = point.y - tapY;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      best = item;
    }
  }

  return best;
};

// Priorité planète/Soleil/Lune > étoile/DSO (demandée dans le plan) : le système solaire est testé
// en premier dans tous les cas (gros objets, peu nombreux, toujours prioritaires). Entre étoile et
// DSO, l'ordre dépend du FOV courant (ctx.camera.fov, déjà mis à jour chaque frame par
// CameraController) : au-delà de DSO_PRIORITY_FOV_DEGREES (dézoomé) le DSO est testé AVANT l'étoile,
// pour éviter qu'une étoile proche en pixels ne vole systématiquement la sélection à un DSO visé —
// voir le commentaire de DSO_PRIORITY_FOV_DEGREES. En deçà (zoomé), l'ordre reste étoile avant DSO.
export const pickObjectAtScreenPoint = (tapX: number, tapY: number, ctx: PickContext): PickedObject | null => {
  const bodyHit = nearestWithin(
    SOLAR_SYSTEM_BODY_IDS,
    (bodyId) => ctx.solarSystemSnapshot[bodyId],
    tapX,
    tapY,
    TAP_RADIUS_SOLAR_SYSTEM,
    ctx
  );
  if (bodyHit) return { kind: "solar_system", bodyId: bodyHit };

  // LOD (voir utils/lod.ts) : un objet masqué par le zoom courant (DsoLayer/StarsLayer) ne doit pas
  // non plus rester tappable, sinon un appui au bon endroit sélectionnerait un point invisible —
  // + LOD_FEATHER (même tolérance que le fondu des shaders) pour qu'un objet encore un peu visible
  // (pas totalement estompé) reste sélectionnable.
  const starLimitMag = computeLimitingMagnitude(ctx.camera.fov, PLANETARIUM_CONFIG.lod.star) + LOD_FEATHER;
  const dsoLimitMag = computeLimitingMagnitude(ctx.camera.fov, PLANETARIUM_CONFIG.lod.dso) + LOD_FEATHER;

  const pickStar = (): PickedObject | null => {
    const visibleStars = ctx.stars.filter((star) => (star.magnitude ?? Infinity) <= starLimitMag);
    const starHit = nearestWithin(visibleStars, (star) => star.position, tapX, tapY, TAP_RADIUS_STAR, ctx);
    return starHit ? { kind: "star", object: starHit } : null;
  };

  const pickDso = (): PickedObject | null => {
    const visibleDso = ctx.dsoObjects.filter((dso) => (dso.magnitude ?? Infinity) <= dsoLimitMag);
    const dsoHit = nearestWithin(visibleDso, (dso) => dso.position, tapX, tapY, TAP_RADIUS_DSO, ctx);
    return dsoHit ? { kind: "dso", object: dsoHit } : null;
  };

  const zoomedOut = ctx.camera.fov > DSO_PRIORITY_FOV_DEGREES;
  const [first, second] = zoomedOut ? [pickDso, pickStar] : [pickStar, pickDso];

  return first() ?? second();
};
