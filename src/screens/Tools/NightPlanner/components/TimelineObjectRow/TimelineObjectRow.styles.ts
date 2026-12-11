import { app_colors, gaps, radius, withOpacity } from "../../../../../helpers/variables";

export const timelineObjectRowStyles = {
  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: gaps.iconToText,
    backgroundColor: app_colors.white,
    borderRadius: radius.heroCard,
    borderWidth: 1,
    borderColor: app_colors.accent.light,
    padding: 10,

    // Créneau en cours (startAt <= now < endAt) : bordure accent pour le distinguer du reste de la
    // liste, même esprit que le repère "maintenant" d'UsefulNightCard.
    current: {
      borderColor: app_colors.accent.main,
      backgroundColor: withOpacity(app_colors.accent.main, 0.06),
    },

    main: {
      flex: 1,
      display: "flex" as const,
      flexDirection: "column" as const,
      gap: 4,

      header: {
        title: {
          fontFamily: "ZTNatureBold",
          fontSize: 14,
          color: app_colors.primary.main,

          pastStrike: {
            textDecorationLine: "line-through" as const,
            color: app_colors.primary.medium,
          },
        },
      },

      subtitle: {
        fontFamily: "DMMonoRegular",
        fontSize: 10.5,
        color: app_colors.primary.medium,
      },

      badges: {
        display: "flex" as const,
        flexDirection: "row" as const,
        flexWrap: "wrap" as const,
        gap: 6,
        marginTop: 2,
      },
    },

    checkbox: {
      width: 32,
      height: 32,
      borderRadius: radius.badge32,
      borderWidth: 1.5,
      borderColor: app_colors.primary.light,
      alignItems: "center" as const,
      justifyContent: "center" as const,

      checked: {
        backgroundColor: app_colors.accent.main,
        borderColor: app_colors.accent.main,
      },
    },
  },
};
