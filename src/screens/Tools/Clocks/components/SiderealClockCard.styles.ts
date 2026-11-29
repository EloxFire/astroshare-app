import { app_colors, radius, withOpacity } from "../../../../helpers/variables";

export const siderealClockCardStyles = {
  card: {
    backgroundColor: app_colors.primary.main,
    borderRadius: radius.heroCard,
    padding: 18,

    header: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 16,

      texts: {
        flex: 1,

        label: {
          fontFamily: "DMMonoMedium",
          fontSize: 11,
          letterSpacing: 0.5,
          color: app_colors.yellow.main,
          textTransform: "uppercase" as const,
        },

        time: {
          display: "flex" as const,
          flexDirection: "row" as const,
          alignItems: "flex-end" as const,
          marginTop: 4,

          main: {
            fontFamily: "ZTNatureBold",
            fontSize: 30,
            lineHeight: 32,
            color: app_colors.white,
          },

          seconds: {
            fontFamily: "ZTNatureBold",
            fontSize: 18,
            lineHeight: 22,
            color: withOpacity(app_colors.white, 0.6),
          },
        },

        location: {
          marginTop: 4,
          fontFamily: "DMMonoRegular",
          fontSize: 12,
          color: withOpacity(app_colors.white, 0.6),
        },
      },
    },

    meridianBox: {
      marginTop: 16,
      backgroundColor: withOpacity(app_colors.white, 0.08),
      borderRadius: radius.searchField,
      padding: 12,

      text: {
        fontFamily: "DMMonoRegular",
        fontSize: 12.5,
        lineHeight: 18,
        color: withOpacity(app_colors.white, 0.75),
      },

      bold: {
        fontFamily: "DMMonoMedium",
        color: app_colors.white,
      },
    },
  },
};
