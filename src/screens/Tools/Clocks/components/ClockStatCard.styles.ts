import { app_colors, radius } from "../../../../helpers/variables";

export const clockStatCardStyles = {
  card: {
    flex: 1,
    borderRadius: radius.heroCard,
    padding: 14,

    label: {
      fontFamily: "DMMonoMedium",
      fontSize: 10,
      letterSpacing: 0.5,
      color: app_colors.primary.medium,
      textTransform: "uppercase" as const,
    },

    time: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "flex-end" as const,
      marginTop: 4,

      main: {
        fontFamily: "ZTNatureBold",
        fontSize: 24,
        lineHeight: 26,
        color: app_colors.primary.main,
      },

      seconds: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        lineHeight: 18,
        color: app_colors.primary.medium,
      },
    },

    subtitle: {
      marginTop: 4,
      fontFamily: "DMMonoRegular",
      fontSize: 11,
      color: app_colors.primary.medium,
    },
  },
};
