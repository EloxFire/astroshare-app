import { app_colors } from "../../../helpers/variables";

export const editProfileScreenStyles = {
  section: {
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 10,
    marginBottom: 10,
  },

  pictureGrid: {
    display: "flex" as const,
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 14,

    item: {
      alignItems: "center" as const,
      gap: 4,
      width: 64,
    },

    // Base partagée par la photo et le repli "aucune image" — le contour de sélection
    // (thumbnail.selected) se pose sur l'un ou l'autre.
    thumbnail: {
      width: 64,
      height: 64,
      borderRadius: 32,
      borderWidth: 2,
      borderColor: "transparent",

      // Uniquement sur l'<Image>, jamais sur la View de repli : `resizeMode` n'existe pas en style
      // de View (RN le rejette), les deux variantes doivent donc rester des objets de style séparés.
      photo: {
        resizeMode: "cover" as const,
      },

      placeholder: {
        backgroundColor: app_colors.accent.light,
        alignItems: "center" as const,
        justifyContent: "center" as const,
      },

      selected: {
        borderColor: app_colors.accent.main,
      },
    },

    label: {
      fontSize: 9,
      fontFamily: "DMMonoRegular",
      color: app_colors.primary.medium,
      textAlign: "center" as const,
    },
  },
};
