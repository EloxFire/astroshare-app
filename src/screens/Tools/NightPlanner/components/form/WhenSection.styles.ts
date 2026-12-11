import { globalStyles } from "../../../../../helpers/globalStyles";
import { app_colors, gaps, radius, spacing, withOpacity } from "../../../../../helpers/variables";

export const whenSectionStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 14,
  },

  // Carte sombre regroupant la date, la piste de visualisation et les raccourcis — même langage
  // visuel que le bloc date d'AddSession.
  rangeCard: {
    backgroundColor: app_colors.primary.main,
    padding: 14,
    borderRadius: radius.heroCard,
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 12,

    header: {
      display: "flex" as const,
      flexDirection: "row" as const,
      justifyContent: "space-between" as const,
      alignItems: "center" as const,

      date: {
        fontFamily: "ZTNatureBold",
        fontSize: 16,
        color: app_colors.white,
        textTransform: "capitalize" as const,
      },

      changeButton: {
        backgroundColor: withOpacity(app_colors.white, 0.14),
        borderRadius: radius.pill,
        paddingVertical: 6,
        paddingHorizontal: 12,

        text: {
          fontFamily: "DMMonoMedium",
          fontSize: 11,
          color: app_colors.white,
        },
      },
    },

    // Deux boutons Début/Fin — même langage visuel que le bloc date d'AddSession (pastille sombre
    // translucide, heure en grand, date en dessous), plutôt que les poignées de la piste, jugées peu
    // compréhensibles comme cible de sélection.
    pickerRow: {
      display: "flex" as const,
      flexDirection: "row" as const,
      gap: 10,

      picker: {
        display: "flex" as const,
        flexDirection: "column" as const,
        flex: 1,
        backgroundColor: withOpacity(app_colors.white, 0.14),
        borderRadius: radius.heroCard,
        padding: 10,

        label: {
          fontFamily: "DMMonoRegular",
          fontSize: 11,
          color: withOpacity(app_colors.white, 0.65),
          textTransform: "uppercase" as const,
          marginBottom: 8,
        },

        time: {
          fontFamily: "ZTNatureBold",
          fontSize: 22,
          lineHeight: 22,
          color: app_colors.white,
        },

        date: {
          fontFamily: "DMMonoRegular",
          fontSize: 11,
          color: withOpacity(app_colors.white, 0.65),
        },
      },
    },

    durationRow: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 8,

      text: {
        fontFamily: "DMMonoRegular",
        fontSize: 12,
        color: app_colors.yellow.main,
      },
    },
  },

  // Panneau iOS maison (même structure qu'AddSession.styles.ts).
  pickerSheet: {
    backdrop: {
      flex: 1,
      justifyContent: "flex-end" as const,
      backgroundColor: withOpacity(app_colors.black, 0.4),
    },

    dismissArea: {
      position: "absolute" as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },

    container: {
      backgroundColor: app_colors.white,
      borderTopLeftRadius: radius.modalSheetTop,
      borderTopRightRadius: radius.modalSheetTop,
      paddingTop: spacing.modalSheet.top,
      paddingHorizontal: spacing.modalSheet.horizontal,
      gap: 12,

      header: {
        display: "flex" as const,
        flexDirection: "row" as const,
        alignItems: "center" as const,
        gap: gaps.iconToText,

        title: {
          ...globalStyles.categoryTitle,
          flex: 1,
        },
      },

      doneButton: {
        display: "flex" as const,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        backgroundColor: app_colors.accent.main,
        paddingVertical: spacing.pillButtonPrimary.vertical,
        borderRadius: radius.badge32,

        text: {
          fontFamily: "DMMonoMedium",
          fontSize: 14,
          color: app_colors.white,
        },
      },
    },
  },

  noNightWindow: {
    fontFamily: "DMMonoRegular",
    fontSize: 12,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    paddingVertical: 10,
  },
};
