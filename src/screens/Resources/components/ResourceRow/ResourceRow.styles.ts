import { app_colors } from "../../../../helpers/variables";
import { globalStyles } from "../../../../helpers/globalStyles";

export const resourceRowStyles = {
  row: {
    ...globalStyles.defaultCard,
    gap: 6,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 14,
    color: app_colors.primary.main,
  },

  description: {
    fontFamily: "DMMonoRegular",
    fontSize: 11.5,
    color: app_colors.primary.medium,
  },

  badgesRow: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 6,
    marginTop: 4,
  },

  offlineIndicator: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
  },

  offlineIndicatorText: {
    fontFamily: "DMMonoMedium",
    fontSize: 9,
    color: app_colors.green.main,
  },
};
