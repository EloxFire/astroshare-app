import { ScrollView, Text, View } from "react-native";
import { ScreenHeader } from "../../components/layout/ScreenHeader/ScreenHeader";
import WidgetGrid from "../../components/widgets/WidgetGrid/WidgetGrid";
import { globalStyles } from "../../helpers/globalStyles";
import { typography } from "../../helpers/variables";
import CurrentConditions from "./components/CurrentConditions/CurrentConditions";
import Tonight from "./components/Tonight/Tonight";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "../../context/LocationContext";
import { useWeatherData } from "../../context/WeatherDataContext";
import { useAuth } from "../../context/AuthContext";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { getHomeGreeting, isNightNow } from "../../helpers/home/greeting";
import { useUserDataStore } from "../../store/userData.store";
import { mergeHomeWidgetPreferences } from "../../types/widgets/HomeWidget";
import SectionHeader from "../../components/layout/SectionHeader/SectionHeader";

export const HomeScreen = () => {
  const { t } = useTranslation();

  const { location } = useLocation();
  const { observationScore } = useWeatherData();
  const { authUser } = useAuth();
  const homeWidgetsPreferences = useUserDataStore((state) => state.homeWidgets);

  // Pas de reset au blur : chaque écran fixe déjà sa propre couleur à son propre focus, et un reset
  // ici entrerait en course avec l'effet de focus de l'écran suivant (sur stack navigator, le blur
  // de cet écran peut se déclencher après la fin de la transition, donc après coup).
  useFocusEffect(
      useCallback(() => {
        StatusBar.setStyle("light");
      }, [])
    );

  const greeting = useMemo(
    () => getHomeGreeting(t, {
      score: observationScore?.total ?? null,
      isNight: isNightNow(location),
      firstName: authUser?.profile?.firstname?.trim() || null,
    }),
    [t, observationScore, location, authUser]
  );

  // Comble les ids manquants (widget ajouté au registre depuis la dernière ouverture de
  // CustomizeWidgetsScreen) avant de filtrer sur ce qui est réellement activé — voir
  // mergeHomeWidgetPreferences.
  const enabledWidgetPreferences = useMemo(
    () => mergeHomeWidgetPreferences(homeWidgetsPreferences).filter((pref) => pref.enabled),
    [homeWidgetsPreferences]
  );

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={greeting} disableBackButton />
      <ScrollView contentContainerStyle={[globalStyles.screen.content]}>
        {/* <CurrentConditions /> */}
        <Tonight />

        <View style={{ gap: 10, marginTop: 20 }}>
          <SectionHeader title={t("home.widgetsSection")} />
          <WidgetGrid preferences={enabledWidgetPreferences} />
        </View>

        {/* TODO: zone d'actualités (petites infos ajoutées dynamiquement depuis la base de
            données) — specs à venir, ne pas simuler en attendant. */}
      </ScrollView>
    </View>
  );
};
