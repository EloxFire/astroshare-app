import { app_colors, radius, spacing, withOpacity } from "../../../../../helpers/variables";

export const pricingPlanCardStyles = {
  card: {
    flex: 1,
    position: "relative" as const,
    borderRadius: radius.mediumCard,
    padding: spacing.toolCard,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: app_colors.white,
    gap: 2,

    // Carte sélectionnée : fond sombre (se détache du fond clair "mensuel"), bordure dorée — même
    // logique de mise en avant que le badge de réduction (yellow), tranche volontairement avec la
    // carte non sélectionnée pour ne jamais laisser planer de doute sur l'offre retenue.
    selected: {
      backgroundColor: withOpacity(app_colors.black, 0.22),
      borderColor: app_colors.yellow.main,
    },

    name: {
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      textTransform: "uppercase" as const,
      letterSpacing: 11 * 0.08,
      color: app_colors.primary.main,

      onDark: {
        color: withOpacity(app_colors.white, 0.8),
      },
    },

    price: {
      fontFamily: "ZTNatureBold",
      fontSize: 22,
      color: app_colors.primary.main,
      marginTop: 6,

      onDark: {
        color: app_colors.white,
      },
    },

    note: {
      fontFamily: "DMMonoRegular",
      fontSize: 10,
      color: app_colors.primary.medium,

      onDark: {
        color: withOpacity(app_colors.white, 0.6),
      },
    },

    radio: {
      position: "absolute" as const,
      top: spacing.toolCard,
      right: spacing.toolCard,
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 1.5,
      borderColor: app_colors.primary.light,
      alignItems: "center" as const,
      justifyContent: "center" as const,

      onDark: {
        borderColor: withOpacity(app_colors.white, 0.5),
      },

      dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: app_colors.yellow.main,
      },
    },

    discountBadge: {
      position: "absolute" as const,
      top: -8,
      left: spacing.toolCard,
      backgroundColor: app_colors.yellow.main,
      borderRadius: radius.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,

      text: {
        fontFamily: "DMMonoMedium",
        fontSize: 9.5,
        color: app_colors.primary.main,
      },
    },
  },
};
