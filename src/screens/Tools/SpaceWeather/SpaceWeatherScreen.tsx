import { ScrollView, View } from "react-native"
import { globalStyles } from "../../../helpers/globalStyles"
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader"
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { getImf } from "../../../helpers/api/spaceWeather/imf";
import type { ImfData } from "../../../types/spaceWeather/InterplanetaryMagneticField";
import { getSolarWind } from "../../../helpers/api/spaceWeather/wind";
import type { SolarWindData } from "../../../types/spaceWeather/SolarWind";
import { useAuth } from "../../../context/AuthContext";
import { isProUser } from "../../../helpers/auth/subscription";
import LockedFeatureCard from "../../../components/cards/LockedFeatureCard/LockedFeatureCard";
import SunImageryCard from "./components/SunImageryCard/SunImageryCard";
import SunSummaryCard from "./components/SunSummaryCard/SunSummaryCard";
import KpCard from "./components/KpCard/KpCard";
import OutlookCard from "./components/OutlookCard/OutlookCard";
import NoaaScalesCard from "./components/NoaaScalesCard/NoaaScalesCard";
import MagneticFieldCard from "./components/MagneticFieldCard/MagneticFieldCard";
import AuroraForecastCard from "./components/AuroraForecastCard/AuroraForecastCard";
import SolarWindCard from "./components/SolarWindCard/SolarWindCard";
import EventsCard from "./components/EventsCard/EventsCard";

const SpaceWeatherScreen = () => {

  const { t } = useTranslation("tools/spaceWeather");
  const { authUser } = useAuth();
  const userIsPro = isProUser(authUser);

  const [imf, setImf] = useState<ImfData | null>(null);
  const [solarWind, setSolarWind] = useState<SolarWindData | null>(null);

  // Le vent solaire et l'IMF n'alimentent que des cartes PRO (MagneticFieldCard/SolarWindCard) :
  // pas la peine d'interroger ces routes pour un compte gratuit, qui verra de toute façon les
  // cartes verrouillées ci-dessous.
  //
  // Le vent solaire et l'IMF évoluent minute par minute (contrairement aux images), mais la doc de
  // l'API indique qu'un refresh toutes les 5-10 min suffit largement côté UI — pas la peine
  // d'interroger en continu. Rafraîchis immédiatement à chaque focus de l'écran (en parallèle), puis
  // toutes les 5 min tant que l'écran reste affiché. Même cadence pour les deux (regroupés dans la
  // doc de l'API), donc un seul minuteur plutôt qu'un par endpoint — fetché ici (parent) et passé en
  // prop à MagneticFieldCard/SolarWindCard plutôt que par chacune de son côté.
  useFocusEffect(
    useCallback(() => {
      if (!userIsPro) return;
      let cancelled = false;

      const refresh = async () => {
        const [imfData, windData] = await Promise.all([getImf(), getSolarWind()]);
        if (cancelled) return;
        setImf(imfData);
        setSolarWind(windData);
      };

      refresh();
      const interval = setInterval(refresh, 5 * 60 * 1000);

      return () => {
        cancelled = true;
        clearInterval(interval);
      };
    }, [userIsPro])
  );

  // Pas de reset au blur : voir le commentaire équivalent dans HomeScreen.tsx (course avec le
  // focus de l'écran suivant).
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("dark");
    }, [])
  );

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("screen.title")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>
          <SunImageryCard />
          <SunSummaryCard />
          {userIsPro ? <KpCard /> : (
            <LockedFeatureCard
              title={t("kpIndex.locked.title")}
              description={t("kpIndex.locked.description")}
              ctaLabel={t("kpIndex.locked.cta")}
              onPressCta={() => router.push("/tools/pro", { withAnchor: true })}
            />
          )}
          <OutlookCard />
          <NoaaScalesCard />
          {userIsPro ? <MagneticFieldCard imf={imf} /> : (
            <LockedFeatureCard
              title={t("magneticField.locked.title")}
              description={t("magneticField.locked.description")}
              ctaLabel={t("magneticField.locked.cta")}
              onPressCta={() => router.push("/tools/pro", { withAnchor: true })}
            />
          )}
          <AuroraForecastCard />
          {userIsPro ? <SolarWindCard solarWind={solarWind} /> : (
            <LockedFeatureCard
              title={t("solarWind.locked.title")}
              description={t("solarWind.locked.description")}
              ctaLabel={t("solarWind.locked.cta")}
              onPressCta={() => router.push("/tools/pro", { withAnchor: true })}
            />
          )}
          {userIsPro ? <EventsCard /> : (
            <LockedFeatureCard
              title={t("events.locked.title")}
              description={t("events.locked.description")}
              ctaLabel={t("events.locked.cta")}
              onPressCta={() => router.push("/tools/pro", { withAnchor: true })}
            />
          )}
        </View>
      </ScrollView>
    </View>
  )
}

export default SpaceWeatherScreen
