import { app_colors } from "../../../helpers/variables";

export const barChartStyles = {
  chart: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 12,
    color: app_colors.primary.main,
  },

  // Piste des barres seule (pas les libellés, voir `labels` ci-dessous) : `overflow: hidden` garantit
  // qu'une barre ne peut jamais déborder au-dessus de cette zone, donc jamais remonter sur le titre
  // au-dessus, quelle que soit sa hauteur calculée.
  bars: {
    flexDirection: "row" as const,
    alignItems: "flex-end" as const,
    justifyContent: "space-between" as const,
    overflow: "hidden" as const,
  },

  column: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "flex-end" as const,
    height: "100%" as const,

    bar: {
      width: 10,
      borderTopLeftRadius: 5,
      borderTopRightRadius: 5,
      backgroundColor: app_colors.primary.main,

      highlighted: {
        backgroundColor: app_colors.accent.main,
      },
    },
  },

  // Rangée de libellés séparée de la piste des barres (plus dans le même conteneur à hauteur fixe) :
  // une barre au maximum ne pousse plus son libellé à partager sa hauteur allouée.
  labels: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    marginTop: 8,

    label: {
      flex: 1,
      textAlign: "center" as const,
      fontFamily: "DMMonoMedium",
      fontSize: 11,
      color: app_colors.primary.medium,
    },
  },
};
