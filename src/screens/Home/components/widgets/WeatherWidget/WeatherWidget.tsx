import { useState } from "react";
import { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Cloud, CloudSun, Droplets, Thermometer } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import { useWeatherData } from "../../../../../context/WeatherDataContext";
import { app_colors } from "../../../../../helpers/variables";
import { weatherWidgetStyles as styles } from "./WeatherWidget.styles";

// Même source que CurrentConditions (useWeatherData), pas de nouvel appel réseau. Pas de `onPress` :
// même raison que ClockWidget, un tap sur la carte pendant un swipe horizontal rend le geste peu
// fiable — et ce widget n'a pas d'écran "météo simple" dédié à ouvrir (CurrentConditions, juste
// au-dessus sur l'accueil, couvre déjà ce rôle en un coup d'oeil fixe, sans swipe).
const WeatherWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { weather } = useWeatherData();

  const [bodyWidth, setBodyWidth] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  const handleBodyLayout = (event: LayoutChangeEvent) => setBodyWidth(event.nativeEvent.layout.width);

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (bodyWidth === 0) return;
    setPageIndex(Math.round(event.nativeEvent.contentOffset.x / bodyWidth));
  };

  const temperature = weather ? `${Math.round(weather.current.temp)}°C` : "--";
  const humidity = weather ? `${Math.round(weather.current.humidity)}%` : "--";
  const clouds = weather ? `${Math.round(weather.current.clouds)}%` : "--";

  return (
    <WidgetCard title={t("weather.title")} icon={CloudSun}>
      <View style={styles.body} onLayout={handleBodyLayout}>
        {bodyWidth > 0 && (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            style={{ width: bodyWidth }}
          >
            <View style={[styles.page, { width: bodyWidth }]}>
              <View style={styles.stat}>
                <Thermometer size={16} color={app_colors.accent.main} />
                <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                  {temperature}
                </Text>
                <Text style={styles.label} numberOfLines={1}>
                  {t("weather.temperature")}
                </Text>
              </View>
              <View style={styles.stat}>
                <Droplets size={16} color={app_colors.accent.main} />
                <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                  {humidity}
                </Text>
                <Text style={styles.label} numberOfLines={1}>
                  {t("weather.humidity")}
                </Text>
              </View>
            </View>

            <View style={[styles.page, { width: bodyWidth }]}>
              <View style={styles.stat}>
                <Cloud size={16} color={app_colors.accent.main} />
                <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                  {clouds}
                </Text>
                <Text style={styles.label} numberOfLines={1}>
                  {t("weather.clouds")}
                </Text>
              </View>
            </View>
          </ScrollView>
        )}

        <View style={styles.dots}>
          <View style={[styles.dot, pageIndex === 0 && styles.dotActive]} />
          <View style={[styles.dot, pageIndex === 1 && styles.dotActive]} />
        </View>
      </View>
    </WidgetCard>
  );
};

export default WeatherWidget;
