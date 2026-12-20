import { app_colors, radius } from "../../../../helpers/variables";

export const featuredResourceCardStyles = {
  card: {
    borderRadius: radius.heroCard,
    overflow: "hidden" as const,
  },

  hero: {
    width: "100%" as const,
    aspectRatio: 16 / 9,
  },

  content: {
    padding: 16,
    gap: 8,
  },

  overline: {
    fontFamily: "DMMonoMedium",
    fontSize: 9.5,
    letterSpacing: 9.5 * 0.1,
    textTransform: "uppercase" as const,
    color: app_colors.ambre.main,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 19,
    color: app_colors.white,
  },

  badgesRow: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
    marginTop: 4,
  },
};
