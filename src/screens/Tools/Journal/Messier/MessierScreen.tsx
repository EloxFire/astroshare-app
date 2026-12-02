import { useCallback, useMemo } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { globalStyles } from "../../../../helpers/globalStyles";
import { ScreenHeader } from "../../../../components/layout/ScreenHeader/ScreenHeader";
import CircularGauge from "../../../../components/charts/CircularGauge/CircularGauge";
import { useUserDataStore } from "../../../../store/userData.store";
import { app_colors, withOpacity } from "../../../../helpers/variables";
import { ACHIEVEMENTS } from "../../../../helpers/journal/achievements.config";
import { getObservedObjects } from "../../../../helpers/journal/sessions";
import { messierScreenStyles as styles } from "./MessierScreen.styles";
import { Check, Lock } from "lucide-react-native";

const MESSIER_COUNT = 110;

const MessierScreen = () => {
  const { t } = useTranslation("tools/journal/messier");
  const sessions = useUserDataStore((state) => state.statistics.astronomySessions);
  const objectsObserved = useUserDataStore((state) => state.statistics.objectsObserved);

  // Numéro Messier -> id catalogue de l'objet observé qui y correspond (sessions + compteurs
  // rapides posés depuis la fiche, voir getObservedObjects).
  const observedByNumber = useMemo(() => {
    const map = new Map<number, string>();
    for (const { id, primary } of getObservedObjects(sessions, objectsObserved).values()) {
      const match = primary.match(/^M\s?(\d+)/);
      if (match) map.set(parseInt(match[1], 10), id);
    }
    return map;
  }, [sessions, objectsObserved]);

  const observedCount = observedByNumber.size;
  // Prochain succès "Messier" (compte cumulé) pas encore débloqué, le plus proche.
  const nextMilestone = ACHIEVEMENTS
    .filter((a) => a.condition.type === "messier" && a.condition.target > observedCount)
    .sort((a, b) => (a.condition as { target: number }).target - (b.condition as { target: number }).target)[0];

  useFocusEffect(useCallback(() => { StatusBar.setStyle("dark"); }, []));

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("title")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>
          <View style={styles.progressCard}>
            <CircularGauge
              value={observedCount}
              max={MESSIER_COUNT}
              size={80}
              strokeWidth={8}
              trackColor={withOpacity(app_colors.white, 0.15)}
              progressColor={app_colors.yellow.main}
            >
              <Text style={styles.progressCard.gaugeNumber}>{observedCount}</Text>
              <Text style={styles.progressCard.gaugeCaption}>{t("outOf")}</Text>
            </CircularGauge>

            <View style={styles.progressCard.texts}>
              <Text style={styles.progressCard.texts.title}>{t("title")}</Text>
              {nextMilestone && (
                <Text style={styles.progressCard.texts.description}>
                  {t("nextMilestone")}{" "}
                  <Text style={styles.progressCard.texts.description.highlight}>
                    {t("nextMilestoneTarget", { count: (nextMilestone.condition as { target: number }).target })}
                  </Text>
                  , {t(`tools/journal/achievements:${nextMilestone.titleKey}`)}.
                </Text>
              )}
            </View>
          </View>

          <View style={styles.grid}>
            {Array.from({ length: MESSIER_COUNT }, (_, index) => index + 1).map((number) => {
              const objectId = observedByNumber.get(number);
              return (
                <TouchableOpacity
                  key={number}
                  style={[styles.cell, !objectId && styles.cell.locked]}
                  onPress={() => objectId && router.push(`/objects/${objectId}`)}
                >
                  <Text style={[styles.cell.text, !objectId && styles.cell.text.locked]}>M{number}</Text>
                  {
                    objectId ? (
                      <Check size={18} color={!objectId ? app_colors.primary.medium : app_colors.primary.main} />
                    ) : (
                      <Lock size={18} color={app_colors.primary.medium}/>
                    )
                  }
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default MessierScreen;
