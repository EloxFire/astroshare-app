import { app_colors, radius, spacing } from "../../../../helpers/variables";

export const resourceCategoryCardStyles = {
  // Grille 2 colonnes (voir maquette) : chaque carte prend la moitié de la largeur disponible,
  // moins la moitié du gap (gap réparti des deux côtés).
  grid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 12,
  },

  card: {
    width: "47%" as const,
    backgroundColor: app_colors.white,
    borderRadius: radius.heroCard,
    borderWidth: 1,
    borderColor: app_colors.accent.light,
    padding: spacing.toolCard,
    gap: 8,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 14,
    color: app_colors.primary.main,
  },

  count: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: app_colors.primary.medium,
  },
};
