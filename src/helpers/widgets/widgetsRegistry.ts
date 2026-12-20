import { ComponentType } from "react";
import { CameraIcon, ClockIcon, Cloud, Compass, Gauge, LucideIcon, MoonIcon, Rocket, Satellite, Sun } from "lucide-react-native";
import { HomeWidgetId, HomeWidgetSize } from "../../types/widgets/HomeWidget";
import ObservabilityScoreWidget from "../../screens/Home/components/widgets/ObservabilityScoreWidget/ObservabilityScoreWidget";
import MoonRecapWidget from "../../screens/Home/components/widgets/MoonRecapWidget/MoonRecapWidget";
import AuroraKpWidget from "../../screens/Home/components/widgets/AuroraKpWidget/AuroraKpWidget";
import PolarScopeWidget from "../../screens/Home/components/widgets/PolarScopeWidget/PolarScopeWidget";
import ClockWidget from "../../screens/Home/components/widgets/ClockWidget/ClockWidget";
import WeatherWidget from "../../screens/Home/components/widgets/WeatherWidget/WeatherWidget";
import NextSatellitePassWidget from "../../screens/Home/components/widgets/NextSatellitePassWidget/NextSatellitePassWidget";
import NextLaunchWidget from "../../screens/Home/components/widgets/NextLaunchWidget/NextLaunchWidget";
import ApodWidget from "../../screens/Home/components/widgets/ApodWidget/ApodWidget";

export type HomeWidgetDefinition = {
  id: HomeWidgetId;
  size: HomeWidgetSize;
  // Même icône que celle passée à WidgetCard dans le composant du widget — dupliquée ici pour que
  // CustomizeWidgetsScreen puisse l'afficher sans monter le widget lui-même (qui irait chercher
  // ses propres données juste pour un réglage).
  icon: LucideIcon;
  // Namespace `home/widgets`, clé `<id>.title` : affichée à la fois dans l'en-tête du widget
  // (voir WidgetCard) et dans la liste de CustomizeWidgetsScreen — un seul endroit à traduire.
  titleKey: string;
  Component: ComponentType;
};

// Registre central des widgets de l'accueil : une entrée ici + un id ajouté à HOME_WIDGET_IDS
// (types/widgets/HomeWidget.ts) suffit pour qu'un nouveau widget apparaisse à la fois dans la
// grille (WidgetGrid) et dans l'écran de personnalisation (CustomizeWidgetsScreen) — aucune autre
// liste à tenir à jour. Cette liste importe chaque composant de widget : volontairement séparée
// de `types/widgets/HomeWidget.ts` (ids/préférences, voir mergeHomeWidgetPreferences), que
// `userData.store.ts` peut ainsi importer sans tirer tout l'arbre de composants.
export const HOME_WIDGETS_REGISTRY: HomeWidgetDefinition[] = [
  { id: "observabilityScore", size: "1x1", icon: Gauge, titleKey: "observabilityScore.title", Component: ObservabilityScoreWidget },
  { id: "moonRecap", size: "1x1", icon: MoonIcon, titleKey: "moonRecap.title", Component: MoonRecapWidget },
  { id: "auroraKp", size: "1x1", icon: Sun, titleKey: "auroraKp.title", Component: AuroraKpWidget },
  { id: "polarScope", size: "1x1", icon: Compass, titleKey: "polarScope.title", Component: PolarScopeWidget },
  { id: "clock", size: "1x1", icon: ClockIcon, titleKey: "clock.title", Component: ClockWidget },
  { id: "weather", size: "1x1", icon: Cloud, titleKey: "weather.title", Component: WeatherWidget },
  { id: "nextSatellitePass", size: "2x1", icon: Satellite, titleKey: "nextSatellitePass.title", Component: NextSatellitePassWidget },
  { id: "nextLaunch", size: "2x1", icon: Rocket, titleKey: "nextLaunch.title", Component: NextLaunchWidget },
  { id: "apod", size: "2x2", icon: CameraIcon, titleKey: "apod.title", Component: ApodWidget },
];
