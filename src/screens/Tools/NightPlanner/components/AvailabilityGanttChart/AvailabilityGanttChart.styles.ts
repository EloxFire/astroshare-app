import { app_colors, radius, withOpacity } from "../../../../../helpers/variables";

export const availabilityGanttChartStyles = {
  container: {
    backgroundColor: app_colors.primary.main,
    borderRadius: radius.heroCard,
    padding: 14,
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 14,
  },

  header: {
    display: "flex" as const,
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,

    title: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      letterSpacing: 0.5,
      textTransform: "uppercase" as const,
      color: app_colors.grey,
    },
  },

  rows: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 12,
  },

  row: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 4,

    label: {
      fontFamily: "ZTNatureBold",
      fontSize: 12,
      color: app_colors.white,
    },

    track: {
      height: 20,
      borderRadius: 10,
      backgroundColor: withOpacity(app_colors.white, 0.1),
      overflow: "hidden" as const,
      position: "relative" as const,
    },

    segment: {
      position: "absolute" as const,
      top: 0,
      bottom: 0,
      backgroundColor: app_colors.accent.main,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      paddingHorizontal: 4,

      text: {
        fontFamily: "DMMonoMedium",
        fontSize: 9.5,
        color: app_colors.white,
      },
    },

    segmentDim: {
      backgroundColor: withOpacity(app_colors.yellow.main, 0.5),
    },
  },

  axis: {
    display: "flex" as const,
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,

    label: {
      fontFamily: "DMMonoRegular",
      fontSize: 10,
      color: withOpacity(app_colors.white, 0.6),
    },
  },
};
