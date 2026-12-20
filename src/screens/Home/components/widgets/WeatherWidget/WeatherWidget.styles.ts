import { app_colors } from "../../../../../helpers/variables";

export const weatherWidgetStyles = {
  body: {
    flex: 1,
    justifyContent: "center" as const,
  },

  page: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 16,
  },

  stat: {
    alignItems: "center" as const,
    gap: 2,
  },

  value: {
    fontFamily: "ZTNatureBold",
    fontSize: 15,
    color: app_colors.primary.main,
  },

  label: {
    fontFamily: "DMMonoRegular",
    fontSize: 9,
    color: app_colors.primary.medium,
    textTransform: "uppercase" as const,
  },

  dots: {
    flexDirection: "row" as const,
    alignSelf: "center" as const,
    gap: 4,
    marginTop: 4,
  },

  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: app_colors.primary.light,
  },

  dotActive: {
    backgroundColor: app_colors.accent.main,
  },
};
