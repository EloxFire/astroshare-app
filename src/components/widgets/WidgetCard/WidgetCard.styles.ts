import { app_colors, radius } from "../../../helpers/variables";

export const widgetCardStyles = {
  touchable: {
    flex: 1,
  },

  card: {
    flex: 1,
    backgroundColor: app_colors.white,
    borderRadius: radius.mediumCard,
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    padding: 10,
    gap: 6,
    overflow: "hidden" as const,
  },

  // Widget à photo de fond (ex: ApodWidget) : plus de bordure/fond clair, l'image occupe toute la
  // carte — voir `backgroundImage` sur WidgetCard.
  cardWithBackground: {
    borderWidth: 0,
    backgroundColor: app_colors.primary.main,
  },

  // Voile sombre entre l'image et le contenu (en-tête + texte), pour qu'ils restent lisibles
  // quelle que soit la photo du jour.
  backgroundScrim: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },

  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 5,
  },

  title: {
    flex: 1,
    fontFamily: "DMMonoMedium",
    fontSize: 10.5,
    letterSpacing: 10.5 * 0.05,
    textTransform: "uppercase" as const,
    color: app_colors.primary.medium,
  },

  titleOnImage: {
    color: app_colors.white,
  },

  content: {
    flex: 1,
  },

  // Pas de vrai flou (expo-blur serait une nouvelle dépendance native) : un voile sombre
  // translucide par-dessus le contenu, assez proche de ce que fait déjà LockedFeatureCard sur une
  // image de fond.
  contentLocked: {
    opacity: 0.35,
  },

  lockOverlay: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "rgba(0, 0, 0, 0.25)",
  },
};
