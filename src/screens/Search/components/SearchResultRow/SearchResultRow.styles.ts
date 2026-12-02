import { app_colors } from "../../../../helpers/variables";

export const searchResultRowStyles = {
  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    paddingVertical: 10,

    withBorder: {
      borderBottomWidth: 1,
      borderBottomColor: app_colors.primary.light,
    },

    withBorderLight: {
      borderBottomWidth: 1,
      borderBottomColor: app_colors.accent.light,
    },

    texts: {
      flex: 1,
      display: "flex" as const,
      flexDirection: "column" as const,
      gap: 2,

      title: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        color: app_colors.primary.main,
      },

      titleLight: {
        color: app_colors.accent.light,
      },

      subtitle: {
        fontFamily: "DMMonoRegular",
        fontSize: 11,
        color: app_colors.primary.medium,
      },

      subtitleLight: {
        color: app_colors.accent.light,
      },
    },

    magnitude: {
      display: "flex" as const,
      flexDirection: "column" as const,
      alignItems: "flex-end" as const,
      gap: 1,
      marginLeft: 30,

      value: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        color: app_colors.primary.main,
      },

      valueLight: {
        color: app_colors.accent.light,
      },

      caption: {
        fontFamily: "DMMonoRegular",
        fontSize: 9,
        color: app_colors.primary.medium,
      },

      captionLight: {
        color: app_colors.accent.light,
      },
    },
  },
};
