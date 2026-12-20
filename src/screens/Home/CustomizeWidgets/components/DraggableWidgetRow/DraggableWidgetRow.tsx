import type { ReactNode } from "react";
import { useState } from "react";
import { View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { LinearTransition, runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { GripVertical } from "lucide-react-native";
import { app_colors } from "../../../../../helpers/variables";
import { draggableWidgetRowStyles as styles } from "./DraggableWidgetRow.styles";

interface DraggableWidgetRowProps {
  index: number;
  // Hauteur de chaque ligne (dans son ordre actuel), mesurée via onLayout — nécessaire pour situer
  // le point de dépose : les lignes n'ont pas toutes la même hauteur (bloc satellite ISS/CSS en
  // plus pour certaines).
  onMeasure: (index: number, height: number) => void;
  // Reçoit le déplacement vertical brut au relâchement ; le calcul de l'index cible se fait côté
  // écran, qui a accès aux hauteurs de toutes les lignes.
  onDragEnd: (fromIndex: number, translationY: number) => void;
  style?: ViewStyle | (ViewStyle | undefined | false)[];
  // Render prop plutôt que de simples children : la poignée doit s'insérer dans la ligne
  // principale (à la place des anciens boutons haut/bas), pas se rajouter en bloc à part.
  children: (handle: ReactNode) => ReactNode;
}

/**
 * Enveloppe une ligne de `CustomizeWidgetsScreen` pour la rendre réordonnable par glisser-déposer,
 * via une poignée dédiée plutôt que toute la ligne (évite tout conflit avec le switch/les chips de
 * taille, et avec le défilement vertical de la ScrollView parente).
 *
 * `layout={LinearTransition}` anime automatiquement les autres lignes vers leur nouvelle position
 * dès que l'ordre change dans le tableau de préférences — pas de calcul de position manuel pour
 * elles. Seule la ligne activement glissée est pilotée à la main via `translateY`.
 */
const DraggableWidgetRow = ({ index, onMeasure, onDragEnd, style, children }: DraggableWidgetRowProps) => {
  const { t } = useTranslation("home/widgets");
  const translateY = useSharedValue(0);
  const [isDragging, setIsDragging] = useState(false);

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      runOnJS(setIsDragging)(true);
    })
    .onUpdate((event) => {
      translateY.value = event.translationY;
    })
    .onEnd((event) => {
      runOnJS(onDragEnd)(index, event.translationY);
      translateY.value = 0;
    })
    .onFinalize(() => {
      runOnJS(setIsDragging)(false);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => onMeasure(index, event.nativeEvent.layout.height);

  const handle = (
    <GestureDetector gesture={panGesture}>
      <View style={styles.handle} hitSlop={8} accessibilityLabel={t("customize.dragHandle")}>
        <GripVertical size={16} color={app_colors.primary.medium} />
      </View>
    </GestureDetector>
  );

  return (
    <Animated.View
      layout={LinearTransition.duration(220)}
      onLayout={handleLayout}
      style={[style, animatedStyle, isDragging && styles.dragging]}
    >
      {children(handle)}
    </Animated.View>
  );
};

export default DraggableWidgetRow;
