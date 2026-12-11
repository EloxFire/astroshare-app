import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors, gaps, radius, spacing, typography } from "../../../helpers/variables";

export const chipsMultiSelectStyles = {
  container: {
    display: "flex" as const,
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    ...globalStyles.defaultCard,

    title: {
      color: app_colors.primary.medium,
      fontFamily: "ZTNatureRegular",
      fontSize: 14,
      marginBottom: 10
    },

    chipsRow: {
      display: "flex" as const,
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: gaps.sideBySideCards,
      
      chip: {
        display: "flex" as const,
        flexDirection: "row" as const,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        gap: 6,
        paddingVertical: spacing.chip.vertical,
        paddingHorizontal: spacing.chip.horizontal,
        borderRadius: radius.pill,
        backgroundColor: app_colors.accent.light,
        // `flex: 1` (flexBasis 0%) forcerait une largeur égale entre toutes les pastilles de la
        // ligne, en ignorant la taille de leur contenu (texte tronqué sur plusieurs lignes, cf.
        // historique) — flexGrow seul (flexBasis "auto" implicite, flexShrink à 0) garde chaque
        // pastille à sa taille naturelle et ne répartit que l'espace EN PLUS pour remplir la ligne.
        flexGrow: 1,
        flexShrink: 0,

        active: {
          backgroundColor: app_colors.accent.main,
        },
  
        text: {
          ...typography.dmMono.semiBold.chip,
          color: app_colors.primary.main,
          textTransform: "uppercase" as const,
  
          active: {
            color: app_colors.white,
          },
        },

        // Illustration bitmap (ex: catalog-icons) : jamais teintée, elle garde ses couleurs propres
        // qu'elle que soit la sélection — contrairement à un pictogramme Lucide (couleur via sa
        // propre prop `color`, voir ChipsMultiSelect.tsx).
        image: {
          width: 16,
          height: 16,
          resizeMode: "contain" as const,
        }
      },
    }

  },
};
