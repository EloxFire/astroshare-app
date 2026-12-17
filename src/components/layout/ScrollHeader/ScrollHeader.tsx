import { ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { Animated, ImageSourcePropType, NativeScrollEvent, NativeSyntheticEvent, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { ScreenHeader } from "../ScreenHeader/ScreenHeader";
import { HERO_HEADER_HEIGHT } from "../ScreenHeader/ScreenHeader.styles";
import { app_colors } from "../../../helpers/variables";
import { easedGradientStops } from "../../../helpers/gradients";
import { scrollHeaderStyles } from "./ScrollHeader.styles";

// Le hero défile à cette fraction de la vitesse du contenu (0.5 = deux fois moins vite) : le
// contenu glisse par-dessus, effet de profondeur (parallaxe).
const HERO_PARALLAX_SPEED = 0.5;
// Distance de scroll sur laquelle la barre compacte apparaît en fondu.
const COMPACT_HEADER_FADE_DISTANCE = 40;
// Fondu hero → couleur cible : 16 stops pour que la courbe adoucie reste parfaitement lisse sur
// toute sa hauteur (voir HERO_FADE_HEIGHT dans ScrollHeader.styles.ts).
const HERO_FADE_STOPS = easedGradientStops(0, 1, 0, 1, 16);
// Petit fondu de la variante `roundedBottom` (voir ROUNDED_HERO_FADE_HEIGHT) : moins de stops,
// la hauteur est bien plus courte donc la courbe reste lisse avec moins de paliers.
const ROUNDED_HERO_FADE_STOPS = easedGradientStops(0, 1, 0, 1, 10);

interface ScrollHeaderProps {
  title: string;
  subtitle?: string;
  // Le hero est soit une photo, soit un fond uni — fournir l'un ou l'autre (si les deux sont
  // donnés, l'image est prioritaire). Voir ScreenHeader (props `image`/`heroColor`) pour le détail
  // du rendu ; dans les deux cas le header passe à une hauteur fixe, texte et bouton retour en blanc.
  image?: ImageSourcePropType;
  backgroundColor?: string;
  disableBackButton?: boolean;
  // Élément aligné à droite du titre (ex: bouton favori, voir ScreenHeader) — posé seulement sur le
  // header plein (sur le hero) : une fois la barre compacte apparue, le bouton serait rendu une
  // seconde fois dans ce header-là, qui n'a pas la même teinte de fond (voir ScreenHeader) ; plutôt
  // que de lui faire deviner sa propre couleur selon l'état de collapse, on le limite à l'état initial,
  // pleinement visible tant qu'on n'a pas scrollé.
  trailingElement?: ReactNode;
  // Coins bas arrondis (radius.heroCard) plutôt que le fondu par défaut vers la couleur de fond —
  // pour quand le premier élément de `children` est déjà un bloc opaque avec sa propre couleur (ex:
  // ObjectDetailsScreen, dont le bloc badges/stats reprend le fond primary.main du repli sans
  // photo) : une coupure nette et arrondie plutôt qu'un dégradé, qui ferait de toute façon
  // apparaître la couleur de CE bloc en-dessous du fondu, pas celle du fond de page normal.
  roundedBottom?: boolean;
  // Couleur du petit fondu local en bas du hero, seulement avec `roundedBottom` (ignoré
  // sinon) — à assortir à la couleur du bloc opaque juste en dessous pour une transition adoucie
  // plutôt qu'une coupure net. Omis : coupure nette, sans fondu (comportement par défaut).
  roundedFadeColor?: string;
  // Retire le dégradé de fondu en bas du hero (voir HERO_FADE_STOPS) : coupure nette à la même
  // position, mais sans transition — toujours couverte par un fond opaque (contrairement à
  // `roundedBottom`, qui change aussi le chevauchement du contenu et arrondit les coins). Ignoré si
  // `roundedBottom` est fourni, qui n'a de toute façon jamais de fondu.
  disableFade?: boolean;
  children: ReactNode;
}

// Écran à header hero (photo ou fond uni) qui défile avec le contenu : le hero (ScreenHeader,
// variante image/heroColor) défile plus lentement que le contenu, qui glisse par-dessus en se
// fondant dedans. Une fois le hero passé sous le haut de l'écran, une barre compacte (le header
// secondaire classique : retour + titre) apparaît en fondu et reste collée en haut, et la barre de
// statut repasse en icônes foncées. Le contenu est rendu dans un ScrollView : pas de FlatList
// dedans (une liste virtualisée ne peut pas vivre dans un ScrollView vertical).
export const ScrollHeader = ({ title, subtitle, image, backgroundColor, disableBackButton, trailingElement, roundedBottom = false, roundedFadeColor, disableFade = false, children }: ScrollHeaderProps) => {
  const scrollY = useRef(new Animated.Value(0)).current;
  const [compactHeaderHeight, setCompactHeaderHeight] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const collapsedRef = useRef(false);

  // Sans photo ni couleur, il n'y a pas de hero à proprement parler : la barre pleine (ScreenHeader
  // ci-dessous, avec trailingElement/subtitle) ne doit pas prendre HERO_HEADER_HEIGHT, qui créerait
  // un grand bandeau vide ; elle doit faire exactement la hauteur de la barre compacte, ni plus ni
  // moins (voir le style forcé plus bas) — tout le calcul de scroll s'aligne alors sur cette hauteur.
  const hasHero = image !== undefined || backgroundColor !== undefined;
  const heroHeight = hasHero ? HERO_HEADER_HEIGHT : compactHeaderHeight;
  // Sans hero, les deux barres ont la même hauteur : déjà entièrement collée/collapsed dès le
  // montage, sans attendre un geste de scroll (sinon la barre de statut resterait en clair sur un
  // fond clair, illisible — voir useFocusEffect plus bas).
  const effectiveCollapsed = hasHero ? collapsed : true;

  // Le contenu (opaque) remonte à pleine vitesse : la partie visible du hero s'arrête donc à
  // heroHeight - scroll. Elle est entièrement sous la barre compacte à partir de ce seuil.
  const fullyCollapsedAt = heroHeight - compactHeaderHeight;
  const compactHeaderFadeStart = fullyCollapsedAt - COMPACT_HEADER_FADE_DISTANCE;

  const compactHeaderOpacity = scrollY.interpolate({
    inputRange: [compactHeaderFadeStart, fullyCollapsedAt],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const heroTranslateY = scrollY.interpolate({
    inputRange: [0, Math.max(heroHeight, 1)],
    outputRange: [0, heroHeight * (1 - HERO_PARALLAX_SPEED)],
    extrapolate: "clamp",
  });

  // Animations sur le thread natif ; côté JS, on ne réagit qu'au franchissement du seuil (à
  // mi-fondu de la barre compacte) pour la barre de statut et les clics : pas de re-render à
  // chaque frame de scroll.
  const handleScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
          const isCollapsed = event.nativeEvent.contentOffset.y >= compactHeaderFadeStart + COMPACT_HEADER_FADE_DISTANCE / 2;
          if (isCollapsed !== collapsedRef.current) {
            collapsedRef.current = isCollapsed;
            setCollapsed(isCollapsed);
          }
        },
      }),
    [scrollY, compactHeaderFadeStart]
  );

  // ScreenHeader (variante hero) passe déjà la barre de statut en "light" au focus, et en "dark"
  // en quittant l'écran. Cet effet-ci s'exécute après le sien à chaque focus (les effets d'un
  // enfant passent avant ceux du parent, et les listeners de focus sont appelés dans l'ordre
  // d'abonnement) ainsi qu'à chaque bascule : c'est donc lui qui décide tant que l'écran a le
  // focus, selon que le hero ou la barre compacte (fond clair) est sous la barre de statut.
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle(effectiveCollapsed ? "dark" : "light");
    }, [effectiveCollapsed])
  );

  return (
    <View style={scrollHeaderStyles.container}>
      {/* bounces={false} : sur iOS, tirer au-delà du haut ferait apparaître la couleur de fond
          au-dessus du hero. */}
      <Animated.ScrollView onScroll={handleScroll} scrollEventThrottle={16} bounces={false}>
        <Animated.View style={[{ transform: [{ translateY: heroTranslateY }] }, roundedBottom && scrollHeaderStyles.roundedHeroContainer, !hasHero && { height: heroHeight, overflow: "hidden" as const }]}>
          <ScreenHeader title={title} subtitle={subtitle} main={false} image={image} heroColor={backgroundColor} disableBackButton={disableBackButton} trailingElement={trailingElement} />

          {roundedBottom && roundedFadeColor && (
            <View pointerEvents="none" style={scrollHeaderStyles.roundedHeroContainer.bottomFade}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id="scrollHeaderRoundedFade" x1="0" y1="0" x2="0" y2="1">
                    {ROUNDED_HERO_FADE_STOPS.map(({ offset, opacity }) => (
                      <Stop key={offset} offset={offset} stopColor={roundedFadeColor} stopOpacity={opacity} />
                    ))}
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#scrollHeaderRoundedFade)" />
              </Svg>
            </View>
          )}
        </Animated.View>

        <View style={[scrollHeaderStyles.content, roundedBottom && scrollHeaderStyles.content.noOverlap]}>
          {!roundedBottom && !disableFade && (
            // Une seule couleur (celle du fond) dont seule l'opacité varie, jamais "transparent" :
            // transparent = noir à 0% d'opacité, ce qui salirait le milieu du fondu.
            <View pointerEvents="none" style={scrollHeaderStyles.content.fade}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id="scrollHeaderFade" x1="0" y1="0" x2="0" y2="1">
                    {HERO_FADE_STOPS.map(({ offset, opacity }) => (
                      <Stop key={offset} offset={offset} stopColor={app_colors.background} stopOpacity={opacity} />
                    ))}
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#scrollHeaderFade)" />
              </Svg>
            </View>
          )}

          {!roundedBottom && (
            // Sans fondu (disableFade) : couvre tout le chevauchement d'un bord net plutôt que de
            // juste recouvrir la dernière rangée de pixels du fondu (voir FADE_SEAM_COVER).
            <View pointerEvents="none" style={[scrollHeaderStyles.content.background, disableFade && scrollHeaderStyles.content.background.noFade]} />
          )}

          {children}
        </View>
      </Animated.ScrollView>

      {/* Invisible et traversable par les touches tant que le hero est visible, pour ne pas
          bloquer le scroll qui démarre sur le haut du hero. */}
      <Animated.View
        pointerEvents={effectiveCollapsed ? "auto" : "none"}
        style={[scrollHeaderStyles.compactHeader, { opacity: compactHeaderOpacity }]}
        onLayout={(event) => setCompactHeaderHeight(event.nativeEvent.layout.height)}
      >
        <ScreenHeader title={title} main={false} disableBackButton={disableBackButton} />
      </Animated.View>
    </View>
  );
};
