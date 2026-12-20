import { View } from "react-native";
import { LucideIcon } from "lucide-react-native";
import { app_colors } from "../../../../helpers/variables";
import { categoryIconChipStyles as styles } from "./CategoryIconChip.styles";

interface CategoryIconChipProps {
  icon: LucideIcon;
  size?: number;
}

const CategoryIconChip = ({ icon: Icon, size = 38 }: CategoryIconChipProps) => (
  <View style={[styles.chip, { width: size, height: size }]}>
    <Icon size={size * 0.5} color={app_colors.primary.main} />
  </View>
);

export default CategoryIconChip;
