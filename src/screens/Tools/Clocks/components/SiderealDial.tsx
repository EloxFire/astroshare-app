import Svg, { Circle, Line, Text as SvgText } from "react-native-svg";
import { app_colors, withOpacity } from "../../../../helpers/variables";

const HOUR_LABELS = [
  { hour: 0, label: "0h" },
  { hour: 6, label: "6h" },
  { hour: 12, label: "12h" },
  { hour: 18, label: "18h" },
];

// Point sur le cadran à `hours` (0-24), `radius` depuis le centre (cx,cy) — angle mesuré en SENS
// HORAIRE depuis le haut (0h en haut, 6h à droite, 12h en bas, 18h à gauche), comme une horloge
// classique mais sur 24 graduations au lieu de 12.
const pointAt = (hours: number, radius: number, cx: number, cy: number) => {
  const angle = (hours / 24) * 2 * Math.PI;
  return { x: cx + radius * Math.sin(angle), y: cy - radius * Math.cos(angle) };
};

interface SiderealDialProps {
  hours: number; // temps sidéral local courant, 0-24
  size?: number;
}

/**
 * Cadran analogique du temps sidéral local (carte horloges) : un cercle en pointillés, les 4
 * graduations cardinales (0h/6h/12h/18h) et une seule aiguille — pas d'horloge mécanique complète
 * (pas de seconde aiguille, pas de minuterie), juste assez pour visualiser où en est le cycle sidéral
 * en un coup d'œil, le chiffre exact étant de toute façon affiché à côté en toutes lettres.
 */
const SiderealDial = ({ hours, size = 96 }: SiderealDialProps) => {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 1;
  const labelRadius = radius - 11;
  const handRadius = radius - 14;
  const hand = pointAt(hours, handRadius, cx, cy);

  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cy} r={radius} stroke={withOpacity(app_colors.white, 0.25)} strokeWidth={1} strokeDasharray="2,4" fill="none" />
      {HOUR_LABELS.map(({ hour, label }) => {
        const point = pointAt(hour, labelRadius, cx, cy);
        return (
          <SvgText
            key={hour}
            x={point.x}
            y={point.y + 3}
            fontSize={8}
            fontFamily="DMMonoRegular"
            fill={withOpacity(app_colors.white, 0.5)}
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}
      <Line x1={cx} y1={cy} x2={hand.x} y2={hand.y} stroke={app_colors.accent.light} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={cx} cy={cy} r={2.5} fill={app_colors.accent.light} />
    </Svg>
  );
};

export default SiderealDial;
