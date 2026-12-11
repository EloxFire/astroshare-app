import { app_colors, radius, spacing } from "../../../helpers/variables";

export const stepperStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    paddingVertical: spacing.listRow.vertical,

    label: {
      fontFamily: "DMMonoRegular",
      fontSize: 13,
      color: app_colors.primary.main,
      flex: 1,
    },

    controls: {
      display: "flex" as const,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 12,

      button: {
        width: 32,
        height: 32,
        borderRadius: radius.badge32,
        backgroundColor: app_colors.accent.light,
        alignItems: "center" as const,
        justifyContent: "center" as const,

        disabled: {
          opacity: 0.4,
        },
      },

      value: {
        fontFamily: "ZTNatureBold",
        fontSize: 15,
        color: app_colors.primary.main,
        minWidth: 56,
        textAlign: "center" as const,
      },
    },
  },
};
