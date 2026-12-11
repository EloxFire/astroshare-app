import { app_colors, radius } from "../../../../../helpers/variables";

export const whereSectionStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
  },

  empty: {
    display: "flex" as const,
    flexDirection: "column" as const,
    alignItems: "center" as const,
    paddingVertical: 10,

    text: {
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: app_colors.primary.medium,
      textAlign: "center" as const,
    },

    button: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: 8,
      backgroundColor: app_colors.accent.main,
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: radius.badge32,
      marginTop: 10,

      text: {
        fontFamily: "DMMonoRegular",
        fontSize: 13,
        color: app_colors.white,
      },
    },
  },
};
