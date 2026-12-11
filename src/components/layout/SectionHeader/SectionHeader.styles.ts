import { app_colors } from "../../../helpers/variables";

export const sectionHeaderStyles = {
  header: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,

    title: {
      textTransform: "uppercase" as const,
      fontFamily: "DMMonoMedium",
      fontSize: 14,
      color: app_colors.primary.main,
    },

    number: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: app_colors.accent.main,
      alignItems: "center" as const,
      justifyContent: "center" as const,

      text: {
        fontFamily: "DMMonoMedium",
        fontSize: 11,
        color: app_colors.white,
      },
    },

    separator: {
      flex: 1,
      height: 1,
      backgroundColor: app_colors.grey,
    },

    subtitle: {
      fontFamily: "ZTNatureRegular",
      color: app_colors.primary.main,
      fontSize: 10,
    },

    button: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 5,

      text: {
        fontFamily: "DMMonoMedium",
        fontSize: 12,
        color: app_colors.accent.main,
      }
    }
  },
};
