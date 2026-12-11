import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import { hourlyForecastCardStyles } from "../../../../../components/weather/HourlyForecastCard/HourlyForecastCard.styles";
import { skyForecastSectionStyles } from "./SkyForecastSection.styles";
import { useWeatherData } from "../../../../../context/WeatherDataContext";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { getHourlyObservabilityForecast } from "../../../../../helpers/nightPlanner/hourlyWeatherForecast";
import { findWeatherDegradation } from "../../../../../helpers/nightPlanner/weatherBanner";
import { useNightPlanner } from "../../NightPlannerContext";
import SwitchInfoCard from "../../../../../components/cards/SwitchInfoCard/SwitchInfoCard";
import { CloudCogIcon } from "lucide-react-native";
import { app_colors, getObservabilityScoreColor, withOpacity } from "../../../../../helpers/variables";

// Prévisualisation "Le ciel prévu" + bascule "adapter à la météo". Limitation documentée : utilise
// la météo déjà chargée par WeatherDataContext pour la position EFFECTIVE de l'app (GPS ou
// observatoire actif), pas forcément le lieu choisi dans ce formulaire s'il diffère — un second
// appel météo dédié par lieu choisi serait plus exact mais alourdirait chaque réglage de la plage
// horaire d'un aller-retour réseau ; la prévisualisation reste indicative, le calcul réel du plan
// (useNightPlan) interroge lui bien la météo du lieu choisi.
const SkyForecastSection = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { draft, updateDraft } = useNightPlanner();
  const { weather, astroConditions } = useWeatherData();
  const { formatDate } = useAppUnits();

  const observabilityPoints = weather ? getHourlyObservabilityForecast(weather, astroConditions, draft.nightRange) : [];
  const degradation = weather ? findWeatherDegradation(observabilityPoints) : null;

  return (
    <View style={skyForecastSectionStyles.container}>
      <SectionHeader number={3} title={t("sky.title")} />

      <View style={skyForecastSectionStyles.hourlyContainer}>
        {observabilityPoints.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={skyForecastSectionStyles.hourlyRow}>
              {observabilityPoints.map((point, index) => {
                const scoreColor = getObservabilityScoreColor(point.score?.total);
                return (
                  <View key={index} style={[hourlyForecastCardStyles.card, { borderColor: withOpacity(scoreColor, 0.4) }]}>
                    <Text style={hourlyForecastCardStyles.card.time}>{formatDate(point.time).format("HH")}H</Text>
                    {point.score && (
                      <>
                        <View style={hourlyForecastCardStyles.card.scoreBar}>
                          <View style={[hourlyForecastCardStyles.card.scoreBar.fill, { height: `${point.score.total}%`, backgroundColor: scoreColor }]} />
                        </View>
                        <Text style={[hourlyForecastCardStyles.card.score, { color: scoreColor }]}>{point.score.total}</Text>
                      </>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <Text style={skyForecastSectionStyles.empty}>{t("sky.unavailable")}</Text>
        )}

        {degradation && (
          <Text style={skyForecastSectionStyles.advisory}>
            {t(draft.adaptToWeather ? "sky.advisoryAdaptive" : "sky.advisory", { time: formatDate(degradation.at).format("HH") })}
          </Text>
        )}

        <SwitchInfoCard
          isEnabled={draft.adaptToWeather}
          title={t("sky.adaptToWeather")}
          // description={t("sky.adaptToWeatherDescription")}
          variant="light"
          additionnalContainerStyles={{backgroundColor: app_colors.accent.light}}
          icon={CloudCogIcon}
          onToggle={() => updateDraft({ adaptToWeather: !draft.adaptToWeather })}
        />
      </View>

    </View>
  );
};

export default SkyForecastSection;
