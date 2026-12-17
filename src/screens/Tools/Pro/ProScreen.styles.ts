import { app_colors, radius, spacing, withOpacity } from "../../../helpers/variables";

export const proScreenStyles = {
  // Bloc badge/titre/offres/CTA sur fond sombre, arrondi en bas — même pattern que
  // objectDetailsScreenStyles.heroHeader (ObjectDetailsScreen), posé en premier enfant
  // de ScrollHeader avec `roundedBottom` + `roundedFadeColor` assorti.
  heroPanel: {
    backgroundColor: app_colors.primary.main,
    paddingHorizontal: spacing.screen.horizontal,
    paddingBottom: 24,
    paddingTop: 16,
    borderBottomLeftRadius: radius.heroCard,
    borderBottomRightRadius: radius.heroCard,
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 16,

    badge: {
      alignSelf: "flex-start" as const,
    },

    title: {
      fontFamily: "ZTNatureBold",
      fontSize: 28,
      lineHeight: 32,
      color: app_colors.white,
      marginTop: 4,
    },

    subtitle: {
      fontFamily: "DMMonoRegular",
      fontSize: 13,
      color: withOpacity(app_colors.white, 0.7),
    },
  },

  restoreLinkContainer: {
    display: "flex" as const,
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    paddingHorizontal: spacing.screen.horizontal,
  },

  restoreLink: {
    paddingHorizontal: spacing.screen.horizontal,

    text: {
      fontFamily: "DMMonoMedium",
      fontSize: 12,
      color: app_colors.grey,
      textAlign: "right" as const,
    },
  },

  plansRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
    marginTop: 6,
  },

  ctaFootnote: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: withOpacity(app_colors.white, 0.6),
    textAlign: "center" as const,
  },

  errorText: {
    fontFamily: "DMMonoRegular",
    fontSize: 12,
    color: app_colors.red.light,
    textAlign: "center" as const,
  },

  emptyOffers: {
    display: "flex" as const,
    flexDirection: "column" as const,
    alignItems: "center" as const,
    gap: 10,
    paddingVertical: 10,

    text: {
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: withOpacity(app_colors.white, 0.7),
      textAlign: "center" as const,
    },
  },

  section: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
    marginBottom: 20,
  },

  includedList: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
  },

  faqList: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
  },

  footer: {
    alignItems: "center" as const,
    marginTop: 4,

    link: {
      fontFamily: "DMMonoMedium",
      fontSize: 12,
      color: app_colors.accent.main,
    },
  },
};
