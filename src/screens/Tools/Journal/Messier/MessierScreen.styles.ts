import { app_colors, radius, withOpacity } from "../../../../helpers/variables";

export const messierScreenStyles = {
  progressCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 16,
    marginBottom: 20,
    padding: 16,
    borderRadius: 20,
    backgroundColor: app_colors.primary.main,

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

    texts: {
      flex: 1,

      title: {
        fontFamily: "ZTNatureBold",
        fontSize: 18,
        color: app_colors.white,
      },

      description: {
        fontFamily: "DMMonoRegular",
        fontSize: 12,
        color: withOpacity(app_colors.white, 0.7),
        marginTop: 6,

        highlight: {
          color: app_colors.yellow.main,
          fontFamily: "DMMonoMedium",
        },
      },
    },
  },

  grid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    justifyContent: "space-between" as const,
    gap: 10,
  },

  cell: {
    display: "flex" as const,
    flexDirection: "column" as const,
    width: 70,
    height: 70,
    borderRadius: radius.badge44,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: app_colors.green.light,
    borderWidth: 1,
    gap: 5,

    locked: {
      borderColor: app_colors.primary.main,
      borderStyle: "dashed" as const,
      backgroundColor: app_colors.white,
    },

    text: {
      fontFamily: "ZTNatureBold",
      fontSize: 12,
      color: app_colors.primary.main,

      locked: {
        color: app_colors.primary.main,
      },
    },
  },
};
