import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { getJulianDate, type GeographicCoordinate } from "@observerly/astrometry";
import { globalStyles } from "../../../helpers/globalStyles";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import ValueCard from "../../../components/cards/ValueCard/ValueCard";
import { useLocation } from "../../../context/LocationContext";
import { useUserDataStore } from "../../../store/userData.store";
import { app_colors } from "../../../helpers/variables";
import { formatLocaleNumber, formatUtcOffsetLabel, formatCompactDuration } from "../../../helpers/format";
import type { FormatDate } from "../../../hooks/useAppUnits";
import { getAstronomicalNightWindow } from "../../../helpers/astrometry/night/nightWindow";
import { dayjsInTimezone } from "../../../helpers/timezones";
import { getMeridianHighlights, getNormalizedLocalSiderealTimeHours, type MeridianHighlight } from "../../../helpers/clocks/siderealClock";
import SiderealClockCard from "./components/SiderealClockCard";
import ClockStatCard from "./components/ClockStatCard";
import WorldClockRow from "./components/WorldClockRow";
import AddWorldClockModal from "./components/AddWorldClockModal";
import { clocksScreenStyles as styles } from "./ClocksScreen.styles";
import SectionHeader from "../../../components/layout/SectionHeader/SectionHeader";

// Rafraîchit "quels objets passent au méridien" à ce rythme plutôt qu'à chaque frame/seconde : ça ne
// change de toute façon pas de façon perceptible d'une seconde à l'autre, et évite une requête
// catalogue en continu.
const MERIDIAN_REFRESH_MS = 10 * 60 * 1000;

const ClocksScreen = () => {
  const { t, i18n } = useTranslation("tools/clocks");
  const { location } = useLocation();
  const units = useUserDataStore((state) => state.units);
  const worldClocks = useUserDataStore((state) => state.worldClocks);
  const removeWorldClock = useUserDataStore((state) => state.removeWorldClock);

  const [now, setNow] = useState(new Date());
  const [meridianHighlights, setMeridianHighlights] = useState<MeridianHighlight[] | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);

  const observer: GeographicCoordinate | null = location
    ? { latitude: location.latitude, longitude: location.longitude, elevation: location.elevation ?? 0 }
    : null;
  // `observer` est un nouvel objet à chaque rendu (voir ci-dessus) : un ref évite de relancer l'effet
  // ci-dessous à chaque frame alors que seules ses VALEURS comptent, pas son identité.
  const observerRef = useRef(observer);
  observerRef.current = observer;

  const lstHours = observer ? getNormalizedLocalSiderealTimeHours(now, observer) : null;

  // Horloge vivante : seconde par seconde, seulement tant que l'écran a le focus — même convention
  // que les positions live de la fiche satellite (voir docs/agents-reference.md). Les objets "au
  // méridien" sont rafraîchis bien moins souvent (MERIDIAN_REFRESH_MS) : un appel catalogue, pas
  // besoin d'une précision à la seconde pour un exemple illustratif.
  useFocusEffect(
    useCallback(() => {
      const clockInterval = setInterval(() => setNow(new Date()), 1000);

      let cancelled = false;
      const refreshMeridianHighlights = () => {
        const currentObserver = observerRef.current;
        if (!currentObserver) return;
        const currentLstHours = getNormalizedLocalSiderealTimeHours(new Date(), currentObserver);
        getMeridianHighlights(currentLstHours).then((result) => {
          if (!cancelled) setMeridianHighlights(result);
        });
      };
      refreshMeridianHighlights();
      const meridianInterval = setInterval(refreshMeridianHighlights, MERIDIAN_REFRESH_MS);

      return () => {
        cancelled = true;
        clearInterval(clockInterval);
        clearInterval(meridianInterval);
      };
    }, [])
  );

  if (!observer) {
    return (
      <View style={globalStyles.screen}>
        <ScreenHeader title={t("title")} main={false} />
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="large" color={app_colors.accent.main} />
        </View>
      </View>
    );
  }

  // "Heure locale" de cet écran : TOUJOURS une vraie heure locale (fuseau de l'appareil, ou fuseau
  // choisi en Réglages), jamais l'heure UTC même si l'utilisateur a réglé l'app entière sur UTC —
  // sinon les cartes UTC et Heure locale afficheraient la même chose, ce qui n'aurait aucun sens ici
  // (contrairement à `useAppUnits().formatDate`, qui respecte ce réglage partout ailleurs dans l'app).
  // `dayjs.tz(date, units.timezone)` retombe silencieusement sur un offset 0 sur Hermes (voir
  // dayjsInTimezone, helpers/timezones.ts) — probablement le cas partout où `useAppUnits().formatDate`
  // est utilisé avec un fuseau explicite (voir docs/agents-reference.md §7).
  const formatLocalDate: FormatDate = (date) => (units.timezone ? dayjsInTimezone(dayjs(date).toDate(), units.timezone) : dayjs(date));
  const localDate = formatLocalDate(now);
  const localOffsetMinutes = localDate.utcOffset();

  const longitudeLabel = `${formatLocaleNumber(Math.abs(observer.longitude), i18n.language, 2)}° ${observer.longitude >= 0 ? "E" : "O"}`;
  const locationLabel = `${location?.name ?? "—"} · ${longitudeLabel}`;

  const nightWindow = getAstronomicalNightWindow(now, observer);
  const nightValue = !nightWindow
    ? t("night.none")
    : nightWindow.isCurrentlyNight
      ? t("night.currentlyNight")
      : t("night.in", { duration: formatCompactDuration(nightWindow.start.getTime() / 60000 - now.getTime() / 60000) });

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("title")} main={false} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={globalStyles.content}>
          <SiderealClockCard lstHours={lstHours ?? 0} locationLabel={locationLabel} highlights={meridianHighlights} />

          <View style={{display: "flex", flexDirection: "column", gap: 10}}>
            <View style={styles.statsRow}>
              <ClockStatCard
                label={t("stats.utc")}
                time={dayjs.utc(now).format("HH:mm:ss")}
                subtitle={dayjs.utc(now).format("ddd D MMM YYYY")}
                backgroundColor={app_colors.yellow.light}
              />
              <ClockStatCard
                label={t("stats.localTime")}
                time={localDate.format("HH:mm:ss")}
                subtitle={formatUtcOffsetLabel(formatLocalDate, now)}
                backgroundColor={app_colors.accent.light}
              />
            </View>

            <View style={styles.statsRow}>
              <ValueCard title={t("stats.julianDate")} value={formatLocaleNumber(getJulianDate(now), i18n.language, 4)} small />
              <ValueCard title={t("stats.nightCountdown")} value={nightValue} small />
            </View>
          </View>

          <View style={{display: "flex", flexDirection: "column", gap: 10, marginTop: 20}}>
            <SectionHeader title={t("worldClocks.title")} />

            <View style={styles.worldClocksList}>
              {worldClocks.length === 0 && <Text style={styles.emptyText}>{t("worldClocks.empty")}</Text>}
              {worldClocks.map((entry) => (
                <WorldClockRow
                  key={entry.id}
                  entry={entry}
                  now={now}
                  userLocalOffsetMinutes={localOffsetMinutes}
                  onRemove={() => removeWorldClock(entry.id)}
                />
              ))}
            </View>
          </View>

          <TouchableOpacity style={styles.addButton} onPress={() => setAddModalVisible(true)}>
            <Text style={styles.addButton.text}>+ {t("worldClocks.add")}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {addModalVisible && <AddWorldClockModal onClose={() => setAddModalVisible(false)} />}
    </View>
  );
};

export default ClocksScreen;
