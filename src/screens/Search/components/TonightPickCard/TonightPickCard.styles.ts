import { app_colors, radius, withOpacity } from "../../../../helpers/variables";

export const tonightPickCardStyles = {
  card: {
    flexBasis: "48%" as const,
    flexGrow: 1,
    borderRadius: radius.heroCard,
    padding: 10,
    display: "flex" as const,
    flexDirection: "column" as const,
    position: "relative" as const,
    backgroundColor: app_colors.primary.main,

    // Pastille de position (zénith ou point cardinal + hauteur), en vignette au-dessus de
    // l'illustration — pas dans la maquette d'origine, gardée car c'est la seule info qui dit
    // pourquoi cet objet est "bien placé ce soir".
    badge: {
      position: "absolute" as const,
      top: 12,
      right: 12,
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderRadius: radius.pill,
      backgroundColor: withOpacity(app_colors.white, 0.15),

      text: {
        fontFamily: "DMMonoMedium",
        fontSize: 9,
        textTransform: "uppercase" as const,
        color: app_colors.white,
      }
    },

    // Illustration de catégorie centrée, avec un anneau pointillé décoratif derrière (pas une vraie
    // orbite, juste un rappel du cercle de CatalogObjectIcon) — l'anneau est positionné en absolu
    // pour se superposer à l'icône plutôt que de s'empiler dessous dans le flux.
    illustration: {
      alignSelf: "flex-start" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },

    name: {
      fontFamily: "ZTNatureBold",
      fontSize: 15,
      color: app_colors.white,
    },

    subtitle: {
      fontFamily: "DMMonoMedium",
      fontSize: 10,
      textTransform: "uppercase" as const,
      marginBottom: 2,
      color: app_colors.yellow.light,
    },
  },
};
