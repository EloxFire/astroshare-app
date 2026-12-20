import { app_colors } from "../../../../helpers/variables";
import { globalStyles } from "../../../../helpers/globalStyles";

export const recentResourceRowStyles = {
  row: {
    ...globalStyles.defaultCard,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
  },

  texts: {
    flex: 1,
    gap: 3,
  },

  category: {
    fontFamily: "DMMonoMedium",
    fontSize: 9,
    letterSpacing: 9 * 0.1,
    textTransform: "uppercase" as const,
    color: app_colors.accent.main,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 13.5,
    color: app_colors.primary.main,
  },

  meta: {
    fontFamily: "DMMonoRegular",
    fontSize: 10.5,
    color: app_colors.primary.medium,
  },

  offline: {
    color: app_colors.green.main,
  },
};
