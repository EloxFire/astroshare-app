import { gaps } from "../../../../../helpers/variables";

export const favoriteLocationListStyles = {
  list: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: gaps.sideBySideCards,
  },
};
