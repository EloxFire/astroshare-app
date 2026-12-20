import { app_colors } from "../../../helpers/variables";

export const resourceCategoryScreenStyles = {
  description: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
  },

  list: {
    gap: 10,
  },

  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 40,
  },

  emptyStateText: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
  },
};
