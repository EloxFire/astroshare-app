import { gaps } from "../../../../helpers/variables";

export const tonightStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: gaps.sectionSeparator.after,
  },

  grid: {
    display: "flex" as const,
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,
  },

  loader: {
    paddingVertical: 24,
  },
}