import { app_colors, radius } from "../../../../helpers/variables";

export const worldClockRowStyles = {
  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    backgroundColor: app_colors.white,
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    borderRadius: radius.heroCard,
    padding: 14,

    icon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center" as const,
      justifyContent: "center" as const,

      night: {
        backgroundColor: app_colors.primary.main,
      },

      day: {
        backgroundColor: app_colors.yellow.light,
      },
    },

    texts: {
      flex: 1,

      title: {
        fontFamily: "DMMonoMedium",
        fontSize: 14,
        color: app_colors.primary.main,
      },

      subtitle: {
        marginTop: 2,
        fontFamily: "DMMonoRegular",
        fontSize: 12,
        color: app_colors.primary.medium,
      },
    },

    time: {
      fontFamily: "ZTNatureBold",
      fontSize: 20,
      color: app_colors.primary.main,
    },
  },
};
