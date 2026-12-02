import { app_colors, spacing, withOpacity } from "../../../../helpers/variables";

export const achievementsScreenStyles = {
  progressCard: {
    marginHorizontal: spacing.screen.horizontal,
    marginTop: 10,
    padding: 16,
    borderRadius: 20,
    backgroundColor: app_colors.primary.main,

    title: {
      fontFamily: "ZTNatureBold",
      fontSize: 16,
      color: app_colors.white,
      marginBottom: 12,
    },

    gaugeNumber: {
      fontFamily: "ZTNatureBold",
      fontSize: 22,
      color: app_colors.yellow.main,
    },

    gaugeCaption: {
      fontFamily: "DMMonoRegular",
      fontSize: 11,
      color: withOpacity(app_colors.white, 0.6),
    },
  },

  tabs: {
    marginTop: 20,
  },

  section: {
    marginTop: 20,

    header: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "space-between" as const,
      marginBottom: 10,

      title: {
        fontFamily: "DMMonoMedium",
        fontSize: 12,
        textTransform: "uppercase" as const,
        color: app_colors.primary.medium,
      },

      count: {
        fontFamily: "DMMonoMedium",
        fontSize: 12,
        color: app_colors.accent.main,
      },
    },

    list: {
      gap: 10,
    },
  },

  solarGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 14,

    cell: {
      width: "17%" as const,
      alignItems: "center" as const,

      circle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        backgroundColor: app_colors.accent.light,

        unlocked: {
          backgroundColor: withOpacity(app_colors.primary.main, 0.05),
        },

        locked: {
          borderWidth: 1,
          borderStyle: "dashed" as const,
          borderColor: app_colors.primary.light,
          backgroundColor: "transparent",
        },
      },

      label: {
        fontFamily: "DMMonoMedium",
        fontSize: 10,
        color: app_colors.primary.main,
        marginTop: 6,
        textAlign: "center" as const,

        locked: {
          color: app_colors.primary.light,
        },
      },
    },
  },
};
