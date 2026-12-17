import { app_colors, radius } from "../../../helpers/variables";
import { HERO_HEADER_HEIGHT } from "../ScreenHeader/ScreenHeader.styles";

// Hauteur du fondu du hero (image ou couleur unie) vers la couleur de fond, en bas : assez long
// pour rester doux, assez court pour laisser l'essentiel du hero visible.
// Arrondi : une hauteur fractionnaire tombe entre deux pixels et accentue le lissage des bords du SVG.
const HERO_FADE_HEIGHT = Math.round(HERO_HEADER_HEIGHT * 0.35);
// Le contenu remonte d'autant sur le bas du hero : son haut (padding + titre de la page) se
// pose sur la fin du fondu, déjà quasi opaque, au lieu de ne commencer qu'une fois le fondu fini.
const CONTENT_OVERLAP = 40;
// Le fond opaque remonte de quelques pixels sur la fin du fondu (déjà à ~100%, donc sans effet
// visible) : le bord du SVG est lissé (anti-aliasing), sa dernière rangée de pixels n'est que
// partiellement couverte et laissait voir le hero brut, sombre — une ligne parasite. Le fond
// opaque, lui, a des bords nets.
const FADE_SEAM_COVER = 2;
// Petit fondu local en bas du hero, variante `roundedBottom` (voir roundedHeroContainer) :
// bien plus court que HERO_FADE_HEIGHT, juste de quoi adoucir la coupure nette des coins arrondis
// sans masquer l'essentiel du hero.
const ROUNDED_HERO_FADE_HEIGHT = 70;

export const scrollHeaderStyles = {
  container: {
    flex: 1,
  },

  content: {
    marginTop: -CONTENT_OVERLAP,

    // Variante `roundedBottom` : pas de fondu à raccorder, juste assez de remontée pour que ce
    // bloc (opaque, coins carrés en haut) couvre l'encoche des coins bas arrondis du hero avec
    // son propre fond plein — voir roundedHeroContainer et ScrollHeader.tsx.
    noOverlap: {
      marginTop: -radius.heroCard,
    },

    // Le contenu glisse par-dessus le hero (parallaxe) : il lui faut un fond opaque, sinon
    // le hero, qui défile plus lentement, apparaîtrait derrière le texte de la page. Ce fond ne
    // commence qu'au bas du hero (à FADE_SEAM_COVER près) : les premiers pixels du contenu
    // restent transparents, posés sur la fin du fondu. Rendu après le fondu, pour le recouvrir.
    background: {
      position: "absolute" as const,
      top: CONTENT_OVERLAP - FADE_SEAM_COVER,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: app_colors.background,

      // `disableFade` : pas de fondu à raccorder, ce fond opaque couvre alors tout le
      // chevauchement d'un bord net (au lieu de ne recouvrir que la fin du fondu).
      noFade: {
        top: 0,
      },
    },

    // Fondu porté par le contenu (et qui déborde au-dessus de lui, sur le hero), terminé
    // exactement là où commence le fond opaque. Attaché au contenu plutôt qu'au header : avec la
    // parallaxe, le contenu remonte plus vite que le hero, et un fondu fixé au header laisserait
    // le fond opaque remonter dans une zone pas encore fondue (ligne nette). Ici, la jonction
    // reste fondue à toute position de scroll.
    fade: {
      position: "absolute" as const,
      left: 0,
      right: 0,
      top: CONTENT_OVERLAP - HERO_FADE_HEIGHT,
      height: HERO_FADE_HEIGHT,
    },
  },

  // Coins bas arrondis plutôt qu'un fondu (voir `roundedBottom`) : recadre le hero (et son scrim
  // de titre, posé par ScreenHeader pour la variante image) à ce rayon — seuls les coins bas sont
  // visibles, les coins haut sont sous la barre de statut/hors écran.
  roundedHeroContainer: {
    overflow: "hidden" as const,
    borderBottomLeftRadius: radius.heroCard,
    borderBottomRightRadius: radius.heroCard,

    // Petit fondu local (voir ROUNDED_HERO_FADE_HEIGHT) : à l'intérieur de ce conteneur, donc
    // recadré par les mêmes coins arrondis et borné à la hauteur du hero — ne peut pas déborder
    // sur le reste de la page (voir le précédent essai avec `fadeColor` sur content.background).
    bottomFade: {
      position: "absolute" as const,
      left: 0,
      right: 0,
      bottom: 0,
      height: ROUNDED_HERO_FADE_HEIGHT,
    },
  },

  // Barre compacte (header secondaire classique) collée en haut, par-dessus le ScrollView.
  compactHeader: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: 10,
    // Même fond que le header secondaire : sans ça, le paddingBottom serait une bande transparente
    // (le fond est peint par le ScreenHeader à l'intérieur, pas par ce conteneur).
    backgroundColor: app_colors.background,
  },
};
