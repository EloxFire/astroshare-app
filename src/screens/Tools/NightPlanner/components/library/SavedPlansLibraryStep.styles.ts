import { app_colors, gaps } from "../../../../../helpers/variables";

export const savedPlansLibraryStepStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: gaps.sideBySideCards,
  },

  empty: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
    paddingVertical: 10,
  },
  emptyContainer: {
    display: "flex" as const,
    flexDirection: "column" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
};
