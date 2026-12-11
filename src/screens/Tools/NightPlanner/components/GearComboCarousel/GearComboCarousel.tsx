import { ScrollView } from "react-native";
import { useTranslation } from "react-i18next";
import { Camera, CircleOff, Telescope } from "lucide-react-native";
import IconButtonCard from "../../../../../components/cards/IconButtonCard/IconButtonCard";
import { gearComboCarouselStyles } from "./GearComboCarousel.styles";
import { getComboLabel, type FieldSimulatorCombo } from "../../../../../helpers/fieldSimulator/setupCombos";
import { app_colors } from "../../../../../helpers/variables";

type GearComboCarouselProps = {
  combos: FieldSimulatorCombo[];
  selectedComboId: string | null;
  onSelect: (comboId: string | null) => void;
};

// Carrousel horizontal des combinaisons matériel disponibles (télescope+oculaire ou
// télescope+caméra, voir getFieldSimulatorCombos) — pas de jumelles en v1, le carrousel reste
// simplement vide si l'utilisateur n'a que ça. Une première carte "Sans matériel" permet de
// désélectionner explicitement (aucun filtre de champ appliqué).
const GearComboCarousel = ({ combos, selectedComboId, onSelect }: GearComboCarouselProps) => {
  const { t } = useTranslation("tools/fieldSimulator");
  const { t: tScreen } = useTranslation("tools/nightPlanner/screen");

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={gearComboCarouselStyles.content}>
      <IconButtonCard
        icon={CircleOff}
        title={tScreen("gear.noGear")}
        selected={selectedComboId === null}
        onPress={() => onSelect(null)}
        small
      />
      {combos.map((combo) => (
        <IconButtonCard
          key={combo.id}
          icon={combo.kind === "eyepiece" ? Telescope : Camera}
          subtitle={getComboLabel(combo, t("combos.unnamedScope"), t("combos.unnamedEyepiece"), t("combos.unnamedCamera"))}
          title={combo.setupName}
          small
          selected={selectedComboId === combo.id}
          onPress={() => onSelect(combo.id)}
        />
      ))}
    </ScrollView>
  );
};

export default GearComboCarousel;
