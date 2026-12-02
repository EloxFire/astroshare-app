import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, PixelRatio, StatusBar, Text, View } from "react-native";
import * as THREE from "three";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import { ChevronLeft, Clock, Layers, Search, Telescope } from "lucide-react-native";
import {
  convertEquatorialToHorizontal,
  convertHorizontalToEquatorial,
  getSolarEquatorialCoordinate,
  type GeographicCoordinate,
} from "@observerly/astrometry";
import { useLocation } from "../../context/LocationContext";
import { useAppUnits } from "../../hooks/useAppUnits";
import { app_colors } from "../../helpers/variables";
import { getObjectById } from "../../helpers/api/catalog/objects";
import type { CatalogObjectDetail } from "../../types/catalog/CatalogObject";
import { buildScene, type SceneRefs } from "../../helpers/planetarium/SceneBuilder";
import { shutdownScene } from "../../helpers/planetarium/SceneShutdown";
import { loadBitmapFont } from "../../helpers/planetarium/utils/BitmapText";
import { updateStarFovScale, updateStarLod } from "../../helpers/planetarium/layers/StarsLayer";
import { updateDsoFovScale, updateDsoLod } from "../../helpers/planetarium/layers/DsoLayer";
import { updateDsoImageSkyFade, updateDsoImageLod } from "../../helpers/planetarium/layers/DsoImageLayer";
import { updateBackgroundLayer } from "../../helpers/planetarium/layers/BackgroundLayer";
import { orientGroundToHorizon } from "../../helpers/planetarium/layers/GroundLayer";
import { updateAtmosphere } from "../../helpers/planetarium/layers/AtmosphereLayer";
import { orientAzGridToHorizon } from "../../helpers/planetarium/layers/GridLayer";
import { updateConstellationLabelSizes } from "../../helpers/planetarium/layers/ConstellationsLayer";
import { updateDsoOutlineLabels } from "../../helpers/planetarium/layers/DsoOutlineLayer";
import { updateCompassBillboard, updateCompassPositions } from "../../helpers/planetarium/layers/CompassLayer";
import {
  computeSolarSystemSnapshot,
  getSolarSystemBodyIdForCatalogId,
  rebuildSolarSystemLabelText,
  SOLAR_SYSTEM_BODY_IDS,
  SOLAR_SYSTEM_CATALOG_ID,
  updateSolarSystemFovScale,
  updateSolarSystemLabelBillboard,
  updateSolarSystemLabelPositions,
  updateSolarSystemLayer,
  type SolarSystemSnapshot,
} from "../../helpers/planetarium/layers/SolarSystemLayer";
import { raDecToVec3 } from "../../helpers/planetarium/utils/coordinates";
import { projectRaDecToScreen } from "../../helpers/planetarium/utils/screenProjection";
import { onPanChange, onPanEnd, onPanStart } from "../../helpers/planetarium/gestures/PanHandler";
import { onPinchDown, onPinchMove } from "../../helpers/planetarium/gestures/PinchHandler";
import { pickObjectAtScreenPoint, type PickedObject } from "../../helpers/planetarium/selection/ObjectPicker";
import { getComboFieldOfView } from "../../helpers/fieldSimulator/fieldOfView";
import type { FieldSimulatorCombo } from "../../helpers/fieldSimulator/setupCombos";
import type { CatalogObjectSummary } from "../../types/catalog/CatalogObject";
import SelectionMarker, { type SelectionMarkerPoint } from "./components/SelectionMarker";
import ObjectSelectionSheet from "./components/ObjectSelectionSheet";
import ExploreSearchModal from "./components/ExploreSearchModal";
import LayerSettingsPanel from "./components/LayerSettingsPanel";
import FieldSimulatorPicker from "./components/FieldSimulatorPicker";
import FieldOfViewOverlay from "./components/FieldOfViewOverlay";
import PlanetariumIconButton from "./components/PlanetariumIconButton";
import TimeControlPanel from "./components/TimeControlPanel";
import { DEFAULT_LAYER_VISIBILITY, type LayerVisibility } from "./ExploreScreen.layers";
import { BUTTON_GAP, BUTTON_SIZE, exploreScreenStyles as styles } from "./ExploreScreen.styles";

// Index du bouton Calques/Champ dans la pile `topRightActions` (calques, recherche, champ, horloge)
// — sert à ancrer LayerSettingsPanel/FieldSimulatorPicker juste SOUS leur bouton (index + 1 slot) :
// ce bouton reste seul visible pendant que son panneau est ouvert (voir `floatingPanelOpen` plus
// bas), donc le panneau ne doit pas commencer à la MÊME hauteur que lui sous peine de le recouvrir
// entièrement — ce qui le rendait impossible à retoucher pour refermer le panneau (retour utilisateur).
const LAYERS_BUTTON_INDEX = 0;
const FIELD_BUTTON_INDEX = 2;

// Recalcule les éphémérides (Soleil/Lune/planètes, orientation du sol/horizon/grille azimutale,
// étiquettes) à ce rythme plutôt qu'à chaque frame (60 fps, boucle de rendu) : l'écart est
// imperceptible sur quelques dizaines de millisecondes, et ça évite de refaire ces calculs
// trigonométriques 60 fois par seconde pour rien — même principe que `main` (`EPHEMERIS_RAF_MS`).
const EPHEMERIS_INTERVAL_MS = 50;

const isSamePickedObject = (a: PickedObject, b: PickedObject): boolean =>
  a.kind === "solar_system" && b.kind === "solar_system"
    ? a.bodyId === b.bodyId
    : a.kind !== "solar_system" && b.kind !== "solar_system" && a.object.id === b.object.id;

/**
 * Planétarium 3D (onglet "Explorer") — les 7 phases du plan : moteur de scène (expo-gl/expo-three/
 * three, UN SEUL contexte GL partagé) + sol/horizon + atmosphère + étoiles (phase 1) ;
 * constellations + grilles + boussole (phase 2) ; Soleil/Lune/planètes + horloge de simulation
 * (phase 3) ; DSO en points colorés par catégorie (phase 4) ; sélection par tap + vol de caméra +
 * fiche de détail (phase 5) ; recherche d'objet (phase 6) ; bascules de couches (phase 7). Reste
 * hors scope (voir le plan) : rendu texturé réaliste des planètes, conditionné à la fourniture des
 * textures par l'utilisateur.
 */
export const ExploreScreen = () => {
  const { location } = useLocation();
  const { formatDate } = useAppUnits();
  const { t, i18n } = useTranslation("explore");
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const sceneRef = useRef<SceneRefs | null>(null);
  // `t` est capturé par la boucle RAF (créée une seule fois, voir onContextCreate) : sans ce ref, un
  // changement de langue pendant que l'écran reste ouvert laisserait les étiquettes du système
  // solaire figées sur la langue active au moment du montage.
  const tRef = useRef(t);
  tRef.current = t;
  const rafRef = useRef<number | null>(null);
  const prevTranslationRef = useRef({ x: 0, y: 0 });
  const lastEphemerisFrameMsRef = useRef(0);
  const lastEphemerisDateRef = useRef(new Date());
  const observerRef = useRef<GeographicCoordinate | null>(null);
  const solarSystemSnapshotRef = useRef<SolarSystemSnapshot>({});
  // Largeur LOGIQUE (points, pas pixels physiques) de la GLView : la sensibilité du pan et le futur
  // raycast de sélection (phase 5) en ont besoin — `gl.drawingBufferWidth` est en pixels physiques
  // (= logique × PixelRatio), les évènements de geste (translationX...) sont en points logiques.
  const glViewWidthLogicalRef = useRef(1);

  // ─── Horloge de simulation ────────────────────────────────────────────────
  // Ancre horloge murale/temps simulé (comme `main`) : en lecture, le temps simulé avance à partir
  // de cette ancre plutôt que d'être recalculé frame par frame à partir de `new Date()` à chaque
  // fois — évite toute dérive/saccade. En pause, `simDateRef` est figée au dernier instant choisi.
  const isPlayingRef = useRef(true);
  const playAnchorRef = useRef({ wallMs: performance.now(), simDate: new Date() });
  const simDateRef = useRef(new Date());
  const [isPlaying, setIsPlaying] = useState(true);
  const [displayedDate, setDisplayedDate] = useState(new Date());

  const [isLoading, setIsLoading] = useState(true);

  // Petit indicateur de chargement en arrière-plan (bas à droite, à la Stellarium — retour
  // utilisateur) : désignations courtes (`primary`, ex: "M 42") des photos de DSO encore en vol
  // (voir createDsoImageLayer/buildScene), PAS le chargement initial de la scène (déjà couvert par
  // isLoading ci-dessus).
  const [pendingImageLabels, setPendingImageLabels] = useState<readonly string[]>([]);

  // ─── Sélection (phase 5) ──────────────────────────────────────────────────
  const [selectedObject, setSelectedObject] = useState<PickedObject | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<CatalogObjectDetail | null>(null);
  const [sheetMinimized, setSheetMinimized] = useState(false);
  // SharedValue (pas un useState) : écrite à 60 fps depuis la boucle RAF, voir SelectionMarker.
  const selectionPoint = useSharedValue<SelectionMarkerPoint>({ x: 0, y: 0, visible: false });
  // Miroir de `selectedObject` lisible depuis la boucle RAF (closure créée une seule fois dans
  // onContextCreate, ne voit jamais les re-renders suivants) — même pattern que `observerRef`.
  const selectedRef = useRef<PickedObject | null>(null);

  // ─── Boutons/panneaux (recherche, calques, champ, horloge) ────────────────
  // Boutons statiques toujours visibles, empilés en haut à droite — pas de dock/éventail animé (voir
  // le retour utilisateur), chaque bouton ouvre/ferme directement son propre panneau, comme sur
  // `main`.
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [layersPanelVisible, setLayersPanelVisible] = useState(false);
  const [timePanelExpanded, setTimePanelExpanded] = useState(false);
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibility>(DEFAULT_LAYER_VISIBILITY);
  // Miroir lisible depuis la boucle RAF (closure créée une seule fois), même pattern que `selectedRef`.
  const layerVisibilityRef = useRef(layerVisibility);
  layerVisibilityRef.current = layerVisibility;

  // ─── Simulateur de champ ────────────────────────────────────────────────────
  const [fieldPickerVisible, setFieldPickerVisible] = useState(false);
  // Un panneau flottant ancré sur la pile de boutons (calques ou champ) est ouvert : masque les
  // boutons des AUTRES outils (retour utilisateur), la recherche et l'horloge restent inchangées
  // (la recherche est une Modal plein écran, l'horloge bascule juste son propre panneau du bas).
  const floatingPanelOpen = layersPanelVisible || fieldPickerVisible;
  const [selectedCombo, setSelectedCombo] = useState<FieldSimulatorCombo | null>(null);
  // FOV vertical courant de la caméra (degrés) — écrit à 60 fps par la boucle RAF, lu par
  // FieldOfViewOverlay pour recalculer la taille du cadre en perspective pendant un pinch (voir ce
  // composant pour la formule).
  const cameraFovShared = useSharedValue(75);
  const fieldOfView = useMemo(() => (selectedCombo ? getComboFieldOfView(selectedCombo) : null), [selectedCombo]);

  // Le GLView ne monte qu'une fois cette mesure confirmée (onLayout), avec une taille EXPLICITE (pas
  // `flex: 1`) — montée trop tôt ou en flex, sa surface GL native capte une taille transitoire
  // (potentiellement 0×0, le temps que le parent plein écran termine sa mise en page) et ne se
  // redimensionne jamais après (`gl.drawingBufferWidth/Height` resteraient figés dessus pour toute la
  // durée de vie du contexte) — même piège que MoonPhase/Model3DViewer, déjà documenté là-bas.
  const [layoutSize, setLayoutSize] = useState<{ width: number; height: number } | null>(null);
  // Changer cette clé force React à démonter/remonter le <GLView> — nécessaire au retour de focus
  // (voir useFocusEffect ci-dessous) : le contexte GL natif sous-jacent est perdu quand l'onglet est
  // masqué (ex: aller sur la fiche d'un objet puis revenir), la GLView reste bien montée côté React
  // mais son rendu reste figé/noir pour toujours si on ne force pas cette recréation.
  const [glKey, setGlKey] = useState(0);
  const hasBlurredRef = useRef(false);

  // Icônes de la barre de statut en clair tant que l'écran a le focus (fond noir plein écran) — pas
  // de reset au blur, l'écran suivant fixe déjà la sienne à son propre focus (même convention que
  // ScreenHeader).
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle("light-content");

      if (hasBlurredRef.current) {
        hasBlurredRef.current = false;
        if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
        if (sceneRef.current) {
          shutdownScene(sceneRef.current);
          sceneRef.current = null;
        }
        setIsLoading(true);
        setGlKey((key) => key + 1);
      }

      return () => {
        hasBlurredRef.current = true;
      };
    }, [])
  );

  // `useMemo` (pas un objet recréé à chaque render) : passé tel quel à ObjectSelectionSheet, qui ne
  // doit se re-rendre QUE si la position change réellement, pas à chaque re-rendu de cet écran (ex:
  // `setDisplayedDate` ~20/s) — sinon tout l'intérieur de la feuille (dont le SVG d'AltitudeChart,
  // bien plus lourd) se re-rendrait à ce rythme pendant qu'une sélection est affichée, perceptible
  // comme un ralentissement du pan/pinch (retour utilisateur).
  const observer: GeographicCoordinate | null = useMemo(
    () => (location ? { latitude: location.latitude, longitude: location.longitude, elevation: location.elevation ?? 0 } : null),
    [location?.latitude, location?.longitude, location?.elevation]
  );
  observerRef.current = observer;
  selectedRef.current = selectedObject;

  useEffect(() => () => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    const refs = sceneRef.current;
    if (!refs) return;
    shutdownScene(refs);
  }, []);

  // Les étiquettes du système solaire sont du texte bitmap 3D (voir SolarSystemLayer.ts) : leur texte
  // est figé dans la géométrie du mesh à la construction (pas recalculé par frame comme l'ancien
  // overlay React), donc un changement de langue PENDANT que l'écran reste monté ne les mettrait
  // jamais à jour tout seul. `loadBitmapFont()` relit juste la promesse déjà en cache (gratuit), pas
  // besoin de la stocker à part.
  useEffect(() => {
    if (!sceneRef.current) return;
    const refs = sceneRef.current;
    loadBitmapFont().then((font) => {
      SOLAR_SYSTEM_BODY_IDS.forEach((body) => rebuildSolarSystemLabelText(refs.solarSystemLabels, body, font, t));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language]);

  const togglePlay = useCallback(() => {
    setIsPlaying((previous) => {
      const next = !previous;
      isPlayingRef.current = next;
      if (next) playAnchorRef.current = { wallMs: performance.now(), simDate: simDateRef.current };
      return next;
    });
  }, []);

  // Décale l'horloge de simulation de `deltaMs` (± une heure/un jour) depuis l'instant affiché
  // actuellement, que la lecture soit en cours ou en pause — ne change pas l'état lecture/pause.
  const adjustTime = useCallback((deltaMs: number) => {
    const current = isPlayingRef.current
      ? new Date(playAnchorRef.current.simDate.getTime() + (performance.now() - playAnchorRef.current.wallMs))
      : simDateRef.current;
    const next = new Date(current.getTime() + deltaMs);
    simDateRef.current = next;
    playAnchorRef.current = { wallMs: performance.now(), simDate: next };
  }, []);

  const resetToNow = useCallback(() => {
    const now = new Date();
    simDateRef.current = now;
    playAnchorRef.current = { wallMs: performance.now(), simDate: now };
    if (!isPlayingRef.current) {
      isPlayingRef.current = true;
      setIsPlaying(true);
    }
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedObject(null);
    setSelectedDetail(null);
    selectionPoint.value = { x: 0, y: 0, visible: false };
  }, [selectionPoint]);

  // `useCallback` (pas des flèches inline dans le JSX) : des props stables permettent à
  // `React.memo(ObjectSelectionSheet)` de sauter son re-rendu quand cet écran se re-rend pour autre
  // chose (voir le commentaire sur `observer` plus bas).
  const expandSheet = useCallback(() => setSheetMinimized(false), []);
  const minimizeSheet = useCallback(() => setSheetMinimized(true), []);

  // Tap sur un objet : sélection immédiate (nom/catégorie déjà en main pour étoile/DSO, voir
  // ObjectSelectionSheet), vol de caméra vers sa position courante, puis fiche complète chargée en
  // tâche de fond (`getObjectById`) — jamais utilisée pour la position (voir SolarSystemLayer).
  const selectObject = useCallback((picked: PickedObject, ra: number, dec: number) => {
    setSelectedObject(picked);
    setSelectedDetail(null);
    setSheetMinimized(false);
    sceneRef.current?.controller.animateTo(ra, dec);

    const catalogId = picked.kind === "solar_system" ? SOLAR_SYSTEM_CATALOG_ID[picked.bodyId] : picked.object.id;
    getObjectById(catalogId).then((detail) => {
      // L'utilisateur a pu sélectionner autre chose (ou tout désélectionner) pendant l'aller-retour
      // réseau : ne jamais écraser une sélection plus récente avec une réponse devenue obsolète.
      if (selectedRef.current && isSamePickedObject(selectedRef.current, picked)) setSelectedDetail(detail);
    });
  }, []);

  const handleTap = useCallback((tapX: number, tapY: number) => {
    const refs = sceneRef.current;
    if (!refs) return;

    const picked = pickObjectAtScreenPoint(tapX, tapY, {
      camera: refs.camera,
      width: glViewWidthLogicalRef.current,
      height: refs.glViewHeight / PixelRatio.get(),
      zenith: refs.zenithVec,
      solarSystemSnapshot: solarSystemSnapshotRef.current,
      stars: refs.stars,
      dsoObjects: refs.dsoObjects,
    });

    if (!picked) {
      clearSelection();
      return;
    }

    const coord =
      picked.kind === "solar_system" ? solarSystemSnapshotRef.current[picked.bodyId] : picked.object.position ?? undefined;
    if (!coord) return;
    selectObject(picked, coord.ra, coord.dec);
  }, [clearSelection, selectObject]);

  const toggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayerVisibility((previous) => ({ ...previous, [key]: !previous[key] }));
  }, []);

  // Résultat de recherche (phase 6) → même sélection + vol de caméra qu'un tap direct sur l'objet.
  // `kind: "small_body"` (comètes/astéroïdes) n'est pas affiché dans la scène 3D pour l'instant (ni
  // récupéré, ni sa position calculée) : on ouvre directement sa fiche complète plutôt que de
  // simuler une sélection qu'on ne peut pas positionner sur le ciel.
  const selectFromSearchResult = useCallback((object: CatalogObjectSummary) => {
    if (object.kind === "solar_system") {
      const bodyId = getSolarSystemBodyIdForCatalogId(object.id);
      const coord = bodyId ? solarSystemSnapshotRef.current[bodyId] : undefined;
      if (bodyId && coord) selectObject({ kind: "solar_system", bodyId }, coord.ra, coord.dec);
      return;
    }

    if (object.position) {
      selectObject({ kind: object.kind === "dso" ? "dso" : "star", object }, object.position.ra, object.position.dec);
      return;
    }

    router.push(`/objects/${object.id}`);
  }, [selectObject]);

  // Un seul panneau ouvert à la fois : ouvrir l'un referme les autres, comme sur `main`
  // (handleShowSearch/handleShowLayers/handleShowTimeline s'excluent mutuellement).
  const openSearch = useCallback(() => {
    setLayersPanelVisible(false);
    setFieldPickerVisible(false);
    setSearchModalVisible(true);
  }, []);

  const toggleLayersPanel = useCallback(() => {
    setSearchModalVisible(false);
    setFieldPickerVisible(false);
    setLayersPanelVisible((visible) => !visible);
  }, []);

  const toggleFieldPicker = useCallback(() => {
    setSearchModalVisible(false);
    setLayersPanelVisible(false);
    setFieldPickerVisible((visible) => !visible);
  }, []);

  const toggleTimePanel = useCallback(() => {
    setSearchModalVisible(false);
    setLayersPanelVisible(false);
    setFieldPickerVisible(false);
    setTimePanelExpanded((expanded) => !expanded);
  }, []);

  const selectCombo = useCallback((combo: FieldSimulatorCombo) => {
    setSelectedCombo(combo);
    setFieldPickerVisible(false);
  }, []);

  const clearCombo = useCallback(() => {
    setSelectedCombo(null);
    setFieldPickerVisible(false);
  }, []);

  const onContextCreate = useCallback(async (gl: ExpoWebGLRenderingContext) => {
    // `gl` peut arriver `undefined` : course native/JS connue d'expo-gl, le contexte natif n'est
    // pas toujours encore enregistré au moment où cet évènement arrive côté JS (voir le patch
    // `patches/expo-gl+57.0.2.patch`, qui empêche expo-gl de planter dans ce cas plutôt que de
    // laisser passer un `gl` manquant jusqu'ici). Un remount (`glKey`) donne une nouvelle chance
    // à la `GLView` de créer son contexte — la fenêtre de la course est de l'ordre de la frame.
    if (!gl) {
      setGlKey((key) => key + 1);
      return;
    }
    if (!observerRef.current) return;
    const now = new Date();
    lastEphemerisDateRef.current = now;

    const refs = await buildScene(gl, observerRef.current, now, tRef.current, setPendingImageLabels);
    sceneRef.current = refs;
    glViewWidthLogicalRef.current = refs.glViewWidth / PixelRatio.get();
    setIsLoading(false);

    const loop = () => {
      rafRef.current = requestAnimationFrame(loop);
      const refs2 = sceneRef.current;
      const obs = observerRef.current;
      if (!refs2 || !obs) return;

      const { controller } = refs2;
      const wasAnimating = controller.isAnimating;
      if (wasAnimating) controller.tickAnimation();
      if (!wasAnimating) controller.tickInertia(glViewWidthLogicalRef.current);
      controller.tickFov();
      updateStarFovScale(refs2.starsCloud, controller.fov);
      updateDsoFovScale(refs2.dsoCloud, controller.fov);
      updateStarLod(refs2.starsCloud, controller.fov);
      updateDsoLod(refs2.dsoCloud, controller.fov);
      updateDsoImageLod(refs2.dsoImages, controller.fov);
      updateSolarSystemFovScale(refs2.solarSystem, controller.fov);
      cameraFovShared.value = controller.fov;

      // Horloge de simulation : en lecture, avance à 1:1 avec le temps réel depuis l'ancre ; en
      // pause, reste figée sur le dernier instant choisi (pas recalculée depuis `new Date()`).
      const nowMs = performance.now();
      const rafDate = isPlayingRef.current
        ? new Date(playAnchorRef.current.simDate.getTime() + (nowMs - playAnchorRef.current.wallMs))
        : simDateRef.current;

      // Compensation de la dérive sidérale, à chaque frame : reconvertit la direction de visée
      // courante (alt/az à l'heure précédente → RA/Dec à l'heure actuelle) pour garder la caméra
      // calée sur le même coin de ciel pendant que le temps simulé avance, plutôt que de dériver
      // avec les étoiles en dessous. Ignoré tout près du zénith/nadir : le repère alt/az y est
      // dégénéré et l'écart induit y est de toute façon négligeable.
      const horizontal = convertEquatorialToHorizontal(lastEphemerisDateRef.current, obs, {
        ra: controller.lookRa,
        dec: controller.lookDec,
      });
      if (Math.abs(horizontal.alt) < 85) {
        const corrected = convertHorizontalToEquatorial(rafDate, obs, { alt: horizontal.alt, az: horizontal.az });
        if (Number.isFinite(corrected.ra) && Number.isFinite(corrected.dec)) {
          controller.setLook(corrected.ra, corrected.dec);
        }
      }
      lastEphemerisDateRef.current = rafDate;

      if (nowMs - lastEphemerisFrameMsRef.current >= EPHEMERIS_INTERVAL_MS) {
        lastEphemerisFrameMsRef.current = nowMs;
        setDisplayedDate(rafDate);

        const sunCoord = getSolarEquatorialCoordinate(rafDate);
        const sunHorizontal = convertEquatorialToHorizontal(rafDate, obs, sunCoord);
        updateAtmosphere(
          refs2.atmosphere,
          { ra: sunCoord.ra, dec: sunCoord.dec, altitudeDeg: sunHorizontal.alt },
          refs2.starsCloud,
          refs2.zenithVec
        );
        // Même seuil de crépuscule que les étoiles (voir updateAtmosphere), mais DsoLayer n'est pas
        // couplé à AtmosphereLayer (pas de dépendance croisée entre les deux) : écriture directe de
        // l'uniform ici plutôt que d'élargir la signature d'updateAtmosphere pour un seul champ.
        const dsoMaterial = refs2.dsoCloud.material as THREE.ShaderMaterial;
        if (dsoMaterial.uniforms?.uSunAlt) dsoMaterial.uniforms.uSunAlt.value = sunHorizontal.alt;

        orientGroundToHorizon(refs2.ground, obs, rafDate);
        orientAzGridToHorizon(refs2.azGrid, obs, rafDate);
        const zenithEq = convertHorizontalToEquatorial(rafDate, obs, { alt: 90, az: 0 });
        refs2.zenithVec.copy(raDecToVec3(zenithEq.ra, zenithEq.dec, 1).normalize());
        controller.setZenith(refs2.zenithVec);

        // Bascules de couches (phase 7) : simple affectation de `.visible, pas besoin d'un rythme plus
        // fin que l'éphéméride (imperceptible, un réglage n'est pas un geste continu).
        const layerVisibility = layerVisibilityRef.current;
        // Mode "constellation centrée" (par défaut, retour utilisateur) : au lieu des 88 à la fois,
        // seule celle pointée par le centre de la caméra (+ sa limite) est montrée, recalculée ICI
        // (pas à chaque frame — `getConstellation` est un lookup, pas un calcul coûteux, mais inutile
        // de le refaire plus vite que l'éphéméride, un pan n'a pas besoin de cette précision).
        if (layerVisibility.constellationFocusMode) {
          refs2.focusedConstellation.update(controller.lookRa, controller.lookDec);
          refs2.constellationLines.visible = false;
          refs2.constellationLabels.visible = false;
          refs2.constellationBoundaries.visible = false;
          refs2.focusedConstellation.linesGroup.visible = layerVisibility.constellationLines;
          refs2.focusedConstellation.boundaryGroup.visible = layerVisibility.constellationBoundaries;
          refs2.focusedConstellation.labelGroup.visible = layerVisibility.constellationNames;
        } else {
          refs2.constellationLines.visible = layerVisibility.constellationLines;
          refs2.constellationLabels.visible = layerVisibility.constellationNames;
          refs2.constellationBoundaries.visible = layerVisibility.constellationBoundaries;
          refs2.focusedConstellation.linesGroup.visible = false;
          refs2.focusedConstellation.boundaryGroup.visible = false;
          refs2.focusedConstellation.labelGroup.visible = false;
        }
        refs2.eqGrid.visible = layerVisibility.eqGrid;
        refs2.azGrid.visible = layerVisibility.azGrid;
        refs2.ground.visible = layerVisibility.ground;
        refs2.atmosphere.visible = layerVisibility.atmosphere;
        updateBackgroundLayer(refs2.background, sunHorizontal.alt, layerVisibility.atmosphere);
        // Étoiles/DSO toujours présents (retour utilisateur) : c'est l'atmosphère, pas leur propre
        // seuil de crépuscule, qui simule leur disparition de jour — ce uniform (lu par les deux
        // shaders, voir StarsLayer.ts/DsoLayer.ts) court-circuite ce seuil quand la couche est
        // désactivée, pour qu'on les voie même en plein jour.
        const atmosphereOn = layerVisibility.atmosphere ? 1 : 0;
        const starsMaterial = refs2.starsCloud.material as THREE.ShaderMaterial;
        if (starsMaterial.uniforms?.uAtmosphereOn) starsMaterial.uniforms.uAtmosphereOn.value = atmosphereOn;
        if (dsoMaterial.uniforms?.uAtmosphereOn) dsoMaterial.uniforms.uAtmosphereOn.value = atmosphereOn;
        updateDsoImageSkyFade(refs2.dsoImages, sunHorizontal.alt, atmosphereOn);

        const solarSystemSnapshot = computeSolarSystemSnapshot(rafDate, obs);
        updateSolarSystemLayer(refs2.solarSystem, solarSystemSnapshot);
        solarSystemSnapshotRef.current = solarSystemSnapshot;
        // Position des étiquettes (pas leur orientation caméra/échelle, voir plus bas) : ne dépend
        // que du snapshot qu'on vient de recalculer, inutile de le refaire à 60 fps.
        updateSolarSystemLabelPositions(refs2.solarSystemLabels, solarSystemSnapshot);

        // Ne dépend que de la date/du lieu (pas de la caméra) : recalculée au rythme de l'éphéméride,
        // comme sur `main` — le billboard (orientation caméra, lui à 60 fps) est séparé plus bas.
        updateCompassPositions(refs2.compass, obs, rafDate);
      }

      // La caméra doit être à jour AVANT de projeter les étiquettes (sinon elles sont projetées avec
      // l'orientation de la frame PRÉCÉDENTE, un décalage visible en plus du throttle ci-dessus).
      controller.applyToCamera(refs2.camera);
      // `applyToCamera` (lookAt + updateProjectionMatrix) ne touche PAS `camera.matrixWorld`/
      // `matrixWorldInverse` — en temps normal, seul `renderer.render()` les recalcule, mais ça
      // n'arrive qu'à la fin de cette boucle, APRÈS nos projections 2D (`projectRaDecToScreen`, qui
      // utilise `Vector3.project(camera)`, lequel lit `matrixWorldInverse`). Sans cet appel, chaque
      // étiquette/le marqueur de sélection se projette avec la matrice de la frame PRÉCÉDENTE — un
      // retard constant d'une frame, très visible comme un effet "élastique" pendant l'inertie du pan
      // (rapporté par l'utilisateur). `updateMatrixWorld()` la recalcule immédiatement, sans attendre
      // le rendu.
      refs2.camera.updateMatrixWorld();
      // Même raison que pour la caméra : l'orientation de la grille azimutale change à chaque tick
      // d'éphéméride (voir orientAzGridToHorizon) mais son `matrixWorld` ne se rafraîchit normalement
      // qu'au rendu, APRÈS les étiquettes de coordonnées de bord (gridLabels.update, plus bas) — sans
      // cet appel, ses chiffres resteraient affichés avec la rotation de la frame précédente.
      refs2.eqGrid.updateMatrixWorld();
      refs2.azGrid.updateMatrixWorld();

      // ── Texte bitmap 3D (constellations + boussole + coordonnées de grille + système solaire) ────
      // À CHAQUE frame, comme sur `main` : ce ne sont que des écritures de propriété (position/
      // quaternion/échelle/visible) sur des meshes déjà construits, sans passer par React — voir le
      // commentaire en tête d'utils/BitmapText.ts. Plus aucune étiquette ne passe par un overlay
      // `<Text>` React (saccadé, voir retour utilisateur) : les noms traduits/accentués (ex. "Vénus")
      // sont repliés en ASCII à la construction du mesh (`foldToAsciiForBitmapFont`, voir
      // SolarSystemLayer.ts), pas évités en gardant un chemin de rendu séparé.
      updateConstellationLabelSizes(refs2.constellationLabels, refs2.camera, refs2.zenithVec, layerVisibilityRef.current.ground);
      refs2.focusedConstellation.updateLabelBillboard(refs2.camera);
      updateCompassBillboard(refs2.compass, refs2.camera);
      updateSolarSystemLabelBillboard(refs2.solarSystemLabels, refs2.camera, refs2.zenithVec);
      updateDsoOutlineLabels(refs2.dsoOutlines.labels, refs2.camera, refs2.zenithVec, layerVisibilityRef.current.ground);
      if (refs2.eqGrid.visible || refs2.azGrid.visible) {
        refs2.gridLabels.update(
          refs2.camera,
          refs2.eqGrid.visible,
          refs2.azGrid.visible,
          refs2.azGrid,
          obs,
          rafDate,
          refs2.zenithVec,
          layerVisibilityRef.current.ground
        );
      } else {
        refs2.gridLabels.eqLabelsGroup.visible = false;
        refs2.gridLabels.azLabelsGroup.visible = false;
      }

      // ── Marqueur de sélection (phase 5) ─────────────────────────────────────────────────────────
      // Reprojeté à CHAQUE frame (pas throttlé) : un seul point, négligeable, et un corps du système
      // solaire sélectionné bouge en continu si l'horloge est en lecture.
      const selected = selectedRef.current;
      if (selected) {
        const coord =
          selected.kind === "solar_system" ? solarSystemSnapshotRef.current[selected.bodyId] : selected.object.position ?? undefined;
        const direction = coord ? raDecToVec3(coord.ra, coord.dec, 1).normalize() : null;
        const aboveHorizon = !!coord && !!direction && direction.dot(refs2.zenithVec) >= 0;
        const point = aboveHorizon
          ? projectRaDecToScreen(refs2.camera, coord!.ra, coord!.dec, glViewWidthLogicalRef.current, refs2.glViewHeight / PixelRatio.get())
          : null;
        selectionPoint.value = point ? { x: point.x, y: point.y, visible: true } : { ...selectionPoint.value, visible: false };
      }

      refs2.renderer.render(refs2.scene, refs2.camera);
      gl.endFrameEXP();
    };
    loop();
  }, []);

  // `.runOnJS(true)` : indispensable ici — par défaut (Reanimated 4 + react-native-worklets), ces
  // callbacks tournent sur le UI runtime comme des worklets, et plantent ("Tried to synchronously
  // call a Remote Function") dès qu'ils touchent un objet JS normal non-worklet (notre
  // `CameraController`, les refs `sceneRef`/`prevTranslationRef`, les fonctions importées de
  // PanHandler/PinchHandler). Contrairement à ZoomableImage/Model3DViewer (shared values
  // Reanimated, donc worklet-safe), la caméra du planétarium est un état JS classique partagé avec
  // la boucle RAF — on ramène volontairement ces gestes sur le thread JS plutôt que de réécrire
  // toute la couche caméra en shared values.
  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart((event) => {
      if (sceneRef.current) onPanStart(event, sceneRef.current.controller);
      prevTranslationRef.current = { x: 0, y: 0 };
    })
    .onChange((event) => {
      if (sceneRef.current) onPanChange(event, sceneRef.current.controller, glViewWidthLogicalRef.current, prevTranslationRef.current);
    })
    .onEnd((event) => {
      if (sceneRef.current) onPanEnd(event, sceneRef.current.controller);
    });

  const pinchGesture = Gesture.Pinch()
    .runOnJS(true)
    .onTouchesDown((event) => onPinchDown(event))
    .onTouchesMove((event) => {
      if (!sceneRef.current) return;
      // Même calcul que le marqueur de sélection (RAF loop ci-dessus) : position courante de
      // l'objet sélectionné, mobile pour le système solaire — voir le commentaire de onPinchMove.
      const selected = selectedRef.current;
      const coord = selected
        ? selected.kind === "solar_system"
          ? solarSystemSnapshotRef.current[selected.bodyId]
          : selected.object.position ?? null
        : null;
      onPinchMove(event, sceneRef.current.controller, coord);
    });

  // `Gesture.Race` (pas `Simultaneous`) entre le tap et pan/pinch : un tap s'active vite sur un
  // appui court et quasi immobile, un pan a besoin d'un minimum de déplacement pour s'activer — le
  // premier des deux à s'activer "gagne" et annule l'autre, exactement le comportement voulu
  // (sélectionner sans jamais déclencher un petit pan parasite, et inversement).
  const tapGesture = Gesture.Tap()
    .runOnJS(true)
    .onEnd((event) => handleTap(event.x, event.y));

  const composedGestures = Gesture.Race(tapGesture, Gesture.Simultaneous(panGesture, pinchGesture));

  if (!observer) {
    return (
      <View style={[styles.screen, styles.loaderOverlay]}>
        <ActivityIndicator size="large" color={app_colors.white} />
      </View>
    );
  }

  return (
    <View
      style={styles.screen}
      onLayout={(event) => {
        // Lire `layout` tout de suite : RN recycle l'objet évènement synthétique après ce callback,
        // le relire plus tard (ex: dans le lazy updater de `setLayoutSize`) renvoie `nativeEvent: null`.
        const { width, height } = event.nativeEvent.layout;
        setLayoutSize((previous) => previous ?? { width, height });
      }}
    >
      {layoutSize && (
        <GestureDetector gesture={composedGestures}>
          <GLView key={glKey} style={{ width: layoutSize.width, height: layoutSize.height }} onContextCreate={onContextCreate} />
        </GestureDetector>
      )}

      <SelectionMarker point={selectionPoint} />

      {isLoading && (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="large" color={app_colors.white} />
        </View>
      )}

      {!isLoading && (
        <TimeControlPanel
          expanded={timePanelExpanded}
          dateLabel={formatDate(displayedDate).format("DD/MM/YYYY HH:mm:ss")}
          isPlaying={isPlaying}
          onTogglePlay={togglePlay}
          onAdjust={adjustTime}
          onReset={resetToNow}
          bottom={insets.bottom + 20}
        />
      )}

      <FieldOfViewOverlay
        fieldOfView={fieldOfView}
        cameraFovDeg={cameraFovShared}
        viewportWidth={layoutSize?.width ?? 0}
        viewportHeight={layoutSize?.height ?? 0}
      />

      {/* Discret, à la Stellarium : juste de quoi remarquer qu'une photo de DSO charge encore en
          arrière-plan (nom + spinner, opacité réduite) — ni bloquant ni lié au chargement initial
          de la scène (isLoading, lui plein écran). Un seul nom affiché (le dernier entré, voir
          createDsoImageLayer) + un compteur "+N" s'il y en a d'autres en vol en même temps. */}
      {!isLoading && pendingImageLabels.length > 0 && (
        <View style={[styles.backgroundLoader, { bottom: insets.bottom + 16, right: insets.right + 16 }]} pointerEvents="none">
          <Text style={styles.backgroundLoader.label}>
            {pendingImageLabels[pendingImageLabels.length - 1]}
            {pendingImageLabels.length > 1 ? ` +${pendingImageLabels.length - 1}` : ""}
          </Text>
          <ActivityIndicator size="small" color={app_colors.white} />
        </View>
      )}

      {selectedObject && (
        <ObjectSelectionSheet
          picked={selectedObject}
          detail={selectedDetail}
          observer={observer}
          minimized={sheetMinimized}
          onExpand={expandSheet}
          onMinimize={minimizeSheet}
          onClose={clearSelection}
          bottomInset={insets.bottom}
        />
      )}

      {!isLoading && (
        <>
          <View style={[styles.topLeftActions, { top: insets.top + 12 }]}>
            <PlanetariumIconButton icon={ChevronLeft} onPress={() => router.push("/")} />
          </View>

          <View style={[styles.topRightActions, { top: insets.top + 12 }]}>
            <View style={styles.buttonSlot}>
              {(!floatingPanelOpen || layersPanelVisible) && (
                <PlanetariumIconButton icon={Layers} active={layersPanelVisible} onPress={toggleLayersPanel} />
              )}
            </View>
            <View style={styles.buttonSlot}>
              {!floatingPanelOpen && <PlanetariumIconButton icon={Search} onPress={openSearch} />}
            </View>
            <View style={styles.buttonSlot}>
              {(!floatingPanelOpen || fieldPickerVisible) && (
                <PlanetariumIconButton icon={Telescope} active={!!selectedCombo} onPress={toggleFieldPicker} />
              )}
            </View>
            <View style={styles.buttonSlot}>
              {!floatingPanelOpen && <PlanetariumIconButton icon={Clock} active={timePanelExpanded} onPress={toggleTimePanel} />}
            </View>
          </View>
        </>
      )}

      <LayerSettingsPanel
        visible={layersPanelVisible}
        layerVisibility={layerVisibility}
        onToggle={toggleLayer}
        onClose={() => setLayersPanelVisible(false)}
        top={insets.top + 12 + (LAYERS_BUTTON_INDEX + 1) * (BUTTON_SIZE + BUTTON_GAP)}
      />

      <FieldSimulatorPicker
        visible={fieldPickerVisible}
        selectedComboId={selectedCombo?.id ?? null}
        onSelect={selectCombo}
        onClear={clearCombo}
        onClose={() => setFieldPickerVisible(false)}
        top={insets.top + 12 + (FIELD_BUTTON_INDEX + 1) * (BUTTON_SIZE + BUTTON_GAP)}
      />

      <ExploreSearchModal
        visible={searchModalVisible}
        onClose={() => setSearchModalVisible(false)}
        onSelectObject={selectFromSearchResult}
      />
    </View>
  );
};

export default ExploreScreen;
