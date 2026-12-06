import { app_colors, radius, withOpacity } from "../../../../helpers/variables";

export const journalScreenStyles = {
  // Repli commun (aucune session/objet observé/session récente) : fond primary.main, texte centré.
  emptyStateCard: {
    backgroundColor: app_colors.primary.main,
    borderRadius: radius.heroCard,
    padding: 20,
    alignItems: "center" as const,
    justifyContent: "center" as const,

    text: {
      fontFamily: "DMMonoRegular" as const,
      fontSize: 13,
      color: withOpacity(app_colors.white, 0.8),
      textAlign: "center" as const,
    },
  },

  sessionsContainer: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,

    stats: {
      display: "flex" as const,
      flexDirection: "row" as const,
      justifyContent: "space-between" as const,
      alignItems: "center" as const,
      gap: 10,
    },

  },

  observationsContainer: {
    display: "flex" as const,
    flexDirection: "column" as const,
    marginTop: 20,

    seeAll: {
      backgroundColor: app_colors.white,
      borderRadius: radius.badge44,
      padding: 10,
      display: "flex" as const,
      flexDirection: "row" as const,
      justifyContent: "center" as const,
      alignItems: "center" as const,
      marginTop: 10,
      borderWidth: 1,
      borderColor: app_colors.accent.light,

      text: {
        fontSize: 16,
        fontFamily: "ZTNatureRegular" as const,
        color: app_colors.primary.main,
        marginLeft: 5,
      }
    },

    stats: {
      display: "flex" as const,
      flexDirection: "row" as const,
      justifyContent: "space-between" as const,
      alignItems: "center" as const,
      gap: 10,
      marginTop: 10,
    },

    // Raccourcis Statistiques / Matériel, deux IconButtonCard (fill) côte à côte.
    shortcuts: {
      display: "flex" as const,
      flexDirection: "row" as const,
      gap: 10,
      marginTop: 10,
    },
  },

  recentSessionsList: {
    display: "flex" as const,
    flexDirection: "column" as const,
    marginTop: 20,

    list: {
      display: "flex" as const,
      flexDirection: "column" as const,
      gap: 10,
      marginTop: 10,
    }
  }
}