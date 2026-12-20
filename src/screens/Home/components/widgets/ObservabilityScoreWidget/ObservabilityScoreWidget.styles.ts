import { app_colors } from "../../../../../helpers/variables";

export const observabilityScoreWidgetStyles = {
  body: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 4,
  },

  gaugeValue: {
    fontFamily: "ZTNatureBold",
    fontSize: 13,
    color: app_colors.primary.main,
  },

  verdict: {
    fontFamily: "DMMonoMedium",
    fontSize: 10,
    textAlign: "center" as const,
    maxWidth: "100%" as const,
  },
};
