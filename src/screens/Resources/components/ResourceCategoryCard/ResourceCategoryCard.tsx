import { Text, TouchableOpacity } from "react-native";
import { useTranslation } from "react-i18next";
import { ResourceCategory } from "../../../../types/resources/Resource";
import CategoryIconChip from "../CategoryIconChip/CategoryIconChip";
import { getCategoryIcon } from "../../helpers/categoryVisuals";
import { resourceCategoryCardStyles as styles } from "./ResourceCategoryCard.styles";

interface ResourceCategoryCardProps {
  category: ResourceCategory;
  categoryIndex: number;
  onPress: () => void;
}

// Pas d'équivalent existant assez proche (IconButtonCard est une ligne, pas une tuile) : carte
// propre à cet écran plutôt qu'un composant partagé pour un seul usage.
const ResourceCategoryCard = ({ category, categoryIndex, onPress }: ResourceCategoryCardProps) => {
  const { t } = useTranslation("tools/resources/screen");

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <CategoryIconChip icon={getCategoryIcon(categoryIndex)} />
      <Text style={styles.title}>{category.title}</Text>
      <Text style={styles.count}>{t("categories.resourceCount", { count: category.resourceCount })}</Text>
    </TouchableOpacity>
  );
};

export default ResourceCategoryCard;
