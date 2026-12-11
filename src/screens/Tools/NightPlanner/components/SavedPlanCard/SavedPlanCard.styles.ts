import { app_colors, radius } from "../../../../../helpers/variables";

export const savedPlanCardStyles = {
  row: {
    display: "flex" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,

    card: {
      flex: 1,
    },

    deleteButton: {
      width: 38,
      height: 38,
      borderRadius: radius.badge38,
      backgroundColor: app_colors.red.light,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
  },
};
