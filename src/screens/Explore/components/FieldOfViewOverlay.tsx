import { useMemo } from "react";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { app_colors } from "../../../helpers/variables";
import type { FieldOfView } from "../../../helpers/fieldSimulator/fieldOfView";

interface FieldOfViewOverlayProps {
  fieldOfView: FieldOfView | null;
  cameraFovDeg: SharedValue<number>;
  viewportWidth: number;
  viewportHeight: number;
}

/**
 * Cadre de champ (simulateur de champ, phase additionnelle) : cercle (oculaire) ou rectangle
 * (capteur caméra) centré à l'écran, à l'échelle réelle du cadrage courant — grossit/rétrécit avec
 * le zoom (pinch) exactement comme le reste du ciel. Toujours centré sur l'écran (pas sur un point du
 * ciel) : c'est la direction de visée courante qui sert de "viseur", pas un objet précis.
 *
 * Taille recalculée en direct via la même projection en perspective que le reste du ciel (voir
 * projectRaDecToScreen/raDecToVec3 : la matrice de projection de `THREE.PerspectiveCamera` utilise
 * tan(fov/2), pas un ratio linéaire) — reprise de `PlanetariumFOVLayer.tsx` (branche `main`,
 * `perspectivePx`). L'ancienne version d'ici dérivait la taille d'un `useMemo` figé au chargement
 * puis la mettait à l'échelle via `transform: scale` (piloté par la SharedValue `cameraFovDeg`,
 * écrite à 60 fps par la boucle RAF) : un ratio FOV linéaire s'écarte de plus en plus du cadrage
 * réel à mesure qu'on zoome loin du FOV de référence, ET `transform: scale` grossit/rétrécit aussi
 * l'épaisseur de la bordure avec le zoom puisqu'il met à l'échelle tout le rendu, bordure comprise
 * (les deux bugs signalés). Ici, width/height/borderRadius sont recalculés directement dans le
 * style animé à chaque frame : plus de `transform`, donc une bordure toujours à sa taille réelle.
 */
const FieldOfViewOverlay = ({ fieldOfView, cameraFovDeg, viewportWidth, viewportHeight }: FieldOfViewOverlayProps) => {
  // Juste les degrés : extrait une fois par changement de matériel, pas besoin de recalculer
  // quoi que ce soit de plus (la conversion en pixels dépend du FOV caméra, lui à 60 fps).
  const angles = useMemo(() => {
    if (!fieldOfView) return null;
    return fieldOfView.shape === "circle"
      ? { shape: "circle" as const, diameterDeg: fieldOfView.diameterDegrees }
      : { shape: "rect" as const, widthDeg: fieldOfView.widthDegrees, heightDeg: fieldOfView.heightDegrees };
  }, [fieldOfView]);

  const animatedStyle = useAnimatedStyle(() => {
    if (!angles) return {};

    // Taille écran ∝ tan(angle/2) / tan(FOV caméra/2) (voir le commentaire du composant) :
    // tanCamera factorisé, commun aux deux dimensions.
    const tanCamera = Math.tan((cameraFovDeg.value / 2) * (Math.PI / 180));
    const toPx = (angleDeg: number) => (viewportHeight * Math.tan((angleDeg / 2) * (Math.PI / 180))) / tanCamera;

    const width = angles.shape === "circle" ? toPx(angles.diameterDeg) : toPx(angles.widthDeg);
    const height = angles.shape === "circle" ? width : toPx(angles.heightDeg);

    return {
      left: viewportWidth / 2 - width / 2,
      top: viewportHeight / 2 - height / 2,
      width,
      height,
      borderRadius: angles.shape === "circle" ? width / 2 : 10,
    };
  }, [angles, viewportWidth, viewportHeight]);

  if (!angles) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          borderWidth: 1.5,
          borderColor: app_colors.accent.main,
        },
        animatedStyle,
      ]}
    />
  );
};

export default FieldOfViewOverlay;
