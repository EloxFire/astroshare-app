import { app_colors, radius, withOpacity } from "../../../helpers/variables";

export const achievementCardStyles = {
  card: {
    borderRadius: radius.heroCard,
    padding: 12,
    backgroundColor: app_colors.white,
    borderWidth: 1,
    borderColor: app_colors.accent.light,

    unlocked: {
      backgroundColor: app_colors.primary.main,
      borderWidth: 0,
    },

    locked: {
      backgroundColor: "transparent",
      borderStyle: "dashed" as const,
      borderColor: app_colors.primary.light,
    },

    row: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 10,
    },

    badge: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      backgroundColor: app_colors.accent.light,

      unlocked: {
        backgroundColor: app_colors.yellow.main,
      },

      locked: {
        backgroundColor: withOpacity(app_colors.primary.main, 0.08),
      },
    },

    texts: {
      flex: 1,

      title: {
        fontFamily: "ZTNatureBold",
        fontSize: 14,
        color: app_colors.primary.main,

        unlocked: { color: app_colors.white },
        locked: { color: app_colors.primary.medium },
      },

      description: {
        fontFamily: "DMMonoRegular",
        fontSize: 11,
        color: app_colors.primary.medium,
        marginTop: 2,

        unlocked: { color: withOpacity(app_colors.white, 0.7) },
        locked: { color: app_colors.primary.medium },
      },
    },

    fraction: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      color: app_colors.accent.main,
    },

    progressBar: {
      height: 6,
      borderRadius: radius.heroCard,
      backgroundColor: app_colors.accent.light,
      marginTop: 10,

      fill: {
        height: 6,
        borderRadius: radius.heroCard,
        backgroundColor: app_colors.accent.main,
      },
    },
  },
};
