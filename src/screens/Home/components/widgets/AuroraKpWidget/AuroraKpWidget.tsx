import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Sun } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import { useLocation } from "../../../../../context/LocationContext";
import { getKpIndex } from "../../../../../helpers/api/spaceWeather/kpIndex";
import { getAuroraForecast } from "../../../../../helpers/api/spaceWeather/aurora";
import type { KpData } from "../../../../../types/spaceWeather/KpIndex";
import type { AuroraHereForecast } from "../../../../../types/spaceWeather/AuroraForecast";
import { app_colors } from "../../../../../helpers/variables";
import { auroraKpWidgetStyles as styles } from "./AuroraKpWidget.styles";

// Même seuil "favorable" que AuroraForecastCard/MagneticFieldCard (SpaceWeatherScreen) : likely/high
// en accent, le reste neutre. Dupliqué volontairement (widget autonome, pas de carte partagée).
const AURORA_FAVORABLE_LABELS = new Set(["likely", "high"]);

// Kp courant + probabilité d'aurores "ici" (NOAA Ovation) — tout est déjà gratuit sur
// SpaceWeatherScreen (seuls IMF/vent solaire y sont PRO), donc rien à verrouiller ici non plus.
const AuroraKpWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { location } = useLocation();

  const [kp, setKp] = useState<KpData | null>(null);
  const [here, setHere] = useState<AuroraHereForecast | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [kpData, forecast] = await Promise.all([getKpIndex(), getAuroraForecast(location?.latitude, location?.longitude)]);
        setKp(kpData);
        setHere(forecast?.here ?? null);
      })();
    }, [location])
  );

  const kpColor = (kp?.current.kp ?? 0) >= 5 ? app_colors.red.main : app_colors.primary.main;
  const auroraFavorable = here ? AURORA_FAVORABLE_LABELS.has(here.label) : false;

  return (
    <WidgetCard title={t("auroraKp.title")} icon={Sun} onPress={() => router.push("/tools/space-weather", { withAnchor: true })}>
      <View style={styles.body}>
        <Text style={[styles.kpValue, { color: kpColor }]}>{kp ? kp.current.kp.toFixed(1) : "--"}</Text>
        <Text style={styles.kpCaption}>{t("auroraKp.kpCaption")}</Text>
        {here && (
          <Text style={[styles.auroraLabel, { color: auroraFavorable ? app_colors.accent.main : app_colors.primary.medium }]}>
            {t(`auroraKp.probability.${here.label}`)}
          </Text>
        )}
      </View>
    </WidgetCard>
  );
};

export default AuroraKpWidget;
