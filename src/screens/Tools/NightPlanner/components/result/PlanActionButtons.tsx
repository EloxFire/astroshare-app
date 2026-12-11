import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { BookmarkCheck, Rocket } from "lucide-react-native";
import { planActionButtonsStyles } from "./PlanActionButtons.styles";
import { app_colors } from "../../../../../helpers/variables";
import { useNightPlanner } from "../../NightPlannerContext";

// Partagé entre VisualPlanStep et AstrophotoPlanStep. "Démarrer la session" enregistre le plan s'il
// ne l'est pas encore (savePlan est idempotent, voir NightPlannerContext) puis ouvre AddSession
// préremplie — jamais de redirection vers un formulaire vide.
const PlanActionButtons = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { isCurrentPlanSaved, savePlan } = useNightPlanner();

  const handleStartSession = () => {
    const planId = savePlan();
    if (!planId) return;
    router.push({ pathname: "/tools/journal/sessions/add", params: { fromNightPlanId: planId } });
  };

  return (
    <View style={planActionButtonsStyles.container}>
      <TouchableOpacity style={[planActionButtonsStyles.button, planActionButtonsStyles.button.primary]} onPress={handleStartSession}>
        <Rocket size={18} color={app_colors.white} />
        <Text style={[planActionButtonsStyles.button.text, planActionButtonsStyles.button.textPrimary]}>{t("result.startSession")}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[planActionButtonsStyles.button, planActionButtonsStyles.button.secondary]} onPress={savePlan} disabled={isCurrentPlanSaved}>
        <BookmarkCheck size={18} color={app_colors.primary.main} />
        <Text style={planActionButtonsStyles.button.text}>{isCurrentPlanSaved ? t("result.saved") : t("result.save")}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default PlanActionButtons;
