import { app_colors, radius } from "../../../../../helpers/variables";

export const coordinatesLocationPickerStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
  },

  gpsButton: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    backgroundColor: app_colors.accent.main,
    paddingVertical: 10,
    borderRadius: radius.badge32,

    text: {
      fontFamily: "DMMonoRegular",
      fontSize: 13,
      color: app_colors.white,
    },
  },

  // Même rayon/hauteur que addNewObservatoryScreenStyles.mapContainer (AddNewObservatory) : même
  // composant visuel réutilisé ici pour un repère cohérent entre les deux écrans.
  mapContainer: {
    borderRadius: radius.heroCard,
    overflow: "hidden" as const,
    height: 150,

    map: {
      height: "100%" as const,
      width: "100%" as const,
    },
  },

  coordsRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,
    alignItems: "flex-end" as const,

    confirmButton: {
      backgroundColor: app_colors.accent.main,
      width: 40,
      height: 40,
      borderRadius: radius.badge32,
      display: "flex" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
  },

  selectedSummary: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    gap: 8,
    backgroundColor: app_colors.accent.light,
    borderRadius: radius.badge32,
    paddingVertical: 8,
    paddingHorizontal: 12,

    name: {
      flex: 1,
      fontFamily: "DMMonoMedium",
      fontSize: 12,
      color: app_colors.primary.main,
    },
  },
};
