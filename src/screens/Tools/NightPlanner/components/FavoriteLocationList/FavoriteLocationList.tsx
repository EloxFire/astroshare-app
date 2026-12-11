import { View } from "react-native";
import CheckboxCard from "../../../../../components/cards/CheckboxCard/CheckboxCard";
import Badge from "../../../../../components/Badges/Badge/Badge";
import { favoriteLocationListStyles } from "./FavoriteLocationList.styles";
import { app_colors } from "../../../../../helpers/variables";
import type { Observatory } from "../../../../../types/observatory";

type FavoriteLocationListProps = {
  observatories: Observatory[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

// Sélection unique parmi les observatoires enregistrés — une CheckboxCard par lieu (visuellement
// une case à cocher, mais une seule peut être cochée à la fois : sélectionner en coche une et
// décoche implicitement les autres).
const FavoriteLocationList = ({ observatories, selectedId, onSelect }: FavoriteLocationListProps) => {
  return (
    <View style={favoriteLocationListStyles.list}>
      {observatories.map((observatory) => {
        const bortle = observatory.light_pollution?.bortle;
        return (
          <CheckboxCard
            key={observatory.id}
            title={observatory.display_name}
            checked={observatory.id === selectedId}
            onChange={() => onSelect(observatory.id)}
            trailing={
              bortle ? (
                <Badge
                  text={`Bortle ${bortle}`}
                  backgroundColor={app_colors.bortleScale[bortle as keyof typeof app_colors.bortleScale]}
                  foregroundColor={app_colors.white}
                />
              ) : undefined
            }
          />
        );
      })}
    </View>
  );
};

export default FavoriteLocationList;
