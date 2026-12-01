import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Cloud, Compass, Focus, Hexagon, LayoutGrid, type LucideIcon, Mountain, Network, Type } from "lucide-react-native";
import { DARK_GLASS_ICON_ACTIVE } from "../../../helpers/planetarium/utils/darkGlass";
import type { LayerVisibility } from "../ExploreScreen.layers";
import { layerSettingsPanelStyles as styles } from "./LayerSettingsPanel.styles";

interface LayerSettingsPanelProps {
  visible: boolean;
  layerVisibility: LayerVisibility;
  onToggle: (key: keyof LayerVisibility) => void;
  onClose: () => void;
  top: number;
}

const ROWS: { key: keyof LayerVisibility; icon: LucideIcon; titleKey: string }[] = [
  { key: "constellationLines", icon: Network, titleKey: "layers.constellationLines" },
  { key: "constellationNames", icon: Type, titleKey: "layers.constellationNames" },
  { key: "constellationBoundaries", icon: Hexagon, titleKey: "layers.constellationBoundaries" },
  { key: "constellationFocusMode", icon: Focus, titleKey: "layers.constellationFocusMode" },
  { key: "eqGrid", icon: LayoutGrid, titleKey: "layers.eqGrid" },
  { key: "azGrid", icon: Compass, titleKey: "layers.azGrid" },
  { key: "ground", icon: Mountain, titleKey: "layers.ground" },
  { key: "atmosphere", icon: Cloud, titleKey: "layers.atmosphere" },
];

/**
 * Panneau de bascule des couches (phase 7), en grille d'icônes façon Stellarium (retour utilisateur) :
 * chaque bouton est son propre toggle (icône + libellé blancs à pleine opacité quand activé, opacité
 * réduite quand désactivé), plus de liste de lignes à SwitchButton séparé. Fond transparent plein
 * écran DERRIÈRE la carte pour se fermer au tap en dehors (la carte, rendue après/par-dessus, capte
 * ses propres taps en priorité).
 */
const LayerSettingsPanel = ({ visible, layerVisibility, onToggle, onClose, top }: LayerSettingsPanelProps) => {
  const { t } = useTranslation("explore");
  if (!visible) return null;

  return (
    <>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={[styles.card, { top }]}>
        {ROWS.map((row) => {
          const active = layerVisibility[row.key];
          return (
            <TouchableOpacity
              key={row.key}
              style={[styles.item, !active && styles.item.inactive]}
              activeOpacity={0.7}
              onPress={() => onToggle(row.key)}
            >
              <row.icon size={22} color={DARK_GLASS_ICON_ACTIVE} />
              <Text style={styles.item.title}>{t(row.titleKey)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
};

export default LayerSettingsPanel;
