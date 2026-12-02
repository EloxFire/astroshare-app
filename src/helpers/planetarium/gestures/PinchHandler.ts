import type { GestureTouchEvent } from "react-native-gesture-handler";
import type { CameraController } from "../core/CameraController";

// Distance entre les 2 doigts à l'amorce du pincement — état module (pas un ref React, cette
// fonction est appelée depuis un callback de geste, pas un composant).
let startDistance = 0;

const getDistance = (event: GestureTouchEvent): number => {
  if (event.numberOfTouches !== 2 || event.allTouches?.length < 2) return 0;
  const [a, b] = event.allTouches;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
};

export const onPinchDown = (event: GestureTouchEvent): void => {
  startDistance = getDistance(event);
};

export const onPinchMove = (
  event: GestureTouchEvent,
  controller: CameraController,
  // RA/Dec de l'objet sélectionné (voir ExploreScreen, `selectedRef`), si un objet est sélectionné.
  // Un pincement à 2 doigts n'est jamais parfaitement centré (tremblement naturel de la main) et le
  // geste de pan tourne EN MÊME TEMPS sur le même contact (voir `Gesture.Simultaneous` dans
  // ExploreScreen) : sans ce recalage, zoomer sur une sélection la fait dériver hors champ. Recaler
  // la visée dessus à CHAQUE frame du pincement neutralise cette dérive sans toucher au pan lui-même
  // (retour utilisateur) : un pan à un seul doigt, lui, n'appelle jamais cette fonction.
  lookAt?: { ra: number; dec: number } | null
): void => {
  const currentDistance = getDistance(event);
  if (startDistance <= 0 || currentDistance <= 0) return;
  controller.applyZoom(startDistance / currentDistance);
  startDistance = currentDistance;
  if (lookAt) controller.setLook(lookAt.ra, lookAt.dec);
};
