import { app_colors } from "../../../../../helpers/variables";

export const moonRecapWidgetStyles = {
  body: {
    flex: 1,
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
  },

  texts: {
    flex: 1,
    gap: 1,
  },

  illumination: {
    fontFamily: "ZTNatureBold",
    fontSize: 18,
    color: app_colors.primary.main,
  },

  phaseLabel: {
    fontFamily: "DMMonoRegular",
    fontSize: 10,
    lineHeight: 10 * 1.2,
    color: app_colors.primary.medium,
  },

  nextFullMoon: {
    fontFamily: "DMMonoRegular",
    fontSize: 10,
    color: app_colors.accent.main,
  },
};
