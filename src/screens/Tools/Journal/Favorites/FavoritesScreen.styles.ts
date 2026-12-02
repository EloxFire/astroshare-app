import { app_colors, radius } from "../../../../helpers/variables";

export const favoritesScreenStyles = {
  loader: {
    marginTop: 40,
  },

  empty: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: 20,
    backgroundColor: app_colors.white,
    borderRadius: radius.heroCard,
    marginTop: 10,

    text: {
      fontFamily: "DMMonoRegular" as const,
      fontSize: 13,
      color: app_colors.primary.medium,
      textAlign: "center" as const,
    },
  },

  list: {
    marginTop: 10,
  },
};
