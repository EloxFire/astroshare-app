import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Lock } from "lucide-react-native";
import { app_colors, withOpacity } from "../../../../helpers/variables";
import { globalStyles } from "../../../../helpers/globalStyles";
import { ScreenHeader } from "../../../../components/layout/ScreenHeader/ScreenHeader";
import TabSwitch from "../../../../components/inputs/TabSwitch/TabSwitch";
import CircularGauge from "../../../../components/charts/CircularGauge/CircularGauge";
import AchievementCard from "../../../../components/cards/AchievementCard/AchievementCard";
import CatalogObjectIcon from "../../../../components/CatalogObjectIcon/CatalogObjectIcon";
import { useUserDataStore } from "../../../../store/userData.store";
import { ACHIEVEMENTS, AchievementCategory } from "../../../../helpers/journal/achievements.config";
import { getAchievementStats } from "../../../../helpers/journal/achievementStats";
import { getAchievementProgress } from "../../../../helpers/journal/achievementProgress";
import { achievementsScreenStyles as styles } from "./AchievementsScreen.styles";

const CATEGORIES: AchievementCategory[] = ["messier", "exploration", "solarSystem", "challenges"];

const AchievementsScreen = () => {
  const { t } = useTranslation("tools/journal/achievements");
  const sessions = useUserDataStore((state) => state.statistics.astronomySessions);
  const objectsObserved = useUserDataStore((state) => state.statistics.objectsObserved);
  const [activeTab, setActiveTab] = useState(0);

  const achievements = useMemo(() => {
    const stats = getAchievementStats(sessions, objectsObserved);
    return ACHIEVEMENTS.map((achievement) => ({ ...achievement, ...getAchievementProgress(achievement.condition, stats) }));
  }, [sessions, objectsObserved]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const visibleCategories = activeTab === 0 ? CATEGORIES : [CATEGORIES[activeTab - 1]];

  useFocusEffect(useCallback(() => { StatusBar.setStyle("dark"); }, []));

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader main={false} title={t("title")} subtitle={t("unlocked", { count: unlockedCount, total: achievements.length })} />

      <ScrollView>
        <View style={styles.progressCard}>
          <Text style={styles.progressCard.title}>{t("yourProgress")}</Text>
          <CircularGauge
            value={unlockedCount}
            max={achievements.length}
            size={90}
            strokeWidth={8}
            trackColor={withOpacity(app_colors.white, 0.15)}
            progressColor={app_colors.yellow.main}
          >
            <Text style={styles.progressCard.gaugeNumber}>{unlockedCount}</Text>
            <Text style={styles.progressCard.gaugeCaption}>{t("outOf", { total: achievements.length })}</Text>
          </CircularGauge>
        </View>

        <View style={[globalStyles.content, styles.tabs]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TabSwitch
              fitContent
              activeTab={activeTab}
              onTabPress={setActiveTab}
              tabs={["all", "messier", "exploration", "solarSystem", "challenges"].map((key) => ({ text: t(`tabs.${key}`) }))}
            />
          </ScrollView>

          {visibleCategories.map((category) => {
            const categoryAchievements = achievements.filter((a) => a.category === category);
            const unlockedInCategory = categoryAchievements.filter((a) => a.unlocked).length;

            return (
              <View key={category} style={styles.section}>
                <View style={styles.section.header}>
                  <Text style={styles.section.header.title}>{t(`categories.${category}`)}</Text>
                  <Text style={styles.section.header.count}>{unlockedInCategory} / {categoryAchievements.length}</Text>
                </View>

                {category === "solarSystem" ? (
                  <View style={styles.solarGrid}>
                    {categoryAchievements.map((a) => {
                      const bodyId = a.condition.type === "observed" ? a.condition.id : "";
                      return (
                        <View key={a.id} style={styles.solarGrid.cell}>
                          <View style={[styles.solarGrid.cell.circle, a.unlocked ? styles.solarGrid.cell.circle.unlocked : styles.solarGrid.cell.circle.locked]}>
                            {a.unlocked ? (
                              <CatalogObjectIcon
                                object={{ id: bodyId, kind: "solar_system", category: "solar_system", type: "" }}
                                size={56}
                                contentSize={42}
                                backgroundColor="transparent"
                              />
                            ) : (
                              <Lock size={18} color={styles.solarGrid.cell.label.locked.color} />
                            )}
                          </View>
                          <Text style={[styles.solarGrid.cell.label, !a.unlocked && styles.solarGrid.cell.label.locked]}>{t(a.titleKey)}</Text>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.section.list}>
                    {categoryAchievements.map((a) => (
                      <AchievementCard
                        key={a.id}
                        title={t(a.titleKey)}
                        description={a.descriptionKey ? t(a.descriptionKey) : undefined}
                        current={a.current}
                        target={a.target}
                        unlocked={a.unlocked}
                      />
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

export default AchievementsScreen;
