import { ScrollView, Text, TouchableOpacity, useWindowDimensions, View } from "react-native"
import { useEffect, useState } from "react";
import { globalStyles } from "../../../helpers/globalStyles";
import { polarScopeScreenStyles } from "./PolarScopeScreen.styles";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { useTranslation } from "react-i18next";
import ValueCard from "../../../components/cards/ValueCard/ValueCard";
import { useLocation } from "../../../context/LocationContext";
import { convertDecimalLatitudeToDMS } from "../../../helpers/location/convert";
import dayjs, { Dayjs } from "dayjs";
import { getHourAngle, getLocalSiderealTime } from "@observerly/astrometry";
import PolarScopeReticle from "../../../components/rendering/PolarScopeReticle/PolarScopeReticle";
import { app_colors, spacing, withOpacity } from "../../../helpers/variables";
import TabSwitch from "../../../components/inputs/TabSwitch/TabSwitch";
import { router } from "expo-router";
import InfoCard from "../../../components/cards/InfoCard/InfoCard";
import { Stars } from "lucide-react-native";
import {
  detectHemisphere,
  POLARIS_RIGHT_ASCENSION_DEGREES,
  SIGMA_OCTANTIS_RIGHT_ASCENSION_DEGREES,
  SOUTH_CONSTELLATION_LABEL,
} from "../../../helpers/astrometry/polarAlignment";

// Convertit des heures décimales (0–24, ou un angle en heures hors de cette plage) en "HH:MM:SS".
const formatHoursAsClock = (hoursDecimal: number): string => {
  const normalizedHours = ((hoursDecimal % 24) + 24) % 24;
  const totalSeconds = Math.round(normalizedHours * 3600);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => value.toString().padStart(2, "0")).join(":");
};

const PolarScopeScreen = () => {

  const { t } = useTranslation("tools/polarScope");
  const { location } = useLocation();
  const { width } = useWindowDimensions();

  const [date, setDate] = useState<Dayjs>(dayjs());
  const [lst, setLst] = useState<string | null>(null);
  const [polarisHourAngle, setPolarisHourAngle] = useState<string | null>(null);
  const [polarisHourAngleDegrees, setPolarisHourAngleDegrees] = useState<number | null>(null);
  // Angle horaire de σ Octantis (pôle sud céleste) — même principe que Polaris, calculé en
  // parallèle (coût négligeable) pour que le réticule austral soit prêt dès que l'hémisphère sud
  // est détecté.
  const [sigmaOctantisHourAngleDegrees, setSigmaOctantisHourAngleDegrees] = useState<number | null>(null);

  // Sert de valeur par défaut au switch nord/sud ci-dessous, que l'utilisateur peut ensuite
  // basculer manuellement (ex: pour vérifier l'autre hémisphère, ou si la position n'est pas
  // encore connue).
  const detectedHemisphere = detectHemisphere(location?.latitude ?? 0);
  const [selectedHemisphere, setSelectedHemisphere] = useState<"north" | "south" | null>(null);

  useEffect(() => {
    if (location && selectedHemisphere === null) {
      setSelectedHemisphere(detectedHemisphere);
    }
  }, [location]);

  const hemisphere = selectedHemisphere ?? detectedHemisphere;

  useEffect(() => {
    if (!location) return;

    const updateSiderealValues = () => {
      const now = new Date();
      setDate(dayjs(now));

      const localSiderealTimeHours = getLocalSiderealTime(now, location.longitude);
      setLst(formatHoursAsClock(localSiderealTimeHours));

      // getHourAngle renvoie déjà LST - RA normalisé, en degrés — gardé tel quel pour l'affichage
      // en degrés, et reconverti en heures (÷15) pour l'affichage au format HH:MM:SS.
      const hourAngleDegrees = getHourAngle(now, location.longitude, POLARIS_RIGHT_ASCENSION_DEGREES);
      setPolarisHourAngleDegrees(hourAngleDegrees);
      setPolarisHourAngle(formatHoursAsClock(hourAngleDegrees / 15));

      setSigmaOctantisHourAngleDegrees(getHourAngle(now, location.longitude, SIGMA_OCTANTIS_RIGHT_ASCENSION_DEGREES));
    };

    updateSiderealValues();
    const intervalId = setInterval(updateSiderealValues, 1000);
    return () => clearInterval(intervalId);
  }, [location]);

  // Taille du réticule adaptée à la largeur d'écran, plafonnée pour rester raisonnable sur tablette.
  const reticleSize = Math.min(width - spacing.screen.horizontal * 2, 320);
  const referenceStarAngleDegrees = (hemisphere === "south" ? sigmaOctantisHourAngleDegrees : polarisHourAngleDegrees) ?? 0;


  return (
    <View style={[globalStyles.screen, polarScopeScreenStyles.screen]}>
      <ScreenHeader main={false} title={t("screen.title")} noBackground/>

      {/* <ScrollView> */}
        <View style={[globalStyles.content, {paddingBottom: 20}]}>
          <View style={polarScopeScreenStyles.infoHeader}>
            <View style={polarScopeScreenStyles.infoHeader.row}>
              <ValueCard
                small
                title={t('content.header.latitude')}
                value={location ? convertDecimalLatitudeToDMS(location.latitude) : ""}
                containerStyle={{backgroundColor: withOpacity(app_colors.white, 0.08)}}
                titleStyle={{color: app_colors.accent.light}}
                valueStyle={{color: app_colors.accent.light}}
              />
              <ValueCard
                small
                title={t('content.header.localTime')}
                value={date.format("HH:mm:ss")}
                containerStyle={{backgroundColor: withOpacity(app_colors.white, 0.08)}}
                titleStyle={{color: app_colors.accent.light}}
                valueStyle={{color: app_colors.accent.light}}
                />
            </View>
            <View style={polarScopeScreenStyles.infoHeader.row}>
              <ValueCard
                small
                title={t('content.header.LST')}
                value={lst ?? ""}
                containerStyle={{backgroundColor: withOpacity(app_colors.white, 0.08)}}
                titleStyle={{color: app_colors.accent.light}}
                valueStyle={{color: app_colors.accent.light}}
              />
              <ValueCard
                small
                title={t('content.header.hourAngle')}
                value={polarisHourAngleDegrees !== null ? `${polarisHourAngleDegrees.toFixed(2)}°` : ""}
                containerStyle={{backgroundColor: withOpacity(app_colors.white, 0.08)}}
                titleStyle={{color: app_colors.accent.light}}
                valueStyle={{color: app_colors.yellow.light}}
              />
            </View>
          </View>

          {/* <TabSwitch
            tabs={[
              { text: t('content.hemisphere.north') },
              { text: t('content.hemisphere.south') },
            ]}
            activeTab={hemisphere === "north" ? 0 : 1}
            onTabPress={(index) => setSelectedHemisphere(index === 0 ? "north" : "south")}
          /> */}

          <View style={polarScopeScreenStyles.scopeContainer}>
            <PolarScopeReticle
              size={reticleSize}
              hemisphere={hemisphere}
              referenceStarAngleDegrees={referenceStarAngleDegrees}
              southConstellationLabel={SOUTH_CONSTELLATION_LABEL}
            />

            <Text style={polarScopeScreenStyles.scopeContainer.subtitle}>{t('content.scopeContainer.subtitle')}</Text>
            <Text style={polarScopeScreenStyles.scopeContainer.value}>{polarisHourAngle?.slice(0, -3).replace(':', ' h ')}</Text>
            
            <InfoCard
              icon={Stars}
              title={t('content.infoCard.title')}
              description={t('content.infoCard.description')}
              variant="dark-light"
              internalLink="/"
            />
          
          </View>

          <View style={polarScopeScreenStyles.footer}>
            {/* <TouchableOpacity style={polarScopeScreenStyles.footer.button}>
              <Text style={polarScopeScreenStyles.footer.button.text}>{t('content.footer.previous')}</Text>
            </TouchableOpacity> */}

            <TouchableOpacity style={[polarScopeScreenStyles.footer.button, polarScopeScreenStyles.footer.button.active]} onPress={() => router.replace("/tools")}>
              <Text style={polarScopeScreenStyles.footer.button.text}>{t('content.footer.done')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      {/* </ScrollView> */}
    </View>
  )
}

export default PolarScopeScreen;