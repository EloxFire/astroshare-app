import { app_colors, radius, withOpacity } from "../../../../../helpers/variables";

export const proComparisonTableStyles = {
  table: {
    backgroundColor: app_colors.white,
    borderRadius: radius.mediumCard,
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    overflow: "hidden" as const,
  },

  headerRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: withOpacity(app_colors.primary.main, 0.05),
    paddingVertical: 8,
    paddingHorizontal: 12,

    label: {
      flex: 1,
    },

    free: {
      width: 64,
      textAlign: "center" as const,
      fontFamily: "DMMonoMedium",
      fontSize: 10,
      color: app_colors.primary.medium,
    },

    pro: {
      width: 64,
      textAlign: "center" as const,
      fontFamily: "DMMonoMedium",
      fontSize: 10,
      color: app_colors.white,
      backgroundColor: app_colors.primary.main,
      borderRadius: radius.pill,
      paddingVertical: 2,
      overflow: "hidden" as const,
    },
  },

  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: app_colors.primary.light,

    label: {
      flex: 1,
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: app_colors.primary.main,
    },

    value: {
      width: 64,
      textAlign: "center" as const,
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: app_colors.primary.medium,
    },

    proValue: {
      width: 64,
      textAlign: "center" as const,
      fontFamily: "DMMonoMedium",
      fontSize: 12,
      color: app_colors.accent.main,
    },
  },
};
