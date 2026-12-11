import { app_colors, radius, spacing, withOpacity } from "../../../../../helpers/variables";

export const astrophotoPlanStepStyles = {
  // Bloc sombre (même esprit que ProfileScreen.header) : prolonge visuellement le ScreenHeader
  // `main` (fond primary.main identique, sans titre) rendu juste au-dessus par NightPlannerScreen —
  // seul le bas est arrondi, pour une seule zone sombre continue avec ce header générique.
  header: {
    backgroundColor: app_colors.primary.main,
    borderBottomLeftRadius: radius.heroCard,
    borderBottomRightRadius: radius.heroCard,
    paddingHorizontal: spacing.screen.horizontal,
    paddingBottom: 18,
    gap: 8,

    backRow: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 6,
      marginBottom: 2,

      text: {
        fontFamily: "DMMonoRegular",
        fontSize: 12,
        color: withOpacity(app_colors.white, 0.85),
      },
    },

    overline: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      letterSpacing: 0.5,
      color: withOpacity(app_colors.white, 0.75),
    },

    title: {
      fontFamily: "ZTNatureBold",
      fontSize: 24,
      lineHeight: 28,
      color: app_colors.white,
    },

    pills: {
      display: "flex" as const,
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: 8,
      marginTop: 2,
    },
  },

  target: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
    backgroundColor: app_colors.white,
    borderRadius: radius.heroCard,
    borderWidth: 1,
    borderColor: app_colors.accent.light,
    padding: 12,
    marginBottom: 10,

    header: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 12,

      texts: {
        flex: 1,
        display: "flex" as const,
        flexDirection: "column" as const,
        gap: 6,
        alignItems: "flex-start" as const,

        title: {
          fontFamily: "ZTNatureBold",
          fontSize: 15,
          color: app_colors.primary.main,
        },
      },
    },

    checkButton: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: 4,
      backgroundColor: withOpacity(app_colors.accent.main, 0.14),
      borderRadius: radius.badge32,
      paddingVertical: 8,

      text: {
        fontFamily: "DMMonoMedium",
        fontSize: 11,
        color: app_colors.accent.main,
      },
    },
  },

  emptyTargets: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    paddingVertical: 20,
  },

  ganttSection: {
    marginBottom: 20,
  },
};
