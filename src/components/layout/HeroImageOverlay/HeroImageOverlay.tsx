import { ReactNode, useState } from "react";
import { LayoutChangeEvent, StyleProp, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { app_colors } from "../../../helpers/variables";
import { easedGradientStops } from "../../../helpers/gradients";
import { heroImageOverlayStyles as styles } from "./HeroImageOverlay.styles";

// Dégradé transparent → `overlayColor` sur le tiers inférieur de l'image : juste assez pour que le
// texte posé dessus (voir `children`) reste lisible, sans assombrir toute la photo. Le tiers
// supérieur garde l'image intacte (SVG prolonge le premier stop avant son offset).
const OVERLAY_FADE_START = 0.1;
const OVERLAY_FADE_END = 1;
const OVERLAY_STOPS = easedGradientStops(OVERLAY_FADE_START, OVERLAY_FADE_END, 0, 1);

interface HeroImageOverlayProps {
  uri?: string;
  // Fond uni affiché à la place de l'image quand `uri` est absent (ex: ressource sans couverture) —
  // le texte reste lisible sans dégradé, déjà sur un fond opaque.
  fallbackColor?: string;
  overlayColor?: string;
  style?: StyleProp<ViewStyle>;
  // Posé en haut à gauche, sous l'encoche/la barre de statut (ex: bouton retour) — absent par
  // défaut (ex: FeaturedResourceCard, une carte dans le flux normal, jamais collée au bord de
  // l'écran : l'inset de sécurité n'y aurait pas de sens).
  topContent?: ReactNode;
  // Posé en bas de l'image, par-dessus le dégradé (ex: surtitre + titre + pastilles) — en flux
  // normal (pas en position absolue) : si son contenu a besoin de plus de place que `style` ne
  // réserve (ex: pastilles qui passent sur deux lignes), le hero grandit avec lui plutôt que de le
  // rogner.
  children?: ReactNode;
}

export const HeroImageOverlay = ({ uri, fallbackColor = app_colors.primary.main, overlayColor = app_colors.primary.main, style, topContent, children }: HeroImageOverlayProps) => {
  // `width/height="100%"` sur <Svg> ne suit pas la taille réelle du conteneur quand celle-ci dépend
  // de son propre contenu (voir `children` ci-dessus) : react-native-svg ne la recalcule pas après
  // le premier rendu, le dégradé restait calé sur une hauteur plus courte que celle, finale, atteinte
  // une fois les pastilles sur deux lignes — d'où le bas du hero qui ne finissait jamais de se fondre
  // dans `overlayColor`. On mesure donc la taille réellement posée (onLayout) et on la donne en dur
  // au SVG, qui se redessine alors à chaque changement de taille.
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((previous) => (previous && previous.width === width && previous.height === height ? previous : { width, height }));
  };

  return (
    <View style={[styles.container, { justifyContent: topContent ? "space-between" : "flex-end" }, style]} onLayout={handleLayout}>
      {uri ? (
        <>
          <Image source={{ uri }} style={styles.fill} contentFit="cover" />
          {size && (
            <Svg style={styles.fill} width={size.width} height={size.height}>
              <Defs>
                <LinearGradient id="heroImageOverlayFade" x1="0" y1="0" x2="0" y2="1">
                  {OVERLAY_STOPS.map(({ offset, opacity }) => (
                    <Stop key={offset} offset={offset} stopColor={overlayColor} stopOpacity={opacity} />
                  ))}
                </LinearGradient>
              </Defs>
              <Rect width={size.width} height={size.height} fill="url(#heroImageOverlayFade)" />
            </Svg>
          )}
        </>
      ) : (
        <View style={[styles.fill, { backgroundColor: fallbackColor }]} />
      )}

      {topContent && (
        <SafeAreaView edges={["top"]} pointerEvents="box-none">
          {topContent}
        </SafeAreaView>
      )}

      <View style={styles.content}>{children}</View>
    </View>
  );
};
