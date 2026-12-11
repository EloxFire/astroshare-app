import { app_colors, radius, spacing, withOpacity } from "../../../../../helpers/variables";

export const visualPlanStepStyles = {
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

  weatherBanner: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    backgroundColor: withOpacity(app_colors.yellow.main, 0.2),
    borderRadius: radius.badge32,
    padding: 12,
    marginBottom: 14,

    text: {
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: app_colors.primary.main,
      flex: 1,
    },
  },

  emptyTimeline: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    paddingVertical: 20,
  },

  // Rangée timeline : gutter (heure + pastille + liseré pointillé) à gauche, carte à droite — même
  // esprit que la maquette "Votre nuit". Le liseré (gutter.connector) est en flex:1 à l'intérieur
  // d'un gutter étiré (alignItems stretch, par défaut) sur toute la hauteur de la carte — l'espace
  // entre deux cartes est porté par card.paddingBottom (pas de marginBottom sur la carte elle-même),
  // pour que le pointillé continue sans coupure visuelle jusqu'à la pastille suivante.
  timelineRow: {
    display: "flex" as const,
    flexDirection: "row" as const,

    gutter: {
      width: 48,
      alignItems: "center" as const,

      time: {
        fontFamily: "DMMonoMedium",
        fontSize: 11,
        color: app_colors.primary.medium,
        marginBottom: 6,
      },

      dot: {
        width: 11,
        height: 11,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: app_colors.accent.light,
        backgroundColor: app_colors.white,

        past: {
          backgroundColor: app_colors.accent.main,
          borderColor: app_colors.accent.main,
        },
        current: {
          backgroundColor: app_colors.yellow.main,
          borderColor: app_colors.yellow.main,
        },
      },

      connector: {
        flex: 1,
        width: 0,
        marginTop: 4,
        borderLeftWidth: 2,
        borderStyle: "dotted" as const,
        borderColor: app_colors.accent.light,
      },
    },

    card: {
      flex: 1,
      paddingBottom: 10,
    },
  },
};
