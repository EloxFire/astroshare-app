import { app_colors } from "../../../../../helpers/variables";

export const nextSatellitePassWidgetStyles = {
  body: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },

  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: app_colors.accent.light,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },

  info: {
    flex: 1,
    gap: 2,
  },

  name: {
    fontFamily: "ZTNatureBold",
    fontSize: 13,
    color: app_colors.primary.main,
  },

  passLabel: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: app_colors.primary.medium,
  },

  empty: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: app_colors.primary.medium,
  },

  // Texte par-dessus la photo du satellite (ISS/CSS, voir satelliteIllustrations).
  textOnImage: {
    color: app_colors.white,
  },

  mutedTextOnImage: {
    color: app_colors.white,
    opacity: 0.8,
  },
};
