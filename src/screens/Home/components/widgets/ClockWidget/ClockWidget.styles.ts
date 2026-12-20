import { app_colors } from "../../../../../helpers/variables";

export const clockWidgetStyles = {
  body: {
    flex: 1,
    justifyContent: "center" as const,
  },

  page: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 4,
  },

  label: {
    fontFamily: "DMMonoMedium",
    fontSize: 10,
    letterSpacing: 10 * 0.05,
    textTransform: "uppercase" as const,
    color: app_colors.primary.medium,
  },

  time: {
    fontFamily: "ZTNatureBold",
    fontSize: 20,
    color: app_colors.primary.main,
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
