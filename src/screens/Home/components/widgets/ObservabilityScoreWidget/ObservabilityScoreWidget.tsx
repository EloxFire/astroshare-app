import { Text, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Gauge } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import CircularGauge from "../../../../../components/charts/CircularGauge/CircularGauge";
import { useWeatherData } from "../../../../../context/WeatherDataContext";
import { getObservabilityScoreBand, getObservabilityScoreColor } from "../../../../../helpers/variables";
import { observabilityScoreWidgetStyles as styles } from "./ObservabilityScoreWidget.styles";

// Même score que ObservabilityScoreCard (WeatherScreen), juste l'anneau + le verdict : la grille
// de détails (nuages, seeing...) reste réservée à l'écran complet.
const ObservabilityScoreWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { t: tWeather } = useTranslation("tools/weather");
  const { observationScore } = useWeatherData();

  const band = getObservabilityScoreBand(observationScore?.total);
  const color = getObservabilityScoreColor(observationScore?.total);

  return (
    <WidgetCard title={t("observabilityScore.title")} icon={Gauge} onPress={() => router.push("/tools/weather", { withAnchor: true })}>
      <View style={styles.body}>
        <CircularGauge value={observationScore?.total ?? 0} size={42} strokeWidth={4} progressColor={color}>
          <Text style={styles.gaugeValue}>{observationScore?.total ?? "--"}</Text>
        </CircularGauge>
        {band && (
          <Text style={[styles.verdict, { color }]} numberOfLines={1} adjustsFontSizeToFit>
            {tWeather(`astroConditions.verdict.${band}`)}
          </Text>
        )}
      </View>
    </WidgetCard>
  );
};

export default ObservabilityScoreWidget;
