import { app_colors, withOpacity } from "../../../../../helpers/variables";

export const apodWidgetStyles = {
  // Fond image plein cadre géré par WidgetCard : le corps n'a plus qu'à pousser la légende contre
  // le bas de la carte, par-dessus la photo.
  body: {
    flex: 1,
    justifyContent: "flex-end" as const,
  },

  videoPlaceholder: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 18,
    color: app_colors.white,
  },
  credit: {
    fontFamily: "DMMonoRegular",
    fontSize: 10,
    color: withOpacity(app_colors.white, 0.8)
  },
};
