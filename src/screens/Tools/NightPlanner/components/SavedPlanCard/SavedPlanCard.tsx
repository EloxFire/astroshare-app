import { TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Camera, Eye, Trash2 } from "lucide-react-native";
import IconButtonCard from "../../../../../components/cards/IconButtonCard/IconButtonCard";
import { savedPlanCardStyles } from "./SavedPlanCard.styles";
import { app_colors } from "../../../../../helpers/variables";
import type { SavedNightPlan } from "../../../../../types/nightPlanner/SavedNightPlan";

type SavedPlanCardProps = {
  plan: SavedNightPlan;
  onPress: () => void;
  onDelete: () => void;
};

// Carte de la bibliothèque de plans enregistrés : libellé auto-généré, badge du mode (icône),
// nombre d'objets/cibles en sous-titre, bouton supprimer en trailing. La carte elle-même
// (IconButtonCard) ouvre le plan ; le bouton supprimer est un élément séparé à côté, pas un
// trailing imbriqué dans la carte (IconButtonCard n'en propose pas).
const SavedPlanCard = ({ plan, onPress, onDelete }: SavedPlanCardProps) => {
  const { t } = useTranslation("tools/nightPlanner/library");

  const count = "items" in plan.plan ? plan.plan.items.length : plan.plan.targets.length;
  const subtitle = plan.mode === "visual"
    ? t("card.visualCount", { count })
    : t("card.astrophotoCount", { count });

  return (
    <View style={savedPlanCardStyles.row}>
      <View style={savedPlanCardStyles.row.card}>
        <IconButtonCard icon={plan.mode === "visual" ? Eye : Camera} title={plan.label} subtitle={subtitle} onPress={onPress} />
      </View>
      <TouchableOpacity style={savedPlanCardStyles.row.deleteButton} onPress={onDelete} accessibilityRole="button" accessibilityLabel={t("card.delete")}>
        <Trash2 size={18} color={app_colors.red.main} />
      </TouchableOpacity>
    </View>
  );
};

export default SavedPlanCard;
