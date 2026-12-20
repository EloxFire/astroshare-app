import { app_colors } from "../../helpers/variables";

export const resourcesScreenStyles = {
  tabSwitch: {
    marginBottom: 4,
  },

  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 40,
    gap: 6,
  },

  emptyStateText: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
  },

  list: {
    gap: 10,
  },
};
