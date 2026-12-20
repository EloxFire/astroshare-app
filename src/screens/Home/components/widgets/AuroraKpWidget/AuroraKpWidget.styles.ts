import { app_colors } from "../../../../../helpers/variables";

export const auroraKpWidgetStyles = {
  body: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 4,
  },

  kpValue: {
    fontFamily: "ZTNatureBold",
    fontSize: 22,
  },

  kpCaption: {
    fontFamily: "DMMonoRegular",
    fontSize: 9.5,
    color: app_colors.primary.medium,
    textTransform: "uppercase" as const,
  },

  auroraLabel: {
    fontFamily: "DMMonoMedium",
    fontSize: 10,
    marginTop: 2,
  },
};
