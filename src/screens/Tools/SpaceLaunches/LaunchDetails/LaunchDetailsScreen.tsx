import { useEffect } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { Bell, MapPin, Video } from "lucide-react-native";
import { globalStyles } from "../../../../helpers/globalStyles";
import { app_colors, withOpacity } from "../../../../helpers/variables";
import { useAppUnits } from "../../../../hooks/useAppUnits";
import { useAgencyLogo } from "../../../../hooks/useAgencyLogo";
import { getLaunchProbability, isTerminalLaunchStatus } from "../../../../helpers/spaceLaunches/launchStatus";
import { getLaunchImageUrl } from "../../../../helpers/spaceLaunches/launchImage";
import { scheduleLocalNotification, cancelLocalNotification } from "../../../../helpers/notifications/localNotifications";
import { useUserDataStore } from "../../../../store/userData.store";
import { useSpaceLaunches } from "../../../../context/SpaceLaunchesContext";
import { Launch } from "../../../../types/spaceLaunches/Launch";
import { ScrollHeader } from "../../../../components/layout/ScrollHeader/ScrollHeader";
import Badge from "../../../../components/Badges/Badge/Badge";
import ListCard from "../../../../components/cards/ListCard/ListCard";
import InfoCard from "../../../../components/cards/InfoCard/InfoCard";
import SwitchInfoCard from "../../../../components/cards/SwitchInfoCard/SwitchInfoCard";
import LocationMapCard from "../../../../components/cards/LocationMapCard/LocationMapCard";
import CircularGauge from "../../../../components/charts/CircularGauge/CircularGauge";
import LaunchStatusBadge from "../../../../components/SpaceLaunches/LaunchStatusBadge/LaunchStatusBadge";
import NextLaunchCountdown from "../../../../components/SpaceLaunches/NextLaunchCountdown/NextLaunchCountdown";
import LaunchWindowChart from "../../../../components/SpaceLaunches/LaunchWindowChart/LaunchWindowChart";
import { launchDetailsScreenStyles } from "./LaunchDetailsScreen.styles";
import SectionHeader from "../../../../components/layout/SectionHeader/SectionHeader";

// Rappel de lancement : choix unique parmi ces 3 délais (pas de multi-sélection, voir le plan) —
// sélectionner un badge annule le rappel précédemment programmé pour ce lancement.
const FOLLOW_TIMINGS: { minutes: number; labelKey: "timing24h" | "timing1h" | "timing10min" }[] = [
  { minutes: 24 * 60, labelKey: "timing24h" },
  { minutes: 60, labelKey: "timing1h" },
  { minutes: 10, labelKey: "timing10min" },
];
const DEFAULT_FOLLOW_OFFSET_MINUTES = 60;

const LaunchDetailsScreen = () => {
  const launchId = useLocalSearchParams().id as string;
  const { t } = useTranslation("tools/spaceLaunches");
  const { getLaunchById } = useSpaceLaunches();
  const launch = getLaunchById(launchId);
  const scheduledNotifications = useUserDataStore((state) => state.scheduledNotifications);
  const setScheduledNotification = useUserDataStore((state) => state.setScheduledNotification);
  const clearScheduledNotification = useUserDataStore((state) => state.clearScheduledNotification);

  // Pas de route /:id côté API : si l'id n'est plus dans les 30 prochains lancements (lien ouvert
  // après coup, ou données rafraîchies), on revient à la liste plutôt que d'afficher un écran vide.
  useEffect(() => {
    if (!launch) {
      router.replace("/tools/space-launches");
    }
  }, [launch]);

  if (!launch) {
    return null;
  }

  const probability = getLaunchProbability(launch.probability);
  const precisionName = launch.net_precision?.name;
  const imageUrl = getLaunchImageUrl(launch.image);

  const followKey = `launch:${launch.id}`;
  const followEntry = scheduledNotifications[followKey];
  const isFollowing = !!followEntry;

  const scheduleFollowReminder = async (minutes: number) => {
    if (followEntry) {
      await cancelLocalNotification(followEntry.notificationId);
    }

    const timingLabel = t(`details.follow.${FOLLOW_TIMINGS.find((timing) => timing.minutes === minutes)?.labelKey ?? "timing1h"}`);
    const notificationId = await scheduleLocalNotification({
      title: t("details.follow.notification.title", { missionName: launch.name }),
      body: t("details.follow.notification.body", {
        timing: timingLabel,
        missionName: launch.name,
        providerName: launch.launch_service_provider.name,
      }),
      date: dayjs(launch.net).subtract(minutes, "minute").toDate(),
      data: { launchId: launch.id },
    });

    if (notificationId) {
      setScheduledNotification(followKey, { notificationId, offsetMinutes: minutes });
    }
  };

  const handleToggleFollow = async () => {
    if (isFollowing) {
      await cancelLocalNotification(followEntry.notificationId);
      clearScheduledNotification(followKey);
      return;
    }
    await scheduleFollowReminder(DEFAULT_FOLLOW_OFFSET_MINUTES);
  };

  const handleSelectFollowTiming = async (minutes: number) => {
    if (followEntry?.offsetMinutes === minutes) {
      await cancelLocalNotification(followEntry.notificationId);
      clearScheduledNotification(followKey);
      return;
    }
    await scheduleFollowReminder(minutes);
  };

  return (
    <View style={globalStyles.screen}>
      <ScrollHeader
        title={launch.name}
        subtitle={`${launch.launch_service_provider.name} · ${launch.rocket.configuration.full_name}`}
        image={imageUrl ? { uri: imageUrl } : require("../../../../../assets/images/placeholders/no-picture.png")}
      >
        <View style={[globalStyles.screen.content, { backgroundColor: "transparent" }]}>
          <View style={launchDetailsScreenStyles.statusRow}>
            <LaunchStatusBadge status={launch.status} />
            {launch.webcast_live && (
              <Badge text={t("details.webcastPlanned")} icon={Video} backgroundColor={app_colors.accent.light} foregroundColor={app_colors.primary.main} />
            )}
          </View>

          <NextLaunchCountdown launch={launch} />

          {!isTerminalLaunchStatus(launch.status.abbrev) && (
            <View style={launchDetailsScreenStyles.section}>
              <SwitchInfoCard
                title={t("details.follow.title")}
                description={t("details.follow.subtitle")}
                variant="light"
                icon={Bell}
                isEnabled={isFollowing}
                onToggle={handleToggleFollow}
              />
              {isFollowing && (
                <View style={launchDetailsScreenStyles.followTimings}>
                  {FOLLOW_TIMINGS.map((timing) => {
                    const active = followEntry?.offsetMinutes === timing.minutes;
                    return (
                      <Badge
                        key={timing.minutes}
                        text={t(`details.follow.${timing.labelKey}`)}
                        action={() => handleSelectFollowTiming(timing.minutes)}
                        active={active}
                        backgroundColor={active ? app_colors.accent.main : app_colors.white}
                        foregroundColor={active ? app_colors.white : app_colors.primary.main}
                        borderColor={active ? undefined : app_colors.primary.light}
                      />
                    );
                  })}
                </View>
              )}
            </View>
          )}

          <View style={launchDetailsScreenStyles.section}>
            <SectionHeader title={t("details.launchWindow.title")} />
            <LaunchWindowChart
              net={launch.net}
              windowStart={launch.window_start}
              windowEnd={launch.window_end}
              precisionName={precisionName}
            />
          </View>

          {probability != null && (
            <View style={launchDetailsScreenStyles.probabilityCard}>
              <CircularGauge value={probability} progressColor={app_colors.primary.main} trackColor={withOpacity(app_colors.primary.main, 0.15)} size={70}>
                <Text style={launchDetailsScreenStyles.probabilityCard.value}>{probability}%</Text>
              </CircularGauge>
              <View style={launchDetailsScreenStyles.probabilityCard.text}>
                <Text style={launchDetailsScreenStyles.probabilityCard.text.title}>{t("details.probability.title")}</Text>
                <Text style={launchDetailsScreenStyles.probabilityCard.text.description}>
                  {launch.weather_concerns || t("details.probability.noConcerns")}
                </Text>
              </View>
            </View>
          )}

          {launch.mission && (
            <View style={launchDetailsScreenStyles.missionCard}>
              <Text style={globalStyles.categoryTitle}>{t("details.mission.title")}</Text>
              {/* mission.type / mission.orbit.name viennent tels quels de LL2 (ex: "LEO", "Communications") :
                  pas de dictionnaire de traduction exhaustif disponible, affichés bruts. */}
              <View style={launchDetailsScreenStyles.missionCard.tags}>
                {launch.mission.type && (
                  <Badge text={launch.mission.type} backgroundColor={app_colors.accent.light} foregroundColor={app_colors.primary.main} />
                )}
                {launch.mission.orbit?.name && (
                  <Badge text={launch.mission.orbit.name} backgroundColor={app_colors.accent.light} foregroundColor={app_colors.primary.main} />
                )}
              </View>
              <Text style={launchDetailsScreenStyles.missionCard.description}>
                {launch.mission.description || t("details.mission.noDescription")}
              </Text>
            </View>
          )}

          <View style={launchDetailsScreenStyles.section}>
            <SectionHeader title={t("details.rocket.title")} />
            <View style={launchDetailsScreenStyles.rocketRow}>
              <RocketCard launch={launch} />
              <AgencyCard launch={launch} />
            </View>
          </View>

          <View style={launchDetailsScreenStyles.section}>
            <SectionHeader title={t("details.pad.title")} />
            {launch.pad.id != null && (
              <InfoCard
                variant="light"
                icon={MapPin}
                title={launch.pad.name}
                description={launch.pad.location?.name ?? t("details.pad.noLocation")}
                internalLink={`/tools/space-launches/pad/${launch.pad.id}`}
              />
            )}
            {launch.pad.latitude != null && launch.pad.longitude != null ? (
              <LocationMapCard latitude={launch.pad.latitude} longitude={launch.pad.longitude} terrain="satellite" type="view" />
            ) : (
              <ListCard items={[{ title: launch.pad.name, value: launch.pad.location?.name ?? t("details.pad.noLocation") }]} />
            )}
          </View>
        </View>
      </ScrollHeader>
    </View>
  );
}

// Carte lanceur de la section "Le lanceur" : lien vers la fiche dédiée uniquement si
// rocket.configuration.id est présent (pas garanti par la doc pour l'objet embarqué, voir
// RocketConfiguration dans Launch.ts) — sinon la carte reste affichée mais non cliquable.
const RocketCard = ({ launch }: { launch: Launch }) => {
  const { t } = useTranslation("tools/spaceLaunches");
  const { formatDate } = useAppUnits();
  const launcherId = launch.rocket.configuration.id;

  const content = (
    <>
      <View>
        <Text style={launchDetailsScreenStyles.rocketCard.name}>{launch.rocket.configuration.name}</Text>
        <Text style={launchDetailsScreenStyles.rocketCard.subtitle}>
          {launch.rocket.configuration.variant
            ? t("details.rocket.variant", { variant: launch.rocket.configuration.variant })
            : launch.rocket.configuration.full_name}
        </Text>
      </View>

      <View style={launchDetailsScreenStyles.rocketCard.footer}>
        {/* orbital_launch_attempt_count_year compte tous les lancements orbitaux (toutes agences
            confondues), pas seulement ceux de ce lanceur — pas de compteur par fusée côté API, on
            affiche donc ce repère-là plutôt qu'un chiffre inventé. */}
        {launch.orbital_launch_attempt_count_year != null && (
          <Text style={launchDetailsScreenStyles.rocketCard.highlight}>
            {t("details.rocket.orbitalRank", {
              rank: launch.orbital_launch_attempt_count_year,
              year: formatDate(launch.net).format("YYYY"),
            })}
          </Text>
        )}
        {launcherId != null && <Text style={launchDetailsScreenStyles.rocketCard.link}>{t("details.rocket.viewLauncher")}</Text>}
      </View>
    </>
  );

  if (launcherId == null) {
    return <View style={launchDetailsScreenStyles.rocketCard}>{content}</View>;
  }

  return (
    <TouchableOpacity style={launchDetailsScreenStyles.rocketCard} onPress={() => router.push(`/tools/space-launches/launcher/${launcherId}`)}>
      {content}
    </TouchableOpacity>
  );
}

// Carte agence de la section "Le lanceur" : hooks propres (logo), d'où un composant séparé plutôt
// qu'inliné dans LaunchDetailsScreen (qui a déjà un retour anticipé avant ce point du rendu).
const AgencyCard = ({ launch }: { launch: Launch }) => {
  const { t } = useTranslation("tools/spaceLaunches");
  const logoUrl = useAgencyLogo(launch.launch_service_provider.id);
  // Repli si l'agence n'a pas de logo (ou le temps qu'il arrive) : `abbrev` est déjà un code court
  // (ex: "SpaceX" -> "SX"), pas besoin d'un vrai calcul d'initiales.
  const providerInitials = launch.launch_service_provider.abbrev.slice(0, 2).toUpperCase();

  return (
    <TouchableOpacity
      style={launchDetailsScreenStyles.agencyCard}
      onPress={() => router.push(`/tools/space-launches/agency/${launch.launch_service_provider.id}`)}
    >
      <View style={launchDetailsScreenStyles.agencyCard.avatar}>
        {logoUrl ? (
          <Image source={{ uri: logoUrl }} style={launchDetailsScreenStyles.agencyCard.avatar.logo} resizeMode="cover" />
        ) : (
          <Text style={launchDetailsScreenStyles.agencyCard.avatar.text}>{providerInitials}</Text>
        )}
      </View>

      <View>
        <Text style={launchDetailsScreenStyles.agencyCard.name}>{launch.launch_service_provider.name}</Text>
        <Text style={launchDetailsScreenStyles.agencyCard.subtitle}>
          {launch.launch_service_provider.type?.name ?? launch.launch_service_provider.abbrev}
        </Text>
      </View>

      <Text style={launchDetailsScreenStyles.agencyCard.link}>{t("details.agency.viewAgency")}</Text>
    </TouchableOpacity>
  );
}

export default LaunchDetailsScreen;
