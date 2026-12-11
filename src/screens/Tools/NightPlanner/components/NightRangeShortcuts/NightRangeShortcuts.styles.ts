import { app_colors, gaps, radius, spacing, typography, withOpacity } from "../../../../../helpers/variables";

// Variante sombre (posée dans la carte "Quand ?") : pastille active en jaune, inactive en blanc
// translucide — même esprit que les autres accents sur fond sombre de l'app (ex: AddSession).
export const nightRangeShortcutsStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: gaps.chips,

    button: {
      flex: 1,
      alignItems: "center" as const,
      paddingVertical: spacing.chip.vertical,
      paddingHorizontal: spacing.chip.horizontal,
      borderRadius: radius.pill,
      backgroundColor: withOpacity(app_colors.white, 0.12),

      active: {
        backgroundColor: app_colors.yellow.main,
      },

      text: {
        ...typography.dmMono.semiBold.chip,
        color: withOpacity(app_colors.white, 0.8),
        textTransform: "uppercase" as const,

        active: {
          color: app_colors.primary.main,
        },
      },
    },
  },
};
