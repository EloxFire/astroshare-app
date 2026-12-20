import { View, useWindowDimensions } from "react-native";
import { HomeWidgetPreference } from "../../../types/widgets/HomeWidget";
import { HOME_WIDGETS_REGISTRY } from "../../../helpers/widgets/widgetsRegistry";
import { getGridRowCount, packWidgets } from "../../../helpers/widgets/widgetGrid";
import { spacing } from "../../../helpers/variables";
import { widgetGridStyles as styles } from "./WidgetGrid.styles";

const GRID_COLUMNS = 2;
const GRID_GAP = 10;
// Une case n'est pas carrée : plus large que haute, comme sur la maquette fournie par
// l'utilisateur (cartes "paysage" plutôt que des tuiles carrées trop massives).
const ROW_HEIGHT_RATIO = 0.62;

interface WidgetGridProps {
  // Déjà filtrés (widgets activés) et triés dans l'ordre choisi par l'utilisateur — voir
  // CustomizeWidgetsScreen et le sélecteur côté HomeScreen. `preference.size`, s'il est présent,
  // prime sur la taille par défaut du registre (voir CustomizeWidgetsScreen, "redimensionner").
  preferences: HomeWidgetPreference[];
}

// Grille à 2 colonnes, tailles mixtes (1x1/2x1/1x2/2x2, voir packWidgets) façon widgets iOS :
// React Native n'a pas de grid CSS, donc chaque tuile est positionnée en pixels absolus plutôt que
// posée par un layout déclaratif.
const WidgetGrid = ({ preferences }: WidgetGridProps) => {
  const { width: screenWidth } = useWindowDimensions();

  const availableWidth = screenWidth - spacing.screenMargin * 2;
  const tileWidth = (availableWidth - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
  const rowHeight = tileWidth * ROW_HEIGHT_RATIO;

  const widgets = preferences
    .map((pref) => {
      const definition = HOME_WIDGETS_REGISTRY.find((widget) => widget.id === pref.id);
      return definition ? { ...definition, size: pref.size ?? definition.size } : undefined;
    })
    .filter((widget): widget is (typeof HOME_WIDGETS_REGISTRY)[number] => widget !== undefined);

  const placements = packWidgets(widgets);
  const rowCount = getGridRowCount(placements);
  const gridHeight = rowCount > 0 ? rowCount * rowHeight + (rowCount - 1) * GRID_GAP : 0;

  return (
    <View style={[styles.grid, { height: gridHeight }]}>
      {placements.map(({ item: widget, placement }) => (
        <View
          key={widget.id}
          style={{
            position: "absolute",
            left: placement.x * (tileWidth + GRID_GAP),
            top: placement.y * (rowHeight + GRID_GAP),
            width: placement.w * tileWidth + (placement.w - 1) * GRID_GAP,
            height: placement.h * rowHeight + (placement.h - 1) * GRID_GAP,
          }}
        >
          <widget.Component />
        </View>
      ))}
    </View>
  );
};

export default WidgetGrid;
