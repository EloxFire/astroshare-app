import { app_colors } from "../../../helpers/variables";

export const barChartStyles = {
  bars: {
    flexDirection: "row" as const,
    alignItems: "flex-end" as const,
    justifyContent: "space-between" as const,
  },

  column: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "flex-end" as const,
    height: "100%" as const,

    bar: {
      width: 10,
      borderRadius: 5,
      backgroundColor: app_colors.primary.main,

      highlighted: {
        backgroundColor: app_colors.accent.main,
      },
    },

    label: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      color: app_colors.primary.medium,
      marginTop: 8,
    },
  },
};
