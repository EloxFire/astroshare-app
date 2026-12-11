import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Sparkles } from "lucide-react-native";
import { globalStyles } from "../../../../../helpers/globalStyles";
import WhereSection from "./WhereSection";
import WhenSection from "./WhenSection";
import SkyForecastSection from "./SkyForecastSection";
import GearSection from "./GearSection";
import SettingsSection from "./SettingsSection";
import ProgramModeSection from "./ProgramModeSection";
import { plannerFormStepStyles } from "./PlannerFormStep.styles";
import { app_colors } from "../../../../../helpers/variables";
import { useNightPlanner } from "../../NightPlannerContext";

// Assemble les sections du formulaire de planification et déclenche la génération (useNightPlan,
// via le contexte) — bascule automatiquement vers l'écran résultat du mode choisi une fois le plan
// calculé (voir NightPlannerContext.generatePlan).
const PlannerFormStep = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { draft, isGenerating, generationError, generatePlan, savedPlans, goToLibrary } = useNightPlanner();

  const canGenerate = draft.location !== null && draft.objectTypes.length > 0 && !isGenerating;

  return (
    <ScrollView>
      <View style={globalStyles.content}>
        {savedPlans.length > 0 && (
          <TouchableOpacity style={plannerFormStepStyles.backRow} onPress={goToLibrary}>
            <ChevronLeft size={18} color={app_colors.primary.main} />
            <Text style={plannerFormStepStyles.backRow.text}>{t("form.backToLibrary")}</Text>
          </TouchableOpacity>
        )}

        <View style={plannerFormStepStyles.sections}>
          <WhereSection />
          <WhenSection />
          <SkyForecastSection />
          <GearSection />
          <ProgramModeSection />
          <SettingsSection />
        </View>

        {generationError && <Text style={plannerFormStepStyles.errorText}>{t(`form.errors.${generationError}`)}</Text>}

        <TouchableOpacity
          style={[plannerFormStepStyles.generateButton, !canGenerate && plannerFormStepStyles.generateButton.disabled]}
          onPress={() => generatePlan()}
          disabled={!canGenerate}
        >
          {isGenerating ? (
            <ActivityIndicator size="small" color={app_colors.white} />
          ) : (
            <>
              <Sparkles size={18} color={app_colors.white} />
              <Text style={plannerFormStepStyles.generateButton.text}>{t("form.generate")}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default PlannerFormStep;
