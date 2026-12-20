// Widgets de l'accueil (HomeScreen) — voir src/helpers/widgets/widgetsRegistry.tsx pour le
// registre complet et src/helpers/widgets/widgetGrid.ts pour leur agencement en grille.

// "LxH" en unités de grille (2 colonnes) : 1x1 = petite tuile carrée, 2x1 = pleine largeur sur une
// ligne, 1x2 = demi-largeur sur deux lignes, 2x2 = pleine largeur sur deux lignes.
export type HomeWidgetSize = "1x1" | "2x1" | "1x2" | "2x2";

export const HOME_WIDGET_IDS = ["observabilityScore", "moonRecap", "auroraKp", "polarScope", "clock", "weather", "nextSatellitePass", "nextLaunch", "apod"] as const;

export type HomeWidgetId = (typeof HOME_WIDGET_IDS)[number];

// Réglage propre au widget nextSatellitePass (voir CustomizeWidgetsScreen) : station surveillée,
// ISS ou CSS — absent : comportement par défaut du widget (ISS, ou le premier satellite suivi en
// PRO, voir NextSatellitePassWidget). Un champ dédié plutôt qu'une structure de config générique :
// c'est le seul widget à en avoir besoin pour l'instant, pas la peine d'anticiper les suivants.
export type SatelliteWidgetChoice = "iss" | "css";

// Un widget par entrée, dans l'ordre choisi par l'utilisateur (CustomizeWidgetsScreen) — l'ordre du
// tableau EST l'ordre d'affichage, pas de champ `position` séparé à garder synchronisé.
export type HomeWidgetPreference = {
  id: HomeWidgetId;
  enabled: boolean;
  satelliteChoice?: SatelliteWidgetChoice;
  // Taille choisie par l'utilisateur (CustomizeWidgetsScreen, "redimensionner") — absent : taille
  // par défaut du registre (HOME_WIDGETS_REGISTRY). Permet de combler les trous que laisse parfois
  // packWidgets (ex: un 1x1 seul en fin de grille à côté d'une case vide) en passant ce widget-là en
  // 2x1. Chaque widget accepte n'importe laquelle des 4 tailles (tous dimensionnés en flex, voir
  // WidgetCard) : pas de liste de tailles "autorisées" par widget à maintenir en plus.
  size?: HomeWidgetSize;
};

// Tous activés, dans l'ordre de HOME_WIDGET_IDS — valeur par défaut du store (userData.store.ts)
// pour un compte qui n'a jamais ouvert CustomizeWidgetsScreen.
export const getDefaultHomeWidgetPreferences = (): HomeWidgetPreference[] => HOME_WIDGET_IDS.map((id) => ({ id, enabled: true }));

// `stored` peut être en retard sur HOME_WIDGET_IDS (widget ajouté après l'installation de
// l'utilisateur) ou en avance (widget retiré depuis) : les ids inconnus sont filtrés, les
// manquants ajoutés à la fin et activés par défaut — jamais besoin d'une migration de store
// quand la liste de widgets change. Volontairement indépendant du registre de composants
// (widgetsRegistry.ts, qui importe chaque widget) pour que ce fichier de types reste léger à
// importer depuis le store.
export const mergeHomeWidgetPreferences = (stored: HomeWidgetPreference[]): HomeWidgetPreference[] => {
  const knownIds = new Set(stored.map((entry) => entry.id));
  const missing = HOME_WIDGET_IDS.filter((id) => !knownIds.has(id)).map((id) => ({ id, enabled: true }));
  const stillValid = stored.filter((entry) => (HOME_WIDGET_IDS as readonly string[]).includes(entry.id));
  return [...stillValid, ...missing];
};
