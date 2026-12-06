import { app_colors, radius, spacing } from "../../../helpers/variables";

export const lockedFeatureCardStyles = {
  overlay: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    backgroundColor: app_colors.yellow.light,
    borderRadius: radius.heroCard,
    padding: spacing.toolCard + 4,
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 8,
    overflow: "hidden" as const,
  },

  badge: {
    width: 52,
    height: 52,
    borderRadius: radius.badge38,
    backgroundColor: app_colors.primary.main,
    display: "flex" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 20,
    color: app_colors.yellow.main,
  },

  description: {
    fontFamily: "DMMonoRegular",
    fontSize: 12,
    color: app_colors.white,
  },

  cta: {
    marginTop: 4,
    alignSelf: "flex-start" as const,
    width: "100%" as const,
    backgroundColor: app_colors.yellow.main,

    text: {
      fontFamily: "ZTNatureBold",
      fontSize: 14,
      color: app_colors.primary.main,
    }
  },
};
