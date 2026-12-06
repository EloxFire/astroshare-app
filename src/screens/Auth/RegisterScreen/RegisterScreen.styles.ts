import { app_colors, spacing, withOpacity } from "../../../helpers/variables";

export const registerScreenStyles = {
  screen: {
    backgroundColor: app_colors.background,
    flex: 1,
    padding: spacing.screen.horizontal,
    paddingTop: 50,

    logoContainer: {
      display: "flex" as const,
      flexDirection: "column" as const,
      justifyContent: "flex-start" as const,
      alignItems: "flex-start" as const,

      title: {
        color: app_colors.primary.main,
        fontSize: 35,
        fontFamily: "ZTNatureBold",
      },

      subtitle: {
        color: app_colors.primary.main,
        fontSize: 12,
        fontFamily: "DMMonoRegular",
      }
    },

    formContainer: {
      display: "flex" as const,
      flexDirection: "column" as const,
      justifyContent: "center" as const,
      alignItems: "center" as const,
      gap: 10,
      marginTop: 50,

    },

    errorText: {
      color: app_colors.red.main,
      fontSize: 12,
      fontFamily: "DMMonoMedium",
      textAlign: "center" as const,
      marginTop: 4,
    },

    termsRow: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "flex-start" as const,
      gap: 10,
      marginTop: 20,

      text: {
        flex: 1,
        color: app_colors.primary.main,
        fontSize: 12,
        fontFamily: "DMMonoRegular",
        lineHeight: 12 * 1.4,

        bold: {
          fontFamily: "DMMonoMedium",
        }
      }
    },

    bottomContainer: {
      flex: 1,
      display: "flex" as const,
      flexDirection: "row" as const,
      justifyContent: "center" as const,
      alignItems: "flex-end" as const,
      gap: 5,
      paddingBottom: 20,

      noAccountText:{
        color: app_colors.primary.main,
        fontSize: 12,
        fontFamily: "DMMonoRegular",

        link: {
          color: app_colors.accent.main,
          fontSize: 12,
          fontFamily: "DMMonoMedium",
          marginLeft: 10,
        }
      }
    }
  }
}