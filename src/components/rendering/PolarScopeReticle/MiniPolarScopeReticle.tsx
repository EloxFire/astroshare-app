import { Circle, Line, Svg } from "react-native-svg";
import { app_colors } from "../../../helpers/variables";
import { polarToCartesian } from "../../../helpers/polarScope";

interface MiniPolarScopeReticleProps {
  size: number;
  hemisphere: "north" | "south";
  // Angle horaire actuel de l'étoile/astérisme de référence (Polaris au nord, σ Octantis au sud) —
  // voir getReferenceStarAngleDegrees. Même valeur d'angle que l'écran complet, mais ATTENTION :
  // NorthPolarScopeReticle et SouthPolarScopeReticle ne la projettent pas en (x, y) de la même
  // façon (le nord passe par un rotate(90) SVG en plus d'un y inversé, le sud utilise directement
  // polarToCartesian) — un même angle ne donne donc PAS le même point à l'écran selon l'hémisphère.
  // Voir le calcul dédié par branche ci-dessous, qui reproduit exactement chacune des deux formules
  // plutôt que d'en choisir une seule (ce qui donnait un point inversé pour l'autre hémisphère).
  referenceStarAngleDegrees: number;
}

// Reprend l'allure du vrai réticule (cercles + graduations horaires + croix + point de référence),
// mais tout en proportions relatives à `size` plutôt qu'à coups d'offsets fixes en pixels (voir le
// commentaire "ne pas simplifier" dans NorthPolarScopeReticle, qui ne descend pas sous ~150px sans
// que les labels d'heure ne se chevauchent) : à l'échelle d'une tuile d'accueil (~50-90px), on garde
// les 12 graduations (sans leurs chiffres, illisibles à cette taille) pour que la silhouette reste
// reconnaissable au premier coup d'oeil plutôt que de tomber à un simple cercle + croix générique.
const MiniPolarScopeReticle = ({ size, hemisphere, referenceStarAngleDegrees }: MiniPolarScopeReticleProps) => {
  const center = size / 2;
  const outerRadius = center - 4;
  const innerRadius = outerRadius * 0.4;
  const strokeColor = app_colors.accent.light;
  const starOrbitRadius = outerRadius * 0.85;

  // Nord : même pipeline que NorthPolarScopeReticle (cos/sin bruts, y inversé, puis rotation SVG de
  // 90°) — reproduit ici en coordonnées déjà pivotées, sans passer par un <Svg transform> séparé.
  // Sud : polarToCartesian, identique à SouthPolarScopeReticle (même fonction, même résultat).
  let star: { x: number; y: number };
  if (hemisphere === "north") {
    const haRad = (referenceStarAngleDegrees * Math.PI) / 180;
    star = { x: center + starOrbitRadius * Math.sin(haRad), y: center + starOrbitRadius * Math.cos(haRad) };
  } else {
    star = polarToCartesian(center, center, starOrbitRadius, referenceStarAngleDegrees);
  }

  return (
    <Svg width={size} height={size}>
      <Circle cx={center} cy={center} r={outerRadius} stroke={strokeColor} strokeWidth={1.25} fill="none" />
      <Circle cx={center} cy={center} r={innerRadius} stroke={strokeColor} strokeWidth={1} fill="none" />

      {/* 12 graduations horaires, plus longues sur les 4 heures principales (0/3/6/9) — mêmes
          positions que NorthPolarScopeReticle, sans les chiffres. */}
      {Array.from({ length: 12 }).map((_, i) => {
        const isMainHour = i % 3 === 0;
        const tickLength = outerRadius * (isMainHour ? 0.32 : 0.16);

        return (
          <Line
            key={i}
            x1={center}
            y1={center - outerRadius}
            x2={center}
            y2={center - outerRadius + tickLength}
            stroke={strokeColor}
            strokeWidth={isMainHour ? 1.5 : 1}
            transform={`rotate(${(i * 360) / 12}, ${center}, ${center})`}
          />
        );
      })}

      <Line x1={center} y1={center - outerRadius} x2={center} y2={center + outerRadius} stroke={strokeColor} strokeWidth={1} />
      <Line x1={center - outerRadius} y1={center} x2={center + outerRadius} y2={center} stroke={strokeColor} strokeWidth={1} />

      <Circle cx={star.x} cy={star.y} r={Math.max(3, size * 0.045)} fill={app_colors.yellow.main} />
    </Svg>
  );
};

export default MiniPolarScopeReticle;
