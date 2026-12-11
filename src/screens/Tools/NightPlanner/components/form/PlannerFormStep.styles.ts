import { app_colors, gaps, radius } from "../../../../../helpers/variables";

export const plannerFormStepStyles = {
  backRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginBottom: 10,

    text: {
      fontFamily: "DMMonoRegular",
      fontSize: 12,
      color: app_colors.primary.main,
    },
  },

  hero: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 6,
    marginBottom: 10,

    title: {
      fontFamily: "ZTNatureBold",
      fontSize: 26,
      lineHeight: 30,
      color: app_colors.primary.main,
    },

    subtitle: {
      fontFamily: "DMMonoRegular",
      fontSize: 13,
      color: app_colors.primary.medium,
    },
  },

  sections: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 30,
  },

  errorText: {
    fontFamily: "DMMonoRegular",
    fontSize: 12,
    color: app_colors.red.main,
    textAlign: "center" as const,
    marginTop: 10,
  },

  generateButton: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    backgroundColor: app_colors.accent.main,
    paddingVertical: 14,
    borderRadius: radius.badge32,
    marginTop: 20,

    disabled: {
      opacity: 0.5,
    },

    text: {
      fontFamily: "DMMonoMedium",
      fontSize: 14,
      color: app_colors.white,
    },
  },
};
