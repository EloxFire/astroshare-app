import { ActivityIndicator, Text, View } from "react-native";
import { ScreenHeader } from "../../components/layout/ScreenHeader/ScreenHeader";
import { globalStyles } from "../../helpers/globalStyles";
import CurrentConditions from "./components/CurrentConditions/CurrentConditions";
import Tonight from "./components/Tonight/Tonight";
import { useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "../../context/LocationContext";
import { useWeatherData } from "../../context/WeatherDataContext";
import { useAuth } from "../../context/AuthContext";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { getHomeGreeting, isNightNow } from "../../helpers/home/greeting";

export const HomeScreen = () => {
  const { t } = useTranslation();

  const { gpsLoading: loading, gpsError: error, location } = useLocation();
  const { observationScore } = useWeatherData();
  const { authUser } = useAuth();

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

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={greeting} disableBackButton />
      <View style={globalStyles.screen.content}>
        <CurrentConditions />
        <Tonight />

        {/* <Text>{JSON.stringify({ error, loading })}</Text> */}

        {/*  POSITION GPS */}
        <View>
          <Text>GPS : </Text>
          {loading && (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color="#0000ff" />
          </View>
        )}

        {error && (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <Text>{error}</Text>
          </View>
        )}

        {location && !error && !loading && (
          <View>
            <Text>Latitude: {location.latitude}</Text>
            <Text>Longitude: {location.longitude}</Text>
          </View>
        )}
        </View>

        


      </View>
    </View>
  );
};
