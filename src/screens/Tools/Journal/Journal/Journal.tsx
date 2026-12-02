import { ScrollView, Text, View } from "react-native"
import { useTranslation } from "react-i18next"
import { globalStyles } from "../../../../helpers/globalStyles"
import { ScreenHeader } from "../../../../components/layout/ScreenHeader/ScreenHeader"
import { router, useFocusEffect } from "expo-router"
import { useCallback, useMemo } from "react"
import { StatusBar } from "expo-status-bar"
import { journalScreenStyles } from "./Journal.styles"
import SectionHeader from "../../../../components/layout/SectionHeader/SectionHeader"
import ValueCard from "../../../../components/cards/ValueCard/ValueCard"
import { Award, ChartColumn, Heart, LayoutGrid, PlusIcon, Telescope } from "lucide-react-native"
import IconButtonCard from "../../../../components/cards/IconButtonCard/IconButtonCard"
import ObservationCard from "../../../../components/cards/ObservationCard/ObservationCard"
import SessionCard from "../../../../components/cards/SessionCard/SessionCard"
import { app_colors } from "../../../../helpers/variables"
import { useUserDataStore } from "../../../../store/userData.store"
import { formatCompactDuration, formatLocaleNumber, formatLocationLabel } from "../../../../helpers/format"
import { useAppUnits } from "../../../../hooks/useAppUnits"
import { AstronomySession } from "../../../../types/statistics/AstronomySession"
import { getAverageGrade, getObjectObservationStats, getSessionMinutes, getVisitedPlacesCount } from "../../../../helpers/journal/sessions"
import { getAchievementStats } from "../../../../helpers/journal/achievementStats"
import { getAchievementSummary } from "../../../../helpers/journal/achievementProgress"
import Button from "../../../../components/buttons/Button/Button"

// Les timestamps d'une session sont en millisecondes (voir AstronomySession), alors que
// formatCompactDuration attend des minutes. formatDuration, lui, attend des secondes : lui passer
// directement l'écart en ms gonflait chaque durée d'un facteur 1000.


const Journal = () => {
  const { t, i18n } = useTranslation("tools/journal")
  // Horaires via useAppUnits plutôt que Date.getHours() : respecte le réglage UTC / fuseau de
  // l'utilisateur, et "HH:mm" garde les zéros (21:05, pas 21:5).
  const { formatDate } = useAppUnits()

  const userSessions = useUserDataStore((state) => state.statistics.astronomySessions)
  const objectsObserved = useUserDataStore((state) => state.statistics.objectsObserved)
  const lastSession = userSessions.length > 0 ? userSessions[userSessions.length - 1] : null
  const favoritesCount = useMemo(
    () => Object.values(objectsObserved).filter((record) => record.favorite).length,
    [objectsObserved]
  )
  const averageSeeing = useMemo(() => getAverageGrade(userSessions, "seeing"), [userSessions])
  const visitedPlacesCount = useMemo(() => getVisitedPlacesCount(userSessions), [userSessions])

  // Dernier objet observé, tous moments confondus : la plus récente des deux sources suivantes.
  // 1. La session la plus récente qui a au moins un objet observé (observedObjects est déjà "dans
  //    l'ordre d'ajout", voir AstronomySession), son dernier objet ajouté. Pas forcément lastSession :
  //    une session plus récente peut n'avoir aucun objet observé (juste des notes/observations libres).
  // 2. Le dernier objet touché directement depuis sa fiche (bouton favori, ou un des compteurs
  //    observation/dessin/photo) sans passer par une session complète — voir ObjectDetailsScreen,
  //    objectsObserved[id].lastObservedAt.
  const lastObservation = useMemo(() => {
    let fromSession: { objectId: string; timestamp: number; details: string } | null = null
    for (let i = userSessions.length - 1; i >= 0; i--) {
      const observedObjects = userSessions[i].observedObjects
      if (observedObjects.length > 0) {
        const session = userSessions[i]
        fromSession = {
          objectId: observedObjects[observedObjects.length - 1].object.id,
          timestamp: session.startTime,
          details: `${formatDate(session.startTime).format("DD MMM")} - ${formatLocationLabel(session.location, t("sessionsSummary.unknownLocation"))}`,
        }
        break
      }
    }

    let fromQuickAction: { objectId: string; timestamp: number } | null = null
    for (const [objectId, record] of Object.entries(objectsObserved)) {
      if (record.lastObservedAt && (!fromQuickAction || record.lastObservedAt > fromQuickAction.timestamp)) {
        fromQuickAction = { objectId, timestamp: record.lastObservedAt }
      }
    }

    if (!fromSession && !fromQuickAction) return null
    if (!fromSession || (fromQuickAction && fromQuickAction.timestamp > fromSession.timestamp)) {
      return { objectId: fromQuickAction!.objectId, details: undefined as string | undefined }
    }
    return { objectId: fromSession.objectId, details: fromSession.details as string | undefined }
  }, [userSessions, objectsObserved, formatDate, t])
  const lastSessionDetails = lastSession
    ? `${formatDate(lastSession.startTime).format("HH:mm")} - ${formatDate(lastSession.endTime).format("HH:mm")} | ${formatCompactDuration(getSessionMinutes(lastSession))}`
    : undefined
  // Somme des minutes exactes, arrondie une seule fois à l'affichage (pas d'erreur d'arrondi cumulée).
  const totalObservedMinutes = userSessions.reduce((acc, session) => acc + getSessionMinutes(session), 0)

  // Objets distincts/Messier/le plus observé : dérivés des sessions (object.primary/.name y sont
  // toujours disponibles), pas de objectsObserved (qui ne garde que des ids, voir
  // ObjectObservationRecord — pas de quoi savoir si un id est "Messier" ou retrouver son nom sans
  // un appel catalogue par id).
  const objectObservationStats = useMemo(() => getObjectObservationStats(userSessions, objectsObserved), [userSessions, objectsObserved])
  const achievementsSummary = useMemo(
    () => getAchievementSummary(getAchievementStats(userSessions, objectsObserved)),
    [userSessions, objectsObserved]
  )

  // Pas de reset au blur : chaque écran fixe déjà sa propre couleur à son propre focus (y compris
  // au retour sur celui-ci). Un reset ici entrerait en course avec l'effet de focus de l'écran
  // suivant — sur stack navigator, le blur de cet écran ne se déclenche qu'après la fin de
  // l'animation de transition, donc après coup il écraserait la couleur déjà posée par le suivant.
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("dark");
    }, [])
  );

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("title")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>

          <View style={journalScreenStyles.sessionsContainer}>
            <SectionHeader
              title={t("sessionsSummary.title")}
            />
            {/* Carte de la dernière session ajoutée, ou repli si l'utilisateur n'en a encore enregistré aucune. */}
            {lastSession ? (
              <SessionCard
                label={t("sessionsSummary.lastSession")}
                date={new Date(lastSession.startTime)}
                // formatLocationLabel plutôt que location.name : pour un observatoire, name n'est que le
                // nom géocodé du lieu (hérité de GpsLocation), le nom choisi par l'utilisateur est display_name.
                title={formatLocationLabel(lastSession.location, t("sessionsSummary.unknownLocation"))}
                details={lastSessionDetails}
                // Une note absente (null : non renseignée dans le formulaire) s'affiche comme 0.
                grades={[
                  { label: t("sessionsSummary.grades.seeing"), value: lastSession.grades.seeing ?? 0 },
                  { label: t("sessionsSummary.grades.transparency"), value: lastSession.grades.transparency ?? 0 },
                  { label: t("sessionsSummary.grades.darkness"), value: lastSession.grades.darkness ?? 0 },
                ]}
                onPress={() => router.push(`/tools/journal/sessions/${lastSession.id}`)}
              />
            ) : (
              <View style={journalScreenStyles.emptyStateCard}>
                <Text style={journalScreenStyles.emptyStateCard.text}>{t("sessionsSummary.noSessions")}</Text>
              </View>
            )}


            <View style={journalScreenStyles.sessionsContainer.stats}>
              <ValueCard reverse title={t("sessionsSummary.stats.sessions")} value={userSessions.length.toString()}/>
              <ValueCard reverse title={t("sessionsSummary.stats.observedHours")} value={formatCompactDuration(totalObservedMinutes)} containerStyle={{backgroundColor: app_colors.yellow.light}}/>
            </View>

            <View style={journalScreenStyles.sessionsContainer.stats}>
              <ValueCard
                reverse
                title={t("sessionsSummary.stats.averageSeeing")}
                value={averageSeeing != null ? `${formatLocaleNumber(averageSeeing, i18n.language, 1)}/5` : "--"}
                containerStyle={{backgroundColor: app_colors.yellow.light}}
              />
              <ValueCard reverse title={t("sessionsSummary.stats.visitedPlaces")} value={visitedPlacesCount.toString()}/>
            </View>

            <Button label={t("sessionsSummary.addSession")} icon={PlusIcon} variant="info" onPress={() => router.push("/tools/journal/sessions/add")} style={{ marginTop: 10 }} />
          </View>


          {/* SECTION DÉDIÉE AUX OBSERVATIONS */}
          <View style={journalScreenStyles.observationsContainer}>
            <SectionHeader
              title={t("observationsSummary.title")}
            />

            <View style={{marginTop: 10}}>
              {
                lastObservation ? (
                  <ObservationCard
                    objectId={lastObservation.objectId}
                    label={t("observationsSummary.lastObservedObject")}
                    details={lastObservation.details}
                    onPress={() => router.push(`/objects/${lastObservation.objectId}`)}
                  />
                ) : (
                  <View style={journalScreenStyles.emptyStateCard}>
                    <Text style={journalScreenStyles.emptyStateCard.text}>{t("observationsSummary.noObservations")}</Text>
                  </View>
                )
              }
            </View>

            <View style={journalScreenStyles.observationsContainer.stats}>
              <ValueCard square reverse title={t("observationsSummary.stats.observedObjects")} value={objectObservationStats.distinctObjectsCount.toString()} valueStyle={{fontSize: 30, color: app_colors.yellow.main}} titleStyle={{color: app_colors.grey}} containerStyle={{backgroundColor: app_colors.primary.main}}/>
              <ValueCard square reverse title={t("observationsSummary.stats.messierObserved")} value={objectObservationStats.messierObservedCount.toString()} valueStyle={{fontSize: 30}}/>
              <ValueCard square reverse title={t("observationsSummary.stats.mostObservedObject")} value={objectObservationStats.mostObservedObject?.primary ?? "--"} valueStyle={{fontSize: 25}} containerStyle={{backgroundColor: app_colors.yellow.light}}/>
            </View>

            <View style={{ marginTop: 10 }}>
              <IconButtonCard
                fill
                icon={Award}
                badgeBackgroundColor={app_colors.yellow.light}
                title={t("observationsSummary.achievementsSummary", { unlocked: achievementsSummary.unlocked, total: achievementsSummary.total })}
                subtitle={t("observationsSummary.viewAllAchievements")}
                onPress={() => router.push("/tools/journal/achievements")}
              />
            </View>

            <View style={journalScreenStyles.observationsContainer.shortcuts}>
              <IconButtonCard
                fill
                icon={ChartColumn}
                title={t("shortcuts.statistics.title")}
                subtitle={t("shortcuts.statistics.subtitle")}
                onPress={() => router.push("/tools/journal/statistics")}
              />
              {/* Nombres factices, comme les autres valeurs de l'écran pour l'instant : à brancher sur le matériel enregistré. */}
              <IconButtonCard
                fill
                icon={Telescope}
                badgeBackgroundColor={app_colors.yellow.light}
                title={t("shortcuts.gear.title")}
                subtitle={`${t("shortcuts.gear.sheets", { count: 8 })} · ${t("shortcuts.gear.setups", { count: 2 })}`}
                onPress={() => router.push("/tools/journal/gear")}
              />
            </View>

            <View style={journalScreenStyles.observationsContainer.shortcuts}>
              <IconButtonCard
                fill
                icon={Heart}
                title={t("shortcuts.favorites.title")}
                subtitle={t("shortcuts.favorites.objects", { count: favoritesCount })}
                onPress={() => router.push("/tools/journal/favorites")}
              />
              <IconButtonCard
                fill
                icon={LayoutGrid}
                badgeBackgroundColor={app_colors.yellow.light}
                title={t("shortcuts.messier.title")}
                subtitle={t("shortcuts.messier.subtitle")}
                onPress={() => router.push("/tools/journal/messier")}
              />
            </View>
          </View>

          {/* SECTION DÉDIÉE AUX SUCCÈS ET BADGES */}
          <View style={journalScreenStyles.recentSessionsList}>
            <SectionHeader
              title={t("recentSessions.title")}
            />

            <View style={journalScreenStyles.recentSessionsList.list}>
              {
                userSessions.length === 0 ? (
                  <View style={journalScreenStyles.emptyStateCard}>
                    <Text style={journalScreenStyles.emptyStateCard.text}>{t("recentSessions.empty")}</Text>
                  </View>
                ) : (
                  userSessions.slice(-3).reverse().map((session) => (
                    <IconButtonCard
                      key={session.id}
                      fill
                      date={new Date(session.startTime)}
                      title={formatLocationLabel(session.location, t("sessionsSummary.unknownLocation"))}
                      subtitle={`${formatCompactDuration(getSessionMinutes(session))} - ${session.setups ? session.setups[0]?.name : t("sessionsSummary.unknownSetup")}`}
                      onPress={() => router.push(`/tools/journal/sessions/${session.id}`)}
                    />
                  ))
                )
              }
            </View>
          </View>
        </View>
      </ScrollView>
      
    </View>
  )
}

export default Journal
