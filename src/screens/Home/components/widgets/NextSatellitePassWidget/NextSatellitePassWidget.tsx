import { useCallback, useState } from "react";
import { ImageSourcePropType, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Satellite } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import { useAuth } from "../../../../../context/AuthContext";
import { useLocation } from "../../../../../context/LocationContext";
import { useUserDataStore } from "../../../../../store/userData.store";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { isProUser } from "../../../../../helpers/auth/subscription";
import { getNoradSatellite } from "../../../../../helpers/api/satellites/norad";
import { getSatellitePasses } from "../../../../../helpers/api/satellites/tracking";
import type { SatelliteIdentifier } from "../../../../../helpers/api/satellites/tracking";
import { formatPassDayLabel } from "../../../../../helpers/satellites/passLabel";
import { app_colors, satelliteIllustrations } from "../../../../../helpers/variables";
import { nextSatellitePassWidgetStyles as styles } from "./NextSatellitePassWidget.styles";

// Mêmes requêtes que FEATURED_STATIONS (featured.ts) sur l'écran Satellites.
const ISS_IDENTIFIER: SatelliteIdentifier = { name: "ISS (ZARYA)" };
const CSS_IDENTIFIER: SatelliteIdentifier = { name: "CSS (TIANHE)" };

interface NextPassInfo {
  name: string;
  passLabel: string | null;
  // Photo du satellite si l'écran Satellites en a une (satelliteIllustrations, indexée par
  // norad_id — seulement ISS/CSS pour l'instant) : null pour un satellite PRO suivi sans illustration.
  illustration: ImageSourcePropType | null;
}

// Réglage explicite (CustomizeWidgetsScreen, ISS ou CSS) prioritaire sur tout le reste s'il est
// présent. Sinon : gratuit → ISS ; PRO → le premier satellite de "Mes satellites" (trackedSatellites)
// s'il y en a un, sinon ISS aussi.
const NextSatellitePassWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { t: tSatellite } = useTranslation("tools/satelliteTracker");
  const { authUser } = useAuth();
  const { location } = useLocation();
  const { formatDate } = useAppUnits();
  const trackedSatelliteIds = useUserDataStore((state) => state.trackedSatellites);
  const homeWidgets = useUserDataStore((state) => state.homeWidgets);
  const userIsPro = isProUser(authUser);

  const [pass, setPass] = useState<NextPassInfo | null>(null);
  const [loaded, setLoaded] = useState(false);

  const satelliteChoice = homeWidgets.find((pref) => pref.id === "nextSatellitePass")?.satelliteChoice;
  const trackedNoradId = userIsPro ? trackedSatelliteIds[0] : undefined;

  const identifier: SatelliteIdentifier =
    satelliteChoice === "css"
      ? CSS_IDENTIFIER
      : satelliteChoice === "iss"
        ? ISS_IDENTIFIER
        : trackedNoradId !== undefined
          ? { noradId: trackedNoradId }
          : ISS_IDENTIFIER;
  const identifierQuery = "noradId" in identifier ? identifier.noradId : identifier.name;

  useFocusEffect(
    useCallback(() => {
      if (!location) return;
      let cancelled = false;

      (async () => {
        const [catalog, passes] = await Promise.all([
          getNoradSatellite(identifierQuery),
          getSatellitePasses({ identifier, latitude: location.latitude, longitude: location.longitude, altitude: location.elevation ?? 0 }),
        ]);
        if (cancelled) return;

        const nextPass = passes?.passes?.[0];
        setPass({
          name: catalog?.object_name ?? t("nextSatellitePass.unknown"),
          passLabel: nextPass ? formatPassDayLabel(new Date(nextPass.startUTC * 1000), formatDate, tSatellite) : null,
          illustration: catalog?.norad_id ? (satelliteIllustrations[catalog.norad_id] ?? null) : null,
        });
        setLoaded(true);
      })();

      return () => {
        cancelled = true;
      };
    }, [location, identifierQuery])
  );

  const onImage = loaded && pass?.illustration != null;

  return (
    <WidgetCard
      title={t("nextSatellitePass.title")}
      icon={Satellite}
      onPress={() => router.push("/tools/satellite-tracker", { withAnchor: true })}
      backgroundImage={pass?.illustration ?? undefined}
    >
      <View style={styles.body}>
        <View style={styles.contentRow}>
          {!onImage && (
            <View style={styles.badge}>
              <Satellite size={18} color={app_colors.accent.main} />
            </View>
          )}
          <View style={styles.info}>
            {loaded && pass ? (
              <>
                <Text style={[styles.name, onImage && styles.textOnImage]} numberOfLines={1}>
                  {pass.name}
                </Text>
                <Text style={[styles.passLabel, onImage && styles.mutedTextOnImage]} numberOfLines={1}>
                  {pass.passLabel ?? t("nextSatellitePass.noPass")}
                </Text>
              </>
            ) : (
              <Text style={styles.empty}>{t("nextSatellitePass.loading")}</Text>
            )}
          </View>
        </View>
      </View>
    </WidgetCard>
  );
};

export default NextSatellitePassWidget;
