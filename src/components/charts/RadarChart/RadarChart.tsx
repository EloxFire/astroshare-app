import { Text, View } from "react-native";
import Svg, { Circle, Line, Polygon } from "react-native-svg";
import { app_colors, withOpacity } from "../../../helpers/variables";
import { radarChartStyles as styles } from "./RadarChart.styles";

export interface RadarChartDatum {
  label: string;
  value: number;
}

interface RadarChartProps {
  data: RadarChartDatum[]; // au moins 3 entrées pour une vraie figure
  size?: number;
  max?: number; // sinon déduit de la plus grande valeur
  rings?: number;
}

const OUTER_MARGIN = 34; // place réservée aux libellés, hors de l'anneau extérieur
const LABEL_WIDTH = 70;

// Position d'un point à la fraction `fraction` (0-1) du rayon, sur l'axe de l'entrée `index` parmi
// `count` (réparties à égale distance autour du cercle, la première en haut).
const pointAt = (index: number, count: number, fraction: number, center: number, radius: number) => {
  const angle = (-90 + (360 / count) * index) * (Math.PI / 180);
  return { x: center + radius * fraction * Math.cos(angle), y: center + radius * fraction * Math.sin(angle) };
};

// Graphique radar (araignée) générique : un axe par entrée de `data`, réparties à égale distance
// autour du cercle. Anneaux de grille + axes en SVG (formes simples) ; libellés et valeurs en
// `Text` RN positionnés par-dessus (même police que le reste de l'app, pas de métriques SVG).
const RadarChart = ({ data, size = 240, max, rings = 3 }: RadarChartProps) => {
  const count = data.length;
  const center = size / 2;
  const radius = size / 2 - OUTER_MARGIN;
  const maxValue = max ?? Math.max(1, ...data.map((datum) => datum.value));

  const ringPolygons = Array.from({ length: rings }, (_, ringIndex) => {
    const fraction = (ringIndex + 1) / rings;
    return data.map((_, index) => pointAt(index, count, fraction, center, radius)).map((p) => `${p.x},${p.y}`).join(" ");
  });

  const dataPoints = data.map((datum, index) => pointAt(index, count, maxValue > 0 ? datum.value / maxValue : 0, center, radius));
  const dataPolygon = dataPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {ringPolygons.map((points, index) => (
          <Polygon key={index} points={points} fill="none" stroke={app_colors.primary.light} strokeWidth={1} />
        ))}

        {data.map((_, index) => {
          const axisEnd = pointAt(index, count, 1, center, radius);
          return (
            <Line
              key={index}
              x1={center} y1={center} x2={axisEnd.x} y2={axisEnd.y}
              stroke={app_colors.primary.light}
              strokeWidth={1}
              strokeDasharray="4,4"
            />
          );
        })}

        <Polygon points={dataPolygon} fill={withOpacity(app_colors.accent.main, 0.3)} stroke={app_colors.accent.main} strokeWidth={2} />

        {dataPoints.map((point, index) => (
          <Circle key={index} cx={point.x} cy={point.y} r={4} fill={app_colors.accent.main} />
        ))}
      </Svg>

      {data.map((datum, index) => {
        const labelPoint = pointAt(index, count, 1.22, center, radius);
        return (
          <Text
            key={index}
            style={[styles.label, { left: labelPoint.x - LABEL_WIDTH / 2, top: labelPoint.y - 7, width: LABEL_WIDTH }]}
            numberOfLines={1}
          >
            {datum.label}
          </Text>
        );
      })}

      {dataPoints.map((point, index) => (
        <Text key={index} style={[styles.value, { left: point.x - LABEL_WIDTH / 2, top: point.y - 22, width: LABEL_WIDTH }]}>
          {data[index].value}
        </Text>
      ))}
    </View>
  );
};

export default RadarChart;
