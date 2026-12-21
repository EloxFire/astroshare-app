import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Rocket } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import { getUpcomingLaunches } from "../../../../../helpers/api/launches/launches";
import { isTerminalLaunchStatus } from "../../../../../helpers/spaceLaunches/launchStatus";
import { getLaunchImageUrl } from "../../../../../helpers/spaceLaunches/launchImage";
import { useCountdown } from "../../../../../hooks/useCountdown";
import type { Launch } from "../../../../../types/spaceLaunches/Launch";
import { nextLaunchWidgetStyles as styles } from "./NextLaunchWidget.styles";

// /launches/upcoming exclut déjà les lancements à l'issue connue, mais on filtre quand même par
// défense (même garde qu'ailleurs, voir isTerminalLaunchStatus) avant de prendre le premier élément
// de la liste — pas de route /:id pour les lancements, la liste est déjà triée chronologiquement.
const NextLaunchWidget = () => {
  const { t } = useTranslation("home/widgets");
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      getUpcomingLaunches().then((launches) => {
        if (cancelled) return;
        setLaunch(launches?.find((item) => !isTerminalLaunchStatus(item.status.abbrev)) ?? null);
        setLoaded(true);
      });

      return () => {
        cancelled = true;
      };
    }, [])
  );

  // paused=true tant qu'aucun lancement n'est chargé : la cible (epoch) est alors sans importance.
  const countdown = useCountdown(new Date(launch?.net ?? 0), !launch);
  const imageUrl = launch ? getLaunchImageUrl(launch.image) : null;
  const onImage = imageUrl !== null;

  // Même traitement "vivant" que NextLaunchCountdown : un petit coup d'oeil sur le chiffre des
  // secondes à chaque tick, plutôt qu'un texte qui se contente de changer de valeur.
  const secondsPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!launch) return;
    secondsPulse.setValue(1.2);
    Animated.timing(secondsPulse, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, [countdown.seconds, launch]);

  return (
    <WidgetCard
      title={t("nextLaunch.title")}
      icon={Rocket}
      onPress={() => router.push("/tools/space-launches", { withAnchor: true })}
      backgroundImage={imageUrl ? { uri: imageUrl } : undefined}
    >
      <View style={styles.body}>
        <View style={styles.topRow}>
          
        </View>

        <View style={styles.bottomRow}>
          {loaded && launch ? (
            <View style={{ flex: 1 }}>
              <Text style={[styles.provider, onImage && styles.mutedTextOnImage]} numberOfLines={1}>
                {launch.launch_service_provider.name}
              </Text>
              <Text style={[styles.name, onImage && styles.textOnImage]} numberOfLines={1}>
                {launch.mission?.name ?? launch.name}
              </Text>
            </View>
          ) : (
            <Text style={styles.empty}>{t(loaded ? "nextLaunch.none" : "nextLaunch.loading")}</Text>
          )}

          {loaded && launch && (
            <View style={styles.countdownRow}>
              <Text style={[styles.countdown, onImage && styles.textOnImage]} numberOfLines={1}>
                {t("nextLaunch.daysBefore", { days: countdown.days })} | {String(countdown.hours).padStart(2, "0")}:
                {String(countdown.minutes).padStart(2, "0")}:
              </Text>
              <Animated.Text
                style={[styles.countdown, onImage && styles.textOnImage, { transform: [{ scale: secondsPulse }] }]}
                numberOfLines={1}
              >
                {String(countdown.seconds).padStart(2, "0")}
              </Animated.Text>
            </View>
          )}
        </View>
      </View>
    </WidgetCard>
  );
};

export default NextLaunchWidget;
