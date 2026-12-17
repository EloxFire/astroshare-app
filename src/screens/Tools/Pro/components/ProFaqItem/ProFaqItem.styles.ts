import { app_colors, radius } from "../../../../../helpers/variables";

export const proFaqItemStyles = {
  card: {
    backgroundColor: app_colors.white,
    borderRadius: radius.mediumCard,
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    overflow: "hidden" as const,
  },

  header: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    padding: 14,

    question: {
      flex: 1,
      fontFamily: "DMMonoMedium",
      fontSize: 13,
      color: app_colors.primary.main,
    },
  },

  answer: {
    fontFamily: "ZTNatureRegular",
    fontSize: 14,
    lineHeight: 14 * 1.5,
    color: app_colors.primary.main,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
};
