import { app_colors, radius } from "../../../helpers/variables";

export const clocksScreenStyles = {
  statsRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
  },

  sectionHeader: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginTop: 28,
    marginBottom: 12,

    title: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      letterSpacing: 0.5,
      textTransform: "uppercase" as const,
      color: app_colors.primary.medium,
    },
  },

  worldClocksList: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
  },

  emptyText: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    paddingVertical: 12,
  },

  addButton: {
    marginTop: 10,
    borderWidth: 1,
    borderStyle: "dashed" as const,
    borderColor: app_colors.accent.main,
    borderRadius: radius.heroCard,
    paddingVertical: 14,
    alignItems: "center" as const,

    text: {
      fontFamily: "DMMonoMedium",
      fontSize: 13,
      color: app_colors.accent.main,
    },
  },

  loaderOverlay: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
};
