import { app_colors } from "../../../helpers/variables";

export const radarChartStyles = {
  container: {
    alignSelf: "center" as const,
  },

  label: {
    position: "absolute" as const,
    fontFamily: "DMMonoMedium",
    fontSize: 11,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
  },

  value: {
    position: "absolute" as const,
    fontFamily: "ZTNatureBold",
    fontSize: 12,
    color: app_colors.accent.main,
    textAlign: "center" as const,
  },
};
