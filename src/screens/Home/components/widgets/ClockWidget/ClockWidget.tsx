import { useCallback, useState } from "react";
import { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { ClockIcon } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import { useLocation } from "../../../../../context/LocationContext";
import { useUserDataStore } from "../../../../../store/userData.store";
import { dayjsInTimezone } from "../../../../../helpers/timezones";
import { getNormalizedLocalSiderealTimeHours, formatHoursAsClock } from "../../../../../helpers/clocks/siderealClock";
import { clockWidgetStyles as styles } from "./ClockWidget.styles";

type ClockPage = { label: string; time: string };

// Mini-carrousel façon ClocksScreen : temps sidéral local (si la position est connue), TU, puis
// chacun des fuseaux épinglés par l'utilisateur (worldClocks, voir "Mes fuseaux" sur l'écran
// Horloges) — un swipe horizontal plutôt qu'un sélecteur, pour rester dans l'esprit "coup d'oeil"
// d'un widget d'accueil. Pas de `onPress` (pas de lien vers l'écran Horloges) : un tap sur la carte
// pendant un swipe horizontal rendait le geste peu fiable — contrairement aux autres widgets, celui-ci
// n'a pas vraiment besoin d'un raccourci vers son écran, le swipe EST l'interaction.
const ClockWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { location } = useLocation();
  const worldClocks = useUserDataStore((state) => state.worldClocks);

  const [now, setNow] = useState(new Date());
  const [bodyWidth, setBodyWidth] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const interval = setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(interval);
    }, [])
  );

  const pages: ClockPage[] = [];

  if (location) {
    const lstHours = getNormalizedLocalSiderealTimeHours(now, { latitude: location.latitude, longitude: location.longitude, elevation: location.elevation ?? 0 });
    pages.push({ label: t("clock.sidereal"), time: formatHoursAsClock(lstHours) });
  }

  pages.push({ label: t("clock.utc"), time: dayjs.utc(now).format("HH:mm:ss") });

  for (const entry of worldClocks) {
    pages.push({ label: entry.name, time: dayjsInTimezone(now, entry.timezone).format("HH:mm:ss") });
  }

  const handleBodyLayout = (event: LayoutChangeEvent) => setBodyWidth(event.nativeEvent.layout.width);

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (bodyWidth === 0) return;
    setPageIndex(Math.round(event.nativeEvent.contentOffset.x / bodyWidth));
  };

  return (
    <WidgetCard title={t("clock.title")} icon={ClockIcon}>
      <View style={styles.body} onLayout={handleBodyLayout}>
        {bodyWidth > 0 && (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            style={{ width: bodyWidth }}
          >
            {pages.map((page, index) => (
              <View key={index} style={[styles.page, { width: bodyWidth }]}>
                <Text style={styles.label} numberOfLines={1}>
                  {page.label}
                </Text>
                <Text style={styles.time} numberOfLines={1} adjustsFontSizeToFit>
                  {page.time}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}

        {pages.length > 1 && (
          <View style={styles.dots}>
            {pages.map((_, index) => (
              <View key={index} style={[styles.dot, index === pageIndex && styles.dotActive]} />
            ))}
          </View>
        )}
      </View>
    </WidgetCard>
  );
};

export default ClockWidget;
