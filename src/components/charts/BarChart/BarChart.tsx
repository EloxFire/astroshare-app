import { Text, View } from "react-native";
import { barChartStyles as styles } from "./BarChart.styles";

export interface BarChartDatum {
  label: string;
  value: number;
  // Barre mise en avant (ex: mois le plus actif) — couleur différente, reste proportionnelle.
  highlighted?: boolean;
}

interface BarChartProps {
  title: string;
  data: BarChartDatum[];
  height?: number;
}

const MIN_BAR_HEIGHT = 2; // toujours visible, même à 0
const MIN_VISIBLE_BAR_HEIGHT = 6; // valeur > 0 mais très petite devant le max : reste distinguable de 0

// Graphique en barres générique : une barre par entrée de `data`, hauteur proportionnelle à la plus
// grande valeur du lot. En `View` simples (pas de SVG), cohérent avec le reste de l'app.
const BarChart = ({ data, height = 90, title }: BarChartProps) => {
  const maxValue = Math.max(...data.map((datum) => datum.value), 0);

  return (
    <View style={styles.chart}>
      <Text style={styles.title}>{title}</Text>
      <View style={[styles.bars, { height }]}>
        {data.map((datum, index) => (
          <View key={index} style={styles.column}>
            <View
              style={[
                styles.column.bar,
                datum.highlighted && styles.column.bar.highlighted,
                {
                  height: maxValue > 0
                    ? Math.max((datum.value / maxValue) * height, datum.value > 0 ? MIN_VISIBLE_BAR_HEIGHT : MIN_BAR_HEIGHT)
                    : MIN_BAR_HEIGHT,
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {data.map((datum, index) => (
          <Text key={index} style={styles.labels.label}>{datum.label}</Text>
        ))}
      </View>
    </View>
  );
};

export default BarChart;
