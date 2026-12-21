import { app_colors } from "../../../../../helpers/variables";

export const nextLaunchWidgetStyles = {
  // Fond image plein cadre géré par WidgetCard (photo du lanceur si dispo) : le corps n'a plus qu'à
  // répartir le compte à rebours en haut et le nom/agence en bas, par-dessus la photo.
  body: {
    flex: 1,
    justifyContent: "space-between" as const,
  },

  topRow: {
    alignItems: "flex-end" as const,
  },

  bottomRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "flex-end" as const,
    gap: 1,
  },

  name: {
    fontFamily: "ZTNatureBold",
    fontSize: 18,
    color: app_colors.primary.main,
  },

  provider: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: app_colors.primary.medium,
  },

  empty: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: app_colors.primary.medium,
  },

  countdownRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
  },

  countdown: {
    fontFamily: "DMMonoMedium",
    fontSize: 14,
    color: app_colors.accent.main,
  },

  // Texte par-dessus la photo du lanceur (voir `onImage` dans NextLaunchWidget).
  textOnImage: {
    color: app_colors.white,
  },

  mutedTextOnImage: {
    color: app_colors.yellow.main,
  },
};
