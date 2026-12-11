import { globalStyles } from "../../../../../helpers/globalStyles";
import { app_colors } from "../../../../../helpers/variables";

export const skyForecastSectionStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 12,
  },

  hourlyContainer: {
    display: "flex" as const,
    flexDirection: "column" as const,
    ...globalStyles.defaultCard
  },

  empty: {
    fontFamily: "DMMonoRegular",
    fontSize: 12,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    paddingVertical: 10,
  },

  advisory: {
    fontFamily: "DMMonoRegular",
    fontSize: 11.5,
    color: app_colors.primary.medium,
  },

  // Même rangée horizontale que le détail horaire de l'écran Météo (HourlyForecastCard), dont les
  // cartes sont directement réutilisées ici pour le score d'observabilité.
  hourlyRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
  },
};
