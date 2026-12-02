import { app_colors, radius, withOpacity } from "../../../../helpers/variables";

export const statisticsScreenStyles = {
  periodTabs: {
    marginTop: 10,
  },

  statsRow: {
    flexDirection: "row" as const,
    gap: 10,
    marginTop: 20,
  },

  section: {
    marginTop: 20,
  },

  // Carte-rangée numérotée (lieu, objet favori) : pastille de rang, nom + sous-titre, badge à droite.
  rankRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: app_colors.white,
    borderRadius: radius.heroCard,
    padding: 12,
    gap: 12,

    rank: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: app_colors.yellow.light,
      alignItems: "center" as const,
      justifyContent: "center" as const,

      text: {
        fontFamily: "ZTNatureBold",
        fontSize: 13,
        color: app_colors.primary.main,
      },
    },

    texts: {
      flex: 1,

      title: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        color: app_colors.primary.main,
      },

      subtitle: {
        fontFamily: "DMMonoRegular",
        fontSize: 11,
        color: app_colors.primary.medium,
        marginTop: 2,
      },
    },

    badge: {
      backgroundColor: app_colors.primary.main,
      borderRadius: radius.badge32,
      paddingHorizontal: 10,
      paddingVertical: 4,

      text: {
        fontFamily: "ZTNatureBold",
        fontSize: 12,
        color: app_colors.white,
      },
    },
  },

  rankList: {
    gap: 10,
  },

  monthlyChart: {
    backgroundColor: app_colors.white,
    borderRadius: radius.heroCard,
    padding: 16,

    bars: {
      flexDirection: "row" as const,
      alignItems: "flex-end" as const,
      justifyContent: "space-between" as const,
      height: 90,
    },

    column: {
      flex: 1,
      alignItems: "center" as const,
      justifyContent: "flex-end" as const,
      height: "100%" as const,

      bar: {
        width: 10,
        borderRadius: 5,
        backgroundColor: app_colors.primary.main,

        active: {
          backgroundColor: app_colors.accent.main,
        },
      },

      label: {
        fontFamily: "DMMonoMedium",
        fontSize: 11,
        color: app_colors.primary.medium,
        marginTop: 8,
      },
    },

    caption: {
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: app_colors.primary.medium,
      marginTop: 14,
    },
  },

  skyCard: {
    backgroundColor: app_colors.yellow.light,
    borderRadius: radius.heroCard,
    padding: 16,
    gap: 14,

    grade: {
      header: {
        flexDirection: "row" as const,
        justifyContent: "space-between" as const,

        label: {
          fontFamily: "DMMonoMedium",
          fontSize: 13,
          color: app_colors.primary.main,
        },

        value: {
          fontFamily: "ZTNatureBold",
          fontSize: 14,
          color: app_colors.primary.main,
        },
      },

      bar: {
        height: 8,
        borderRadius: radius.heroCard,
        backgroundColor: withOpacity(app_colors.primary.main, 0.15),
        marginTop: 6,

        fill: {
          height: 8,
          borderRadius: radius.heroCard,
          backgroundColor: app_colors.primary.main,
        },
      },
    },
  },

  setupsGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,

    tile: {
      width: "47%" as const,
      backgroundColor: app_colors.accent.light,
      borderRadius: radius.heroCard,
      padding: 14,

      value: {
        fontFamily: "ZTNatureBold",
        fontSize: 22,
        color: app_colors.primary.main,
      },

      label: {
        fontFamily: "DMMonoMedium",
        fontSize: 13,
        color: app_colors.primary.main,
        marginTop: 6,
      },

      caption: {
        fontFamily: "DMMonoRegular",
        fontSize: 11,
        color: app_colors.primary.medium,
        marginTop: 2,
      },
    },
  },

  eventsGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,

    tile: {
      width: "47%" as const,
      backgroundColor: app_colors.primary.main,
      borderRadius: radius.heroCard,
      padding: 14,

      locked: {
        backgroundColor: "transparent",
        borderWidth: 1,
        borderStyle: "dashed" as const,
        borderColor: app_colors.primary.light,
      },

      value: {
        fontFamily: "ZTNatureBold",
        fontSize: 22,
        color: app_colors.white,

        locked: {
          color: app_colors.primary.light,
        },
      },

      label: {
        fontFamily: "DMMonoMedium",
        fontSize: 12,
        color: withOpacity(app_colors.white, 0.7),
        marginTop: 2,

        locked: {
          color: app_colors.primary.light,
        },
      },
    },
  },

  objectsCard: {
    backgroundColor: app_colors.primary.main,
    borderRadius: radius.heroCard,
    padding: 16,

    label: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      textTransform: "uppercase" as const,
      color: app_colors.accent.light,
    },

    stats: {
      flexDirection: "row" as const,
      gap: 20,
      marginTop: 10,

      stat: {
        flex: 1 as const,

        value: {
          fontFamily: "ZTNatureBold",
          fontSize: 26,
          color: app_colors.yellow.main,
        },

        caption: {
          fontFamily: "DMMonoRegular",
          fontSize: 11,
          color: withOpacity(app_colors.white, 0.7),
        },
      },
    },

    messier: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "space-between" as const,
      backgroundColor: withOpacity(app_colors.white, 0.1),
      borderRadius: radius.badge44,
      padding: 12,
      marginTop: 16,

      title: {
        fontFamily: "ZTNatureBold",
        fontSize: 13,
        color: app_colors.white,
      },

      count: {
        fontFamily: "DMMonoMedium",
        fontSize: 12,
        color: withOpacity(app_colors.white, 0.7),
      },

      bar: {
        height: 6,
        borderRadius: radius.heroCard,
        backgroundColor: withOpacity(app_colors.white, 0.15),
        marginTop: 8,

        fill: {
          height: 6,
          borderRadius: radius.heroCard,
          backgroundColor: app_colors.yellow.main,
        },
      },
    },
  },

  favoritesTabs: {
    marginTop: 10,
    marginBottom: 10,
  },

  categoryGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,

    tile: {
      width: "47%" as const,
      backgroundColor: app_colors.accent.light,
      borderRadius: radius.heroCard,
      padding: 14,

      value: {
        fontFamily: "ZTNatureBold",
        fontSize: 22,
        color: app_colors.primary.main,
      },

      label: {
        fontFamily: "DMMonoMedium",
        fontSize: 13,
        color: app_colors.primary.main,
        marginTop: 6,
      },

      caption: {
        fontFamily: "DMMonoRegular",
        fontSize: 11,
        color: app_colors.primary.medium,
        marginTop: 2,
      },
    },
  },

  emptyText: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    padding: 20,
  },
};
