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
    fontFamily: "DMMonoRegular",
    fontSize: 12,
    lineHeight: 12 * 1.5,
    color: app_colors.primary.medium,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
};
