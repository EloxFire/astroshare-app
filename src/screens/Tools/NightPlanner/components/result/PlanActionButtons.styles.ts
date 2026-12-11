import { app_colors, radius, withOpacity } from "../../../../../helpers/variables";

export const planActionButtonsStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
    marginTop: 16,
  },

  button: {
    flex: 1,
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.badge32,
    backgroundColor: withOpacity(app_colors.primary.main, 0.08),

    // "Démarrer la session" (primary, large) pèse deux fois plus que "Enregistrer ce plan"
    // (secondary) — même rapport de largeur que la maquette.
    primary: {
      flex: 2,
      backgroundColor: app_colors.accent.main,
    },

    secondary: {
      flex: 1,
    },

    text: {
      fontFamily: "DMMonoMedium",
      fontSize: 13,
      color: app_colors.primary.main,
    },

    textPrimary: {
      color: app_colors.white,
    },
  },
};
