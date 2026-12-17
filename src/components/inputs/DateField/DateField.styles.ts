import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors, gaps, radius, spacing, typography, withOpacity } from "../../../helpers/variables";

export const dateFieldStyles = {
  // Même habillage que le conteneur d'InputWithIcon : les deux se suivent dans le même formulaire
  // (ex: EditProfileScreen), ils doivent se ressembler.
  label: {
    ...globalStyles.categoryTitle,
    fontSize: 12,
  },

  field: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: gaps.iconToText,
    borderWidth: 1,
    borderColor: app_colors.accent.light,
    borderRadius: radius.searchField,
    paddingVertical: spacing.banner.vertical,
    paddingHorizontal: spacing.banner.horizontal,
    backgroundColor: app_colors.white,

    value: {
      flex: 1,
      color: app_colors.black,
      ...typography.dmMono.regular.searchPlaceholder,
    },
  },

  // Même structure que le panneau iOS de DateRangeField (date seule, un seul panneau ici).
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
};
