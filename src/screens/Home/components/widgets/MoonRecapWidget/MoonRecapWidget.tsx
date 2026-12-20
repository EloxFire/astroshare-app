import { useMemo } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MoonIcon } from "lucide-react-native";
import { getLunarIllumination, getLunarPhase } from "@observerly/astrometry";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import MoonPhase from "../../../../../components/rendering/MoonPhase/MoonPhase";
import { getLunarPhaseLabel } from "../../../../../helpers/astrometry/moon/moonHelpers";
import { useUpcomingMoonPhases } from "../../../../../hooks/useUpcomingMoonPhases";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { moonRecapWidgetStyles as styles } from "./MoonRecapWidget.styles";

// Même calcul que CurrentConditions (phase + illumination), plus la prochaine pleine lune — pas
// de dépendance à la météo, direct depuis la date courante.
const MoonRecapWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { formatDate } = useAppUnits();

  const now = useMemo(() => new Date(), []);
  const illuminationPercent = Math.round(getLunarIllumination(now));
  const phaseLabel = getLunarPhaseLabel(getLunarPhase(now));

  const upcomingPhases = useUpcomingMoonPhases(now);
  const nextFullMoon = upcomingPhases.find((upcoming) => upcoming.phase === "Full");

  return (
    <WidgetCard title={t("moonRecap.title")} icon={MoonIcon} onPress={() => router.push("/tools/moon-calendar", { withAnchor: true })}>
      <View style={styles.body}>
        <MoonPhase date={now} size={60} />
        <View style={styles.texts}>
          <Text style={styles.illumination} numberOfLines={1}>
            {illuminationPercent}%
          </Text>
          <Text style={styles.phaseLabel} numberOfLines={2} adjustsFontSizeToFit>
            {phaseLabel}
          </Text>
          {nextFullMoon && (
            <Text style={styles.nextFullMoon} numberOfLines={1}>
              {t("moonRecap.nextFullMoon", { date: formatDate(nextFullMoon.date).format("D MMM") })}
            </Text>
          )}
        </View>
      </View>
    </WidgetCard>
  );
};

export default MoonRecapWidget;
