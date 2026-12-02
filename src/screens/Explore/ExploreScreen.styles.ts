import { app_colors } from "../../helpers/variables";

// Exportées : ExploreScreen calcule le décalage `top` de chaque panneau flottant (LayerSettingsPanel/
// FieldSimulatorPicker) à partir de ces mêmes valeurs, pour qu'un panneau s'ouvre exactement à la
// place de son bouton (retour utilisateur) plutôt qu'en bloc sous toute la pile.
export const BUTTON_SIZE = 44;
export const BUTTON_GAP = 10;

export const exploreScreenStyles = {
  screen: {
    flex: 1,
    backgroundColor: app_colors.black,
  },

  loaderOverlay: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: app_colors.black,
  },

  loaderText: {
    marginTop: 12,
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.white,
  },

  topLeftActions: {
    position: "absolute" as const,
    left: 16,
  },

  // Pile de boutons statiques en haut à droite (calques/recherche/champ/horloge) — pas de dock/
  // éventail animé (retour explicite de l'utilisateur). Chaque bouton vit dans un `buttonSlot` de
  // taille fixe : quand un panneau s'ouvre (voir ExploreScreen), les boutons des AUTRES outils ne
  // sont plus rendus mais leur emplacement reste réservé (flex ne retasse pas la colonne) — le bouton
  // qui reste affiché garde ainsi exactement sa position, et le panneau peut s'ancrer dessus (retour
  // utilisateur : chaque panneau doit apparaître à la place de son bouton, pas sous toute la pile).
  topRightActions: {
    position: "absolute" as const,
    right: 16,
    gap: BUTTON_GAP,
  },

  buttonSlot: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },

  // Indicateur de chargement en arrière-plan (bas à droite, voir ExploreScreen) : opacité réduite,
  // volontairement discret — ce n'est qu'un signal d'activité réseau, pas une alerte.
  backgroundLoader: {
    position: "absolute" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    opacity: 0.5,

    label: {
      fontFamily: "DMMonoRegular",
      fontSize: 11,
      color: app_colors.white,
    },
  },
};
