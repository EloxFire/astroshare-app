import { useEffect, useMemo, useState } from "react";
import { InteractionManager, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router, useLocalSearchParams } from "expo-router";
import { Camera, Eye, Heart, InfoIcon, PenTool, Telescope } from "lucide-react-native";
import { convertEquatorialToHorizontal, earth, getBodyNextRise, getBodyNextSet, getConstellation, getPlanetaryHeliocentricDistance, getPlanetaryPositions } from "@observerly/astrometry";
import type { Constellation } from "@observerly/astrometry";
import { getObjectEquatorialCoordinateResolver } from "../../../helpers/catalog/objectEphemeris";
import { getObservedObjects } from "../../../helpers/journal/sessions";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors, withOpacity } from "../../../helpers/variables";
import { formatLocaleNumber } from "../../../helpers/format";
import { getObjectById } from "../../../helpers/api/catalog/objects";
import CatalogObjectIcon from "../../../components/CatalogObjectIcon/CatalogObjectIcon";
import { getObjectAngularSize } from "../../../helpers/fieldSimulator/objectAngularSize";
import { formatAngularSizeLabel } from "../../../helpers/fieldSimulator/fieldOfView";
import { getAltitudeCurve, findPreviousHorizonCrossing } from "../../../helpers/astrometry/altitude/altitudeCurve";
import { useLocation } from "../../../context/LocationContext";
import { useAppUnits } from "../../../hooks/useAppUnits";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { ImageHeaderScrollView } from "../../../components/layout/ImageHeaderScrollView/ImageHeaderScrollView";
import SectionHeader from "../../../components/layout/SectionHeader/SectionHeader";
import Badge from "../../../components/Badges/Badge/Badge";
import Button from "../../../components/buttons/Button/Button";
import ValueCard from "../../../components/cards/ValueCard/ValueCard";
import ListCard from "../../../components/cards/ListCard/ListCard";
import AltitudeChart from "../../../components/charts/AltitudeChart/AltitudeChart";
import SkyPreview from "../../../components/charts/SkyPreview/SkyPreview";
import { InputWithIcon } from "../../../components/inputs/InputWithIcon/InputWithIcon";
import type { CatalogObjectDetail } from "../../../types/catalog/CatalogObject";
import { objectDetailsScreenStyles } from "./ObjectDetailsScreen.styles";
import InfoCard from "../../../components/cards/InfoCard/InfoCard";
import { getConstellationName } from "../../../helpers/astrometry/constellations/constellationName";
import { getConstellationByAbbreviation } from "../../../helpers/astrometry/constellations/getConstellationByAbbreviation";
import { useUserDataStore } from "../../../store/userData.store";

// RA en degrés (convention du catalogue, vérifiée en direct) → h/min/s (÷15, 360° = 24h).
const formatRightAscension = (raDegrees: number): string => {
  const totalHours = raDegrees / 15;
  const hours = Math.floor(totalHours);
  const minutes = Math.floor((totalHours - hours) * 60);
  const seconds = Math.round(((totalHours - hours) * 60 - minutes) * 60);
  return `${String(hours).padStart(2, "0")} h ${String(minutes).padStart(2, "0")} min ${String(seconds).padStart(2, "0")} s`;
};

const formatDeclination = (decDegrees: number): string => {
  const sign = decDegrees >= 0 ? "+" : "-";
  const absolute = Math.abs(decDegrees);
  const degrees = Math.floor(absolute);
  const minutes = Math.round((absolute - degrees) * 60);
  return `${sign}${String(degrees).padStart(2, "0")}° ${String(minutes).padStart(2, "0")}′`;
};

// "Désignations · M 42 · NGC 1976" — toutes les désignations connues, dans cet ordre, celles
// absentes simplement omises (un objet peut n'avoir aucun catalogue alternatif — un objet du
// système solaire n'a par exemple ni messier/caldwell/ngc/ic, voir CatalogObjectDesignations).
const formatDesignations = (designations: CatalogObjectDetail["designations"]): string => {
  const parts: string[] = [];
  if (designations.messier != null) parts.push(`M ${designations.messier}`);
  if (designations.ngc?.length) parts.push(`NGC ${designations.ngc.join(", ")}`);
  if (designations.ic?.length) parts.push(`IC ${designations.ic.join(", ")}`);
  if (designations.caldwell != null) parts.push(`C${designations.caldwell}`);
  if (designations.other?.length) parts.push(...designations.other);
  if (designations.aliases?.length) parts.push(...designations.aliases);
  return parts.join(" · ");
};

const ObjectDetailsScreen = () => {
  const { t, i18n } = useTranslation("objects/details");
  const objectId = useLocalSearchParams().id as string;
  const { location } = useLocation();
  const { formatDate } = useAppUnits();

  const observationRecord = useUserDataStore((state) => state.statistics.objectsObserved[objectId]);
  const objectsObserved = useUserDataStore((state) => state.statistics.objectsObserved);
  const userSessions = useUserDataStore((state) => state.statistics.astronomySessions);
  const toggleFavoriteObject = useUserDataStore((state) => state.toggleFavoriteObject);
  const incrementObjectObservationCount = useUserDataStore((state) => state.incrementObjectObservationCount);
  const setObjectNotes = useUserDataStore((state) => state.setObjectNotes);
  const recordObjectViewed = useUserDataStore((state) => state.recordObjectViewed);

  // Notes : état local, commité au store seulement à la perte du focus (pas à chaque frappe, pour
  // ne pas écrire — et persister sur AsyncStorage — à chaque caractère). Resynchronisé seulement au
  // changement d'objet (pas à chaque mise à jour du store, sinon un "+1" ailleurs sur cette même
  // fiche écraserait un brouillon de notes en cours de frappe).
  const [notesInput, setNotesInput] = useState("");
  useEffect(() => {
    setNotesInput(useUserDataStore.getState().statistics.objectsObserved[objectId]?.notes ?? "");
  }, [objectId]);

  const [object, setObject] = useState<CatalogObjectDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [altitudeData, setAltitudeData] = useState<{ points: ReturnType<typeof getAltitudeCurve>; riseDate?: Date; setDate?: Date } | null>(null);
  const [planetEphemeris, setPlanetEphemeris] = useState<{
    ra: number;
    dec: number;
    alt: number;
    az: number;
    constellation: Constellation | null;
    distanceFromSunAu: number;
    semiMajorAxisAu: number;
    eccentricity: number;
    inclinationDeg: number;
    orbitalPeriodYears: number;
    relativeMass: number;
    diameterKm: number;
    relativeDiameter: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    (async () => {
      const detail = await getObjectById(objectId);
      if (cancelled) return;
      setObject(detail);
      setIsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [objectId]);

  // Pas de router.push direct pendant le rendu (même raison que TelescopeDetails/ChecklistDetailsScreen) :
  // une fois le chargement terminé, un id invalide (404 → null) déclenche le retour via cet effet.
  useEffect(() => {
    if (!isLoading && !object) router.back();
  }, [isLoading, object]);

  // Visite de la fiche = "consulté" (voir recordObjectViewed), avec un résumé catalogue minimal
  // (primary/name/category/magnitude) pour les statistiques/succès qui ne viennent pas d'une
  // session (voir getObservedObjects, sessions.ts) — seulement une fois l'objet chargé, pour ne pas
  // enregistrer un id invalide.
  useEffect(() => {
    if (!object) return;
    recordObjectViewed(objectId, {
      primary: object.primary,
      name: object.name,
      category: object.category,
      magnitude: object.magnitude ?? object.photometry.v,
    });
  }, [object, objectId, recordObjectViewed]);

  // Courbe d'altitude "ce soir à <ville>" : pour un objet à position fixe (étoile, DSO) comme pour
  // un objet du système solaire (Soleil, Lune, planète — position toujours null côté catalogue pour
  // ce kind, voir CatalogObjectKind, recalculée localement à chaque échantillon) — voir
  // getObjectEquatorialCoordinateResolver (helpers/catalog/objectEphemeris.ts, partagé avec l'outil
  // Conjonctions). getAltitudeCurve/findPreviousHorizonCrossing attendent déjà une fonction
  // (atDate: Date) => coordonnée plutôt qu'une coordonnée fixe pour cette raison (voir leur
  // commentaire dans altitudeCurve.ts).
  useEffect(() => {
    if (!location) { setAltitudeData(null); return; }

    const user = { latitude: location.latitude, longitude: location.longitude, elevation: location.elevation ?? 0 };
    const getEquatorialCoordinate = getObjectEquatorialCoordinateResolver(object, user);
    if (!getEquatorialCoordinate) { setAltitudeData(null); return; }

    const task = InteractionManager.runAfterInteractions(() => {
      const now = new Date();
      const points = getAltitudeCurve(now, user, getEquatorialCoordinate);
      const nextRise = getBodyNextRise(now, user, getEquatorialCoordinate(now));
      const nextSet = getBodyNextSet(now, user, getEquatorialCoordinate(now));

      // Même raisonnement que SunSummaryCard/TonightView : getBodyNextRise/getBodyNextSet ne
      // renvoient jamais que le PROCHAIN évènement, pas celui déjà passé si l'objet est déjà levé —
      // on bascule alors sur l'évènement passé (recherché en arrière) côté opposé à celui à venir.
      const { alt: currentAltitude } = convertEquatorialToHorizontal(now, user, getEquatorialCoordinate(now));
      const currentlyAboveHorizon = currentAltitude >= 0;
      const riseDate = currentlyAboveHorizon
        ? findPreviousHorizonCrossing(now, user, getEquatorialCoordinate, "rise")
        : (nextRise ? nextRise.datetime : undefined);
      const setDate = currentlyAboveHorizon
        ? (nextSet ? nextSet.datetime : undefined)
        : findPreviousHorizonCrossing(now, user, getEquatorialCoordinate, "set");

      setAltitudeData({ points, riseDate, setDate });
    });

    return () => task.cancel();
  }, [object, location]);

  // Fiche technique d'une planète (kind "solar_system", ephemeris.body "planet") : l'API ne donne
  // ni position ni magnitude pour ces objets (ils bougent, voir CatalogObjectKind) — on recalcule
  // localement avec @observerly/astrometry, seul fournisseur géré pour l'instant
  // (ephemeris.provider === "observerly", voir CatalogObjectEphemeris). getPlanetaryPositions calcule
  // d'un coup les 7 planètes autres que la Terre ; on ne garde que celle qui correspond à cet objet,
  // identifiée par ephemeris.name/uid (les seuls identifiants stables renvoyés par le catalogue pour
  // ce body, le nom affiché `object.name` peut être traduit et ne matche pas forcément celui
  // d'observerly).
  useEffect(() => {
    const ephemeris = object?.solar_system?.ephemeris;
    if (ephemeris?.body !== "planet" || !location) { setPlanetEphemeris(null); return; }

    const task = InteractionManager.runAfterInteractions(() => {
      const observer = { latitude: location.latitude, longitude: location.longitude, elevation: location.elevation ?? 0 };
      const now = new Date();
      const planet = getPlanetaryPositions(now, observer).find(
        (p) => (ephemeris.name && p.name.toLowerCase() === ephemeris.name.toLowerCase()) || (ephemeris.uid && p.uid === ephemeris.uid)
      );
      if (!planet) { setPlanetEphemeris(null); return; }

      setPlanetEphemeris({
        ra: planet.ra,
        dec: planet.dec,
        alt: planet.alt,
        az: planet.az,
        constellation: getConstellation({ ra: planet.ra, dec: planet.dec }) ?? null,
        distanceFromSunAu: getPlanetaryHeliocentricDistance(now, planet),
        semiMajorAxisAu: planet.a,
        eccentricity: planet.e,
        inclinationDeg: planet.i,
        orbitalPeriodYears: planet.T,
        relativeMass: planet.m,
        // planet.r est le rayon brut EN MÈTRES (vérifié en direct : mars.r === 3389500, soit bien
        // 3389,5 km, le vrai rayon de Mars) malgré son nom et le commentaire de la lib qui laissent
        // penser à un ratio par rapport à la Terre, comme planet.m (masse) — ce n'est pas le cas
        // pour le rayon : diamètre en km (×2 puis conversion), et ratio recalculé nous-mêmes via
        // earth.r (même unité, mètres) pour garder la comparaison "× Terre" en plus, comme pour la
        // masse.
        diameterKm: (planet.r * 2) / 1000,
        relativeDiameter: planet.r / earth.r,
      });
    });

    return () => task.cancel();
  }, [object, location]);

  // Fusionne sessions + compteurs rapides pour CET objet (même logique que Journal/Statistiques/
  // Succès, voir getObservedObjects) : une session où l'objet a été coché "photographié"/"dessiné"
  // doit aussi faire avancer ces compteurs ici, pas seulement les +1 manuels de cette fiche.
  const observedStats = useMemo(
    () => getObservedObjects(userSessions, objectsObserved).get(objectId),
    [userSessions, objectsObserved, objectId]
  );

  if (isLoading || !object) return null;

  const angularSize = getObjectAngularSize(object);
  // object.magnitude (catalogue) est parfois absent alors que la magnitude visuelle existe bien
  // côté photométrie (object.photometry.v, bande V de Johnson) : on s'y replie plutôt que de rater
  // l'affichage de la carte stat.
  const magnitude = object.magnitude ?? object.photometry.v;
  const designationsLabel = formatDesignations(object.designations);
  const description = i18n.language === "en" ? (object.content.description?.en ?? object.content.description?.fr) : object.content.description?.fr;
  // `url` (pleine taille) plutôt que `thumb` pour cette illustration de 150px : une vignette, pensée
  // pour un petit avatar de liste (voir ObservationCard), serait souvent plus petite que ce cadre et
  // ressortirait floue une fois agrandie.
  const heroImage = object.content.images[0];

  // Carte "Position" (constellation tracée + repère de l'objet dedans) : seulement quand on a à la
  // fois une position (fixe pour une étoile/DSO, en direct pour une planète — voir planetEphemeris
  // ci-dessus) ET sa constellation. Le Soleil et la Lune n'ont pas d'éphéméride de constellation
  // calculée ici (hors périmètre de la fiche technique actuelle), donc pas de carte pour eux.
  const mapConstellation = object.position?.const
    ? getConstellationByAbbreviation(object.position.const)
    : planetEphemeris?.constellation ?? null;
  const mapTarget = object.position
    ? { ra: object.position.ra, dec: object.position.dec, label: object.name }
    : planetEphemeris
      ? { ra: planetEphemeris.ra, dec: planetEphemeris.dec, label: object.name }
      : null;

  const technicalItems: { title: string; value: string }[] = [];
  if (designationsLabel) technicalItems.push({ title: t("technical.designations"), value: designationsLabel });
  if (object.position) {
    technicalItems.push({ title: t("technical.rightAscension"), value: formatRightAscension(object.position.ra) });
    technicalItems.push({ title: t("technical.declination"), value: formatDeclination(object.position.dec) });
  } else if (planetEphemeris) {
    technicalItems.push({ title: t("technical.rightAscension"), value: formatRightAscension(planetEphemeris.ra) });
    technicalItems.push({ title: t("technical.declination"), value: formatDeclination(planetEphemeris.dec) });
    if (planetEphemeris.constellation) technicalItems.push({ title: t("technical.constellation"), value: planetEphemeris.constellation.name });
    technicalItems.push({ title: t("technical.altitude"), value: `${formatLocaleNumber(planetEphemeris.alt, i18n.language, 1)}°` });
    technicalItems.push({ title: t("technical.azimuth"), value: `${formatLocaleNumber(planetEphemeris.az, i18n.language, 1)}°` });
    technicalItems.push({ title: t("technical.distanceFromSun"), value: `${formatLocaleNumber(planetEphemeris.distanceFromSunAu, i18n.language, 2)} ${t("astronomicalUnitAbbr")}` });
    technicalItems.push({ title: t("technical.semiMajorAxis"), value: `${formatLocaleNumber(planetEphemeris.semiMajorAxisAu, i18n.language, 2)} ${t("astronomicalUnitAbbr")}` });
    technicalItems.push({ title: t("technical.eccentricity"), value: formatLocaleNumber(planetEphemeris.eccentricity, i18n.language, 3) });
    technicalItems.push({ title: t("technical.inclination"), value: `${formatLocaleNumber(planetEphemeris.inclinationDeg, i18n.language, 2)}°` });
    technicalItems.push({ title: t("technical.orbitalPeriod"), value: `${formatLocaleNumber(planetEphemeris.orbitalPeriodYears, i18n.language, 2)} ${t("yearsAbbr")}` });
    technicalItems.push({ title: t("technical.relativeMass"), value: `${formatLocaleNumber(planetEphemeris.relativeMass, i18n.language, 3)} ${t("earthUnit")}` });
    technicalItems.push({
      title: t("technical.diameter"),
      value: `${formatLocaleNumber(planetEphemeris.diameterKm, i18n.language, 0)} km (${formatLocaleNumber(planetEphemeris.relativeDiameter, i18n.language, 2)} ${t("earthUnit")})`,
    });
  }
  if (object.dso?.size.pa != null) technicalItems.push({ title: t("technical.positionAngle"), value: `${object.dso.size.pa}°` });
  if (object.dso) technicalItems.push({ title: t("technical.morphology"), value: object.dso.morphology ?? t("technical.unknown") });

  const isFavorite = observationRecord?.favorite ?? false;

  // Badges "neutres" (constellation, œil nu — la catégorie garde son jaune dans tous les cas) et
  // tuiles de stats : toujours le traitement "fond sombre", qu'il soit uni (pas de photo) ou une
  // photo assombrie vers primary.main (voir ImageHeaderScrollView, variante "card") — les deux cas
  // posent désormais headerInfo sur un fond sombre, plus de variante claire.
  const neutralBadgeBg = withOpacity(app_colors.white, 0.15);
  const neutralBadgeFg = app_colors.white;
  const statsTileStyle = [objectDetailsScreenStyles.statsGrid.tile, objectDetailsScreenStyles.statsGrid.tile.onDark];
  const statsTextStyle = { color: app_colors.white };

  const favoriteButton = (
    <TouchableOpacity
      onPress={() => toggleFavoriteObject(objectId)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={t(isFavorite ? "favorite.remove" : "favorite.add")}
    >
      <Heart size={24} color={isFavorite ? app_colors.red.main : app_colors.white} fill={isFavorite ? app_colors.red.main : "transparent"} />
    </TouchableOpacity>
  );

  const headerInfo = (
    <View style={objectDetailsScreenStyles.headerInfo}>
      <View style={objectDetailsScreenStyles.heroHeader.badgesRow}>
        <Badge
          text={t(`tools/journal/sessions/add:observedObjects.categories.${object.category}`, { defaultValue: object.category })}
          backgroundColor={app_colors.yellow.main}
          foregroundColor={app_colors.primary.main}
        />
        {object.position?.const && (
          <Badge text={getConstellationName(object.position.const) || ""} backgroundColor={neutralBadgeBg} foregroundColor={neutralBadgeFg} />
        )}
        {object.custom.naked_eye && (
          <Badge icon={Eye} text={t("nakedEye")} backgroundColor={neutralBadgeBg} foregroundColor={neutralBadgeFg} />
        )}
      </View>

      {designationsLabel && <Text style={objectDetailsScreenStyles.heroHeader.designations}>{designationsLabel}</Text>}

      <View style={objectDetailsScreenStyles.statsGrid}>
        {magnitude != null && (
          <ValueCard
            containerStyle={statsTileStyle}
            title={t("stats.magnitude")}
            value={formatLocaleNumber(magnitude, i18n.language, 1)}
            valueStyle={statsTextStyle}
            titleStyle={statsTextStyle}
          />
        )}
        {angularSize && (
          <ValueCard
            containerStyle={statsTileStyle}
            title={t("stats.apparentSize")}
            value={formatAngularSizeLabel(angularSize, i18n.language, formatLocaleNumber)}
            valueStyle={statsTextStyle}
            titleStyle={statsTextStyle}
          />
        )}
        {object.physical.distance && (
          <ValueCard
            containerStyle={statsTileStyle}
            title={t("stats.distance")}
            value={`${formatLocaleNumber(object.physical.distance.value, i18n.language, 0)} ${object.physical.distance.unit === "ly" ? t("lightYearsAbbr") : object.physical.distance.unit}`}
            valueStyle={statsTextStyle}
            titleStyle={statsTextStyle}
          />
        )}
        {((object.custom.best_months?.length ?? 0) > 0 || object.custom.difficulty) && (
          <ValueCard
            containerStyle={statsTileStyle}
            title={t("stats.bestMonths")}
            value={object.custom.best_months?.length ? object.custom.best_months.map((month) => formatDate(new Date(2000, month - 1, 1)).format("MMM")).join(" · ") : "--"}
            small
            valueStyle={statsTextStyle}
            titleStyle={statsTextStyle}
          />
        )}
      </View>
    </View>
  );

  const mainContent = (
    <>
      {altitudeData && location && (
        <View style={globalStyles.defaultCard}>
          <Text style={globalStyles.categoryTitle}>{t("tonightAt", { city: location.name ?? "" })}</Text>
          <AltitudeChart points={altitudeData.points} riseDate={altitudeData.riseDate} setDate={altitudeData.setDate} variant="light" />
        </View>
      )}

      {mapConstellation && mapTarget && <SkyPreview constellation={mapConstellation} target={mapTarget} />}

      <InfoCard
        title={t("infoCard.title")}
        description={description ? description : t("infoCard.noDescription")}
        icon={InfoIcon}
      />

      {(object.discovery?.by || object.discovery?.year) && (
        <View style={objectDetailsScreenStyles.discoveryCard}>
          <View style={objectDetailsScreenStyles.discoveryCard.yearBadge}>
            <Text style={objectDetailsScreenStyles.discoveryCard.yearBadge.text}>{object.discovery.year ?? "?"}</Text>
          </View>
          <View style={objectDetailsScreenStyles.discoveryCard.texts}>
            <Text style={objectDetailsScreenStyles.discoveryCard.texts.title}>{t("discoveredBy")}</Text>
            <Text style={objectDetailsScreenStyles.discoveryCard.texts.subtitle}>{object.discovery.by ?? t("technical.unknown")}</Text>
          </View>
        </View>
      )}

      <View style={objectDetailsScreenStyles.actionsRow}>
        <Button
          label={t("viewInFieldSimulator")}
          icon={Telescope}
          // withAnchor : fiche objet (onglet "objects", masqué), sans ça la pile de l'onglet Outils
          // n'aurait que "field-simulator", sans son "index" dessous.
          onPress={() => router.push(`/tools/field-simulator?objectId=${object.id}`, { withAnchor: true })}
          style={{ flex: 1 }}
        />
      </View>

      <View>
        <SectionHeader title={t("tracking.title")} />
        <View style={globalStyles.defaultCard}>
          {([
            { kind: "observation" as const, icon: Eye, label: t("tracking.observation"), count: observedStats?.observedCount ?? 0 },
            { kind: "drawing" as const, icon: PenTool, label: t("tracking.drawing"), count: observedStats?.sketchedCount ?? 0 },
            { kind: "photograph" as const, icon: Camera, label: t("tracking.photograph"), count: observedStats?.photographedCount ?? 0 },
          ]).map((row, index, rows) => (
            <View
              key={row.kind}
              style={[objectDetailsScreenStyles.trackingRow, index < rows.length - 1 && objectDetailsScreenStyles.trackingRow.withBorder]}
            >
              <View style={objectDetailsScreenStyles.trackingRow.label}>
                <row.icon size={16} color={app_colors.primary.main} />
                <Text style={objectDetailsScreenStyles.trackingRow.label.text}>{row.label}</Text>
                <Text style={objectDetailsScreenStyles.trackingRow.label.count}>{row.count}</Text>
              </View>
              <Button
                label={t("tracking.increment")}
                variant="info"
                style={objectDetailsScreenStyles.trackingRow.incrementButton}
                onPress={() => incrementObjectObservationCount(objectId, row.kind)}
              />
            </View>
          ))}

          <View style={objectDetailsScreenStyles.notesSpacer}>
            <InputWithIcon
              fill
              multiline
              label={t("tracking.notesLabel")}
              placeholder={t("tracking.notesPlaceholder")}
              value={notesInput}
              onChangeText={setNotesInput}
              onBlur={() => setObjectNotes(objectId, notesInput)}
              action={() => {}}
            />
          </View>
        </View>
      </View>

      <View style={{ marginTop: 20 }}>
        <SectionHeader title={t("technicalSheet")} />
        <ListCard items={technicalItems} additionalContainerStyles={{marginTop: 10}} />
      </View>

      {/* Crédit obligatoire dès qu'il est fourni (plusieurs sources possibles pour les images du
          catalogue) — absent : on n'affiche rien plutôt qu'un texte inventé. */}
      {heroImage?.credit && <Text style={objectDetailsScreenStyles.heroHeader.credit}>Image © {heroImage.credit}</Text>}
    </>
  );

  // Même bloc badges/stats (heroHeader) dans les deux cas, toujours en clair. Sans photo :
  // ScreenHeader pinné (fond uni primary.main) + ce bloc juste en dessous, avec l'illustration de
  // catégorie. Avec une photo : ImageHeaderScrollView (même composant que ObservatoryDetails) gère
  // le header — image jusqu'en haut de l'écran (sous la barre de statut), parallaxe, barre compacte
  // au scroll — avec `roundedImageBottom` : coins arrondis (radius.heroCard) au lieu du fondu par
  // défaut, qui aurait soit teinté tout le reste de la page en primary.main (en changeant sa
  // couleur), soit fini sur une couleur différente de ce bloc juste en dessous. `roundedImageFadeColor`
  // ajoute un petit fondu local vers cette même couleur, borné à l'image (voir ses propres
  // commentaires) : adoucit juste la coupure, sans réintroduire ce risque de débordement.
  return (
    <View style={globalStyles.screen}>
      {heroImage ? (
        <ImageHeaderScrollView
          title={object.name}
          image={{ uri: heroImage.url }}
          trailingElement={favoriteButton}
          roundedImageBottom
          roundedImageFadeColor={app_colors.primary.main}
        >
          <View style={objectDetailsScreenStyles.heroHeader}>{headerInfo}</View>
          <View style={globalStyles.content}>{mainContent}</View>
        </ImageHeaderScrollView>
      ) : (
        <>
          <ScreenHeader backgroundColor={app_colors.primary.main} title={object.name} trailingElement={favoriteButton} />
          <ScrollView>
            <View style={objectDetailsScreenStyles.heroHeader}>
              <View style={objectDetailsScreenStyles.heroHeader.illustration}>
                <CatalogObjectIcon object={object} size={150} contentSize={112} backgroundColor="transparent" />
              </View>
              {headerInfo}
            </View>
            <View style={globalStyles.content}>{mainContent}</View>
          </ScrollView>
        </>
      )}
    </View>
  );
};

export default ObjectDetailsScreen;
