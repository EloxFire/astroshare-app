import { useCallback, useMemo, useState } from "react"
import { ScrollView, Text, TouchableOpacity, View } from "react-native"
import { useTranslation } from "react-i18next"
import { router, useFocusEffect } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { globalStyles } from "../../../../helpers/globalStyles"
import { ScreenHeader } from "../../../../components/layout/ScreenHeader/ScreenHeader"
import SectionHeader from "../../../../components/layout/SectionHeader/SectionHeader"
import ValueCard from "../../../../components/cards/ValueCard/ValueCard"
import TabSwitch from "../../../../components/inputs/TabSwitch/TabSwitch"
import { ChevronRight, Plus } from "lucide-react-native"
import { app_colors } from "../../../../helpers/variables"
import { useUserDataStore } from "../../../../store/userData.store"
import { useAppUnits } from "../../../../hooks/useAppUnits"
import { formatCompactDuration, formatLocaleNumber } from "../../../../helpers/format"
import { getAverageGrade, getObservedObjects, getSessionMinutes } from "../../../../helpers/journal/sessions"
import {
  getCategoryBreakdown,
  getLocationRankings,
  getMostActiveMonths,
  getObjectsPerMonth,
  getSessionEventCounts,
  getSessionsPerMonth,
  getSetupUsage,
  getTopObjects,
  joinWithAnd,
} from "../../../../helpers/journal/statistics"
import BarChart from "../../../../components/charts/BarChart/BarChart"
import RadarChart from "../../../../components/charts/RadarChart/RadarChart"
import { statisticsScreenStyles as styles } from "./Statistics.styles"

const FAVORITE_DIMENSIONS = ["observedCount", "photographedCount", "sketchedCount"] as const
const FAVORITE_TAB_LABEL_KEYS = { observedCount: "observed", photographedCount: "photographed", sketchedCount: "sketched" } as const
// Ordre fixe des 6 catégories du catalogue (voir CatalogObjectCategory) : toujours les mêmes axes
// sur le radar, même à 0, pour une figure comparable d'une période à l'autre.
const CATEGORY_ORDER = ["galaxy", "cluster", "nebula", "star", "solar_system", "other"] as const

const Statistics = () => {
  const { t, i18n } = useTranslation("tools/journal/statistics")
  const { formatDate } = useAppUnits()

  const sessions = useUserDataStore((state) => state.statistics.astronomySessions)
  const objectsObserved = useUserDataStore((state) => state.statistics.objectsObserved)

  const monthLetter = (monthIndex: number) => formatDate(new Date(2000, monthIndex, 1)).format("MMM")[0].toUpperCase()
  const monthName = (monthIndex: number) => formatDate(new Date(2000, monthIndex, 1)).format("MMMM")

  const currentYear = new Date().getFullYear()
  const [period, setPeriod] = useState<"year" | "all">("year")
  const [favoriteTab, setFavoriteTab] = useState(0)

  const periodSessions = useMemo(
    () => (period === "year" ? sessions.filter((session) => new Date(session.startTime).getFullYear() === currentYear) : sessions),
    [sessions, period, currentYear]
  )

  const totalMinutes = useMemo(() => periodSessions.reduce((acc, session) => acc + getSessionMinutes(session), 0), [periodSessions])
  const monthCounts = useMemo(() => getSessionsPerMonth(periodSessions), [periodSessions])
  const mostActiveMonths = useMemo(() => getMostActiveMonths(monthCounts), [monthCounts])
  const objectMonthCounts = useMemo(
    () => getObjectsPerMonth(periodSessions, objectsObserved, period === "year" ? currentYear : null),
    [periodSessions, objectsObserved, period, currentYear]
  )
  const mostActiveObjectMonths = useMemo(() => getMostActiveMonths(objectMonthCounts), [objectMonthCounts])
  const grades = {
    seeing: useMemo(() => getAverageGrade(periodSessions, "seeing"), [periodSessions]),
    transparency: useMemo(() => getAverageGrade(periodSessions, "transparency"), [periodSessions]),
    darkness: useMemo(() => getAverageGrade(periodSessions, "darkness"), [periodSessions]),
  }
  const locations = useMemo(() => getLocationRankings(periodSessions, t("tools/journal:sessionsSummary.unknownLocation")), [periodSessions, t])
  const setups = useMemo(() => getSetupUsage(periodSessions), [periodSessions])
  const events = useMemo(() => getSessionEventCounts(periodSessions), [periodSessions])

  // "Vos objets" et "Par type d'objet" (totaux + catalogue Messier + radar des catégories) restent
  // sur TOUTE la durée, pas la période choisie, pour afficher un vrai cumul plutôt qu'un sous-
  // ensemble arbitraire. Le classement "objets favoris", lui, respecte la période : sessions ET
  // compteurs rapides y sont tous les deux scopés sur l'année choisie (via les timestamps
  // individuels de chaque compteur, voir getObservedObjects) — un objet seulement suivi depuis sa
  // fiche, jamais ajouté à une session, y apparaît donc bien aussi.
  const observedAllTime = useMemo(() => getObservedObjects(sessions, objectsObserved), [sessions, objectsObserved])
  const observedThisPeriod = useMemo(
    () => getObservedObjects(periodSessions, objectsObserved, period === "year" ? currentYear : null),
    [periodSessions, objectsObserved, period, currentYear]
  )

  const messierObservedCount = useMemo(
    () => Array.from(observedAllTime.values()).filter((entry) => /^M\s?\d/.test(entry.primary)).length,
    [observedAllTime]
  )
  const objectTotals = useMemo(() => {
    const entries = Array.from(observedAllTime.values())
    return {
      observed: entries.filter((entry) => entry.observedCount > 0).length,
      photographed: entries.filter((entry) => entry.photographedCount > 0).length,
      sketched: entries.filter((entry) => entry.sketchedCount > 0).length,
    }
  }, [observedAllTime])

  const topObjects = useMemo(
    () => getTopObjects(observedThisPeriod, FAVORITE_DIMENSIONS[favoriteTab]),
    [observedThisPeriod, favoriteTab]
  )
  // Rang "sportif" (1, 1, 3...) plutôt que la position dans la liste (1, 2, 3...) : deux objets à
  // égalité sur le compteur affiché doivent apparaître au même rang, pas l'un devant l'autre comme
  // si l'ordre entre eux avait un sens.
  const topObjectRanks = useMemo(() => {
    const dimension = FAVORITE_DIMENSIONS[favoriteTab]
    let rank = 0
    let previousValue: number | null = null
    return topObjects.map((object, index) => {
      if (previousValue === null || object[dimension] !== previousValue) rank = index + 1
      previousValue = object[dimension]
      return rank
    })
  }, [topObjects, favoriteTab])
  const categoryBreakdown = useMemo(() => getCategoryBreakdown(observedAllTime), [observedAllTime])
  const categoryRadarData = useMemo(
    () => CATEGORY_ORDER.map((category) => ({
      label: t(`tools/journal/sessions/add:observedObjects.categories.${category}`, { defaultValue: category }),
      value: categoryBreakdown.find((entry) => entry.category === category)?.distinctCount ?? 0,
    })),
    [categoryBreakdown, t]
  )

  useFocusEffect(useCallback(() => { StatusBar.setStyle("dark") }, []))

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("title")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>
          <View style={styles.periodTabs}>
            <TabSwitch
              activeTab={period === "year" ? 0 : 1}
              onTabPress={(index) => setPeriod(index === 0 ? "year" : "all")}
              tabs={[{ text: currentYear.toString() }, { text: t("periods.allTime") }]}
            />
          </View>


          <View style={styles.section}>
            <SectionHeader title={t("sessions.title")} />
            <View style={styles.statsRow}>
              <ValueCard reverse square title={t("stats.sessions")} value={periodSessions.length.toString()} />
              <ValueCard
                reverse square title={t("stats.totalHours")} value={formatCompactDuration(totalMinutes)}
                containerStyle={{ backgroundColor: app_colors.accent.light }}
              />
              <ValueCard
                reverse square title={t("stats.hoursPerSession")}
                value={formatCompactDuration(periodSessions.length > 0 ? totalMinutes / periodSessions.length : 0)}
                containerStyle={{ backgroundColor: app_colors.yellow.light }}
              />
            </View>
            <View style={styles.barChartCard}>
              <BarChart
                title={t("sessions.monthlyChart.title")}
                data={monthCounts.map((count, monthIndex) => ({
                  label: monthLetter(monthIndex),
                  value: count,
                  highlighted: mostActiveMonths?.monthIndices.includes(monthIndex) ?? false,
                }))}
              />
              <Text style={styles.barChartCard.caption}>
                {mostActiveMonths
                  ? t("sessions.monthlyChart.mostActive", { count: mostActiveMonths.count, months: joinWithAnd(mostActiveMonths.monthIndices.map(monthName), t("sessions.monthlyChart.and")) })
                  : t("sessions.monthlyChart.none")}
              </Text>
            </View>

            <View style={styles.skyCard}>
              {(["seeing", "transparency", "darkness"] as const).map((grade) => (
                <View key={grade}>
                  <View style={styles.skyCard.grade.header}>
                    <Text style={styles.skyCard.grade.header.label}>{t(`sessions.averageSkyChart.${grade}`)}</Text>
                    <Text style={styles.skyCard.grade.header.value}>
                      {grades[grade] != null ? formatLocaleNumber(grades[grade] as number, i18n.language, 1) : "--"}
                    </Text>
                  </View>
                  <View style={styles.skyCard.grade.bar}>
                    <View style={[styles.skyCard.grade.bar.fill, { width: `${((grades[grade] ?? 0) / 5) * 100}%` }]} />
                  </View>
                </View>
              ))}
            </View>
            
          </View>

          <View style={styles.section}>
            <SectionHeader title={t("objects.title")} />
            <View style={styles.barChartCard}>
              <BarChart
                title={t("objects.monthlyChart.title")}
                data={objectMonthCounts.map((count, monthIndex) => ({
                  label: monthLetter(monthIndex),
                  value: count,
                  highlighted: mostActiveObjectMonths?.monthIndices.includes(monthIndex) ?? false,
                }))}
              />
              <Text style={styles.barChartCard.caption}>
                {mostActiveObjectMonths
                  ? t("objects.monthlyChart.mostActive", { count: mostActiveObjectMonths.count, months: joinWithAnd(mostActiveObjectMonths.monthIndices.map(monthName), t("objects.monthlyChart.and")) })
                  : t("objects.monthlyChart.none")}
              </Text>
            </View>

            <View style={styles.objectsCard}>
              <Text style={styles.objectsCard.label}>{t("objects.summaryCard.title")}</Text>
              <View style={styles.objectsCard.stats}>
                <View style={styles.objectsCard.stats.stat}>
                  <Text style={styles.objectsCard.stats.stat.value}>{objectTotals.observed}</Text>
                  <Text style={styles.objectsCard.stats.stat.caption}>{t("objects.summaryCard.observed")}</Text>
                </View>
                <View style={styles.objectsCard.stats.stat}>
                  <Text style={styles.objectsCard.stats.stat.value}>{objectTotals.photographed}</Text>
                  <Text style={styles.objectsCard.stats.stat.caption}>{t("objects.summaryCard.photographed")}</Text>
                </View>
                <View style={styles.objectsCard.stats.stat}>
                  <Text style={styles.objectsCard.stats.stat.value}>{objectTotals.sketched}</Text>
                  <Text style={styles.objectsCard.stats.stat.caption}>{t("objects.summaryCard.sketched")}</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.objectsCard.messier} onPress={() => router.push("/tools/journal/messier")}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={styles.objectsCard.messier.title}>{t("objects.summaryCard.messierCatalog")}</Text>
                    <Text style={styles.objectsCard.messier.count}>{messierObservedCount} / 110</Text>
                  </View>
                  <View style={styles.objectsCard.messier.bar}>
                    <View style={[styles.objectsCard.messier.bar.fill, { width: `${(messierObservedCount / 110) * 100}%` }]} />
                  </View>
                </View>
                <ChevronRight size={18} color={app_colors.white} style={{ marginLeft: 10 }} />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.section}>
            <SectionHeader title={t("favorites.title")} />
            <View style={styles.favoritesTabs}>
              <TabSwitch
                activeTab={favoriteTab}
                onTabPress={setFavoriteTab}
                tabs={FAVORITE_DIMENSIONS.map((dimension) => ({ text: t(`favorites.tabs.${FAVORITE_TAB_LABEL_KEYS[dimension]}`) }))}
              />
            </View>
            {topObjects.length === 0 ? (
              <Text style={styles.emptyText}>{t("favorites.empty")}</Text>
            ) : (
              <View style={styles.rankList}>
                {topObjects.map((object, index) => (
                  <View key={object.id} style={styles.rankRow}>
                    <View style={styles.rankRow.rank}>
                      <Text style={styles.rankRow.rank.text}>{topObjectRanks[index]}</Text>
                    </View>
                    <View style={styles.rankRow.texts}>
                      <Text style={styles.rankRow.texts.title} numberOfLines={1}>
                        {object.primary === object.name ? object.name : `${object.primary} · ${object.name}`}
                      </Text>
                      <Text style={styles.rankRow.texts.subtitle}>
                        {t(`tools/journal/sessions/add:observedObjects.categories.${object.category}`, { defaultValue: object.category })}
                      </Text>
                    </View>
                    <View style={styles.rankRow.badge}>
                      <Text style={styles.rankRow.badge.text}>× {object[FAVORITE_DIMENSIONS[favoriteTab]]}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.radarCard}>
              <RadarChart data={categoryRadarData} />
            </View>
            <View style={styles.categoryGrid}>
              {categoryBreakdown.map((category) => (
                <View key={category.category} style={styles.categoryGrid.tile}>
                  <Text style={styles.categoryGrid.tile.value}>{category.distinctCount}</Text>
                  <Text style={styles.categoryGrid.tile.label}>
                    {t(`tools/journal/sessions/add:observedObjects.categories.${category.category}`, { defaultValue: category.category })}
                  </Text>
                  <Text style={styles.categoryGrid.tile.caption}>{t("categories.observations", { count: category.totalObservations })}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader title={t("places.title")} button={{
              label: t("places.add"), onPress: () => router.push("/settings/observatories/addNewObservatory"), icon: Plus
            }} />
            {locations.length === 0 ? (
              <Text style={styles.emptyText}>{t("places.none")}</Text>
            ) : (
              <View style={styles.rankList}>
                {locations.map((place, index) => (
                  <View key={place.key} style={styles.rankRow}>
                    <View style={styles.rankRow.rank}>
                      <Text style={styles.rankRow.rank.text}>{index + 1}</Text>
                    </View>
                    <View style={styles.rankRow.texts}>
                      <Text style={styles.rankRow.texts.title} numberOfLines={1}>{place.name}</Text>
                      <Text style={styles.rankRow.texts.subtitle}>
                        {formatCompactDuration(place.totalMinutes)}
                        {place.averageGrade != null ? ` · ${t("places.averageSky", { grade: formatLocaleNumber(place.averageGrade, i18n.language, 1) })}` : ""}
                      </Text>
                    </View>
                    <View style={styles.rankRow.badge}>
                      <Text style={styles.rankRow.badge.text}>{place.sessionCount}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader title={t("setups.title")} button={{
              label: t("setups.add"), onPress: () => router.push("/tools/journal/gear"), icon: Plus
            }} />
            {setups.length === 0 ? (
              <Text style={styles.emptyText}>{t("setups.none")}</Text>
            ) : (
              <View style={styles.setupsGrid}>
                {setups.map((setup) => (
                  <View key={setup.id} style={styles.setupsGrid.tile}>
                    <Text style={styles.setupsGrid.tile.value}>{setup.sessionCount}</Text>
                    <Text style={styles.setupsGrid.tile.label} numberOfLines={1}>{setup.name}</Text>
                    <Text style={styles.setupsGrid.tile.caption}>{t("setups.sessions", { count: setup.sessionCount })} · {formatCompactDuration(setup.totalMinutes)}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader title={t("events.title")} />
            <View style={styles.eventsGrid}>
              {([
                { key: "photos" as const, value: events.photos },
                { key: "drawings" as const, value: events.drawings },
                { key: "meteors" as const, value: events.meteors },
                { key: "comets" as const, value: events.comets },
                { key: "occultations" as const, value: events.occultations },
                { key: "eclipses" as const, value: events.eclipses },
                { key: "transits" as const, value: events.transits },
              ]).map((event) => {
                const locked = event.value === 0
                return (
                  <View key={event.key} style={[styles.eventsGrid.tile, locked && styles.eventsGrid.tile.locked]}>
                    <Text style={[styles.eventsGrid.tile.value, locked && styles.eventsGrid.tile.value.locked]}>{event.value}</Text>
                    <Text style={[styles.eventsGrid.tile.label, locked && styles.eventsGrid.tile.label.locked]}>{t(`events.${event.key}`)}</Text>
                  </View>
                )
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

export default Statistics
