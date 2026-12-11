import { Image, Text, TouchableOpacity, View } from "react-native";
import type { ImageSourcePropType } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { chipsMultiSelectStyles } from "./ChipsMultiSelect.styles";
import { app_colors } from "../../../helpers/variables";

export type ChipsMultiSelectOption = {
  id: string;
  label: string;
  // Pictogramme Lucide (fonction) ou illustration bitmap (ex: assets/images/catalog-icons/,
  // couleurs propres — jamais teintée, contrairement au pictogramme Lucide).
  icon?: LucideIcon | ImageSourcePropType;
};

type ChipsMultiSelectProps = {
  options: ChipsMultiSelectOption[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  title?: string;
};

// Chips à sélection multiple (ex: types d'objets du Planificateur de nuit) — contrairement à
// ChipsContainer (affichage de statistiques en lecture seule), ces chips sont des cases à cocher
// visuelles, chacune togglable indépendamment.
const ChipsMultiSelect = ({ options, selectedIds, onToggle, title }: ChipsMultiSelectProps) => (
  <View style={chipsMultiSelectStyles.container}>
    {title && <Text style={chipsMultiSelectStyles.container.title}>{title}</Text>}

    <View style={chipsMultiSelectStyles.container.chipsRow}>
      {options.map((option) => {
        const selected = selectedIds.includes(option.id);
        const Icon = typeof option.icon === "function" ? option.icon : null;
        const imageIcon = option.icon && !Icon ? (option.icon as ImageSourcePropType) : null;

        return (
          <TouchableOpacity
            key={option.id}
            style={[chipsMultiSelectStyles.container.chipsRow.chip, selected && chipsMultiSelectStyles.container.chipsRow.chip.active]}
            onPress={() => onToggle(option.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
          >
            {Icon && <Icon size={14} color={selected ? app_colors.white : app_colors.primary.main} />}
            {imageIcon && <Image source={imageIcon} style={chipsMultiSelectStyles.container.chipsRow.chip.image} />}
            <Text style={[chipsMultiSelectStyles.container.chipsRow.chip.text, selected && chipsMultiSelectStyles.container.chipsRow.chip.text.active]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

export default ChipsMultiSelect;
