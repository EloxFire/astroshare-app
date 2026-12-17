import { app_colors, spacing, typography, withOpacity } from "../../../helpers/variables";

// Exporté pour ScrollHeader, qui cale sa parallaxe et sa barre compacte dessus.
export const HERO_HEADER_HEIGHT = 250;

export const screenHeaderStyles = {
  container: {
    flexDirection: "column" as const,
    paddingHorizontal: spacing.screen.horizontal,
    paddingBottom: 12,
    gap: 12,
    backgroundColor: app_colors.primary.main,

    noBackground: {
      backgroundColor: "transparent",
    },

    light: {
      backgroundColor: app_colors.background,
      paddingBottom: 0,
    },

    // Variante "hero" (photo ou fond uni, header secondaire uniquement) : hauteur fixe ; le
    // contenu garde la mise en page du header secondaire, seules ses couleurs passent en blanc
    // (voir onHero). Image/couleur et calques sont positionnés en absolu derrière le contenu
    // (safe area comprise).
    withHero: {
      height: HERO_HEADER_HEIGHT,

      // Deux pièges évités par ce conteneur :
      // - sur un enfant en absolu, RN calcule les width/height en % sur la zone de contenu du parent
      //   (paddings horizontaux et safe area déduits), alors que top/left/right/bottom se calculent
      //   sur la boîte entière : ici, uniquement les 4 bords à 0 ;
      // - une <Image> en require() reçoit d'office la taille du fichier (ex: 1074×600) en
      //   width/height, qui l'emporte sur les 4 bords à 0 : l'image débordait alors sur tout
      //   l'écran (pas de souci avec { uri }, qui n'a pas de taille intrinsèque).
      // Le conteneur prend donc le cadre exact du header, et l'image le remplit en 100% — ce qui
      // remplace sa taille intrinsèque, sans risque cette fois puisque le conteneur n'a pas de padding.
      imageContainer: {
        position: "absolute" as const,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,

        image: {
          width: "100%" as const,
          height: "100%" as const,
          resizeMode: "cover" as const,
        },
      },

      // Dégradé sombre sous le texte (voir IMAGE_SCRIM_STOPS dans ScreenHeader.tsx, uniquement sur
      // une photo), sur toute la hauteur — mêmes règles que imageContainer : les 4 bords à 0, pas de %.
      overlay: {
        position: "absolute" as const,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      },
    },

    homeHeader: {
      flexDirection: "row" as const,
      justifyContent: "space-between" as const,
      alignItems: "center" as const,

      icons: {
        flexDirection: "row" as const,
        gap: 10,
      }
    },
    
    titleContainer: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      marginTop: 10,

      // Seulement quand trailingElement est fourni : pousse ce dernier contre le bord droit, sans
      // changer la mise en page du titre/sous-titre par ailleurs (toujours alignés à gauche).
      titleBlock: {
        flex: 1,
      },

      title: {
        ...typography.ztNature.screenTitle,
        color: app_colors.white,
        whiteSpace: "pre-line" as const,

        light: {
          fontSize: 20,
          color: app_colors.primary.main,
        },

        // Header "hero" (photo ou fond uni) : seule la couleur change (taille/police de la variante d'origine).
        onHero: {
          color: app_colors.white,
        },
        noBackground: {
          color: app_colors.white,
        },

        // `main` + `compact` : même taille que la variante secondaire (`light`), mais en blanc —
        // pour un header fusionné avec un bloc attenant qui porte déjà la mise en avant visuelle
        // (ex: SatelliteDetailsScreen, où le titre est repris en grand juste en dessous).
        compact: {
          fontSize: 20,
        }
      },

      subtitle: {
        fontFamily: "DMMonoMedium",
        fontSize: 12,
        textTransform: "uppercase" as const,
        color: app_colors.primary.medium,
        whiteSpace: "pre-line" as const,

        light: {
          fontSize: 16,
          color: app_colors.primary.main,
        },

        // Même logique que title.onHero ; blanc atténué pour garder la hiérarchie titre/sous-titre
        // (équivalent de primary.medium sur fond clair).
        onHero: {
          color: withOpacity(app_colors.white, 0.8),
        },

        // Header principal (fond primary.main, pas de hero) : même teinte que onHero, le fond est
        // le même violet sombre dans les deux cas.
        onDark: {
          color: withOpacity(app_colors.white, 0.8),
        }
      }
    },
  },
  backButton: {
    width: 24,
    height: 24,
    borderRadius: 18,
    marginRight: 8,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
};
