import { gaps } from "../../../../../helpers/variables";

export const programModeSectionStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 12,
  },

  modeRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: gaps.sideBySideCards,

    card: {
      flex: 1,
    },
  },
};
