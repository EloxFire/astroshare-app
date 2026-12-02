import { app_colors, radius, spacing, withOpacity } from "../../../helpers/variables";

export const objectDetailsScreenStyles = {
  // Fusion ScreenHeader + bloc attenant (même fond, arrondi seulement en bas) : même technique que
  // SatelliteDetailsScreen/ChecklistDetailsScreen (docs/agents-reference.md §4, ScreenHeader).
  // Utilisé uniquement en repli, quand l'objet n'a pas de vraie photo (content.images vide — voir
  // CatalogObjectImage) : avec une photo, c'est ImageHeaderScrollView qui la pose en plein cadre
  // jusqu'en haut de l'écran, avec parallaxe/fondu (voir headerInfo ci-dessous pour le bloc
  // badges/désignations/stats, commun aux deux variantes).
  heroHeader: {
    backgroundColor: app_colors.primary.main,
    paddingHorizontal: spacing.screen.horizontal,
    paddingBottom: 20,
    borderBottomLeftRadius: radius.heroCard,
    borderBottomRightRadius: radius.heroCard,
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 14,
    overflow: "hidden" as const,
    paddingTop: 20,

    // Illustration de catégorie (CatalogObjectIcon, 150px), centrée.
    illustration: {
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },

    // Crédit de la photo (voir CatalogObjectImage.credit) : toujours affiché quand il est fourni —
    // seul champ de licence qu'on affiche pour l'instant (license/source_url/caption pas encore
    // consommés, à faire le jour où la fiche a besoin d'un vrai lien "source").
    credit: {
      fontFamily: "DMMonoRegular",
      fontSize: 11,
      color: withOpacity(app_colors.white, 0.6),
      textAlign: "center" as const,
    },

    badgesRow: {
      display: "flex" as const,
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: 8,
    },

    name: {
      fontFamily: "ZTNatureBold",
      fontSize: 26,
      color: app_colors.white,
    },

    designations: {
      fontFamily: "DMMonoRegular",
      fontSize: 13,
      color: withOpacity(app_colors.white, 0.7),
    },
  },

  // Badges/désignations/crédit/stats, commun aux deux variantes du header (voir heroHeader) — seul
  // l'espacement vertical est partagé ici, les couleurs sont choisies au cas par cas dans le
  // composant (fond sombre fusionné vs fond clair du contenu sous la photo, voir ObjectDetailsScreen.tsx).
  headerInfo: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 14,
  },

  actionsRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
  },

  statsGrid: {
    display: "flex" as const,
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,

    tile: {
      flexBasis: "48%" as const,
      flexGrow: 1,

      // Fond sombre semi-transparent : seulement sur le header fusionné (sans photo). Avec photo,
      // le tile reste sur le fond clair du contenu et garde les couleurs par défaut de ValueCard
      // (accent.light + texte primary), pas besoin d'un style dédié ici.
      onDark: {
        backgroundColor: withOpacity(app_colors.white, 0.1),
      },
    },
  },

  description: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    lineHeight: 13 * 1.5,
    color: app_colors.primary.medium,
  },

  discoveryCard: {
    backgroundColor: app_colors.yellow.light,
    borderRadius: radius.heroCard,
    padding: 12,
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,

    yearBadge: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: app_colors.primary.main,
      display: "flex" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,

      text: {
        fontFamily: "ZTNatureBold",
        fontSize: 13,
        color: app_colors.ambre.main,
      },
    },

    texts: {
      flex: 1,
      display: "flex" as const,
      flexDirection: "column" as const,
      gap: 2,

      title: {
        fontFamily: "DMMonoMedium",
        fontSize: 11,
        textTransform: "uppercase" as const,
        color: app_colors.accent.main,
      },

      subtitle: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        color: app_colors.primary.main,
      },
    },
  },

  trackingRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    paddingVertical: 10,
    gap: 10,

    withBorder: {
      borderBottomWidth: 1,
      borderBottomColor: app_colors.primary.light,
    },

    label: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 8,
      flex: 1,

      text: {
        flex: 1,
        fontFamily: "DMMonoMedium",
        fontSize: 13,
        color: app_colors.primary.main,
      },

      count: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        color: app_colors.accent.main,
      },
    },

    incrementButton: {
      paddingVertical: 6,
      paddingHorizontal: 14,
    },
  },

  notesSpacer: {
    marginTop: 10,
  },

  notFound: {
    fontFamily: "DMMonoRegular",
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    marginTop: 20,
  },
};
