import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { globalStyles } from "../../../helpers/globalStyles";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { NightPlannerProvider, useNightPlanner } from "./NightPlannerContext";
import SavedPlansLibraryStep from "./components/library/SavedPlansLibraryStep";
import PlannerFormStep from "./components/form/PlannerFormStep";
import VisualPlanStep from "./components/result/VisualPlanStep";
import AstrophotoPlanStep from "./components/result/AstrophotoPlanStep";

const NightPlannerSteps = () => {
  const { step } = useNightPlanner();

  switch (step) {
    case "library":
      return <SavedPlansLibraryStep />;
    case "visual":
      return <VisualPlanStep />;
    case "astrophoto":
      return <AstrophotoPlanStep />;
    case "form":
    default:
      return <PlannerFormStep />;
  }
};

// Le header doit vivre à l'intérieur du Provider : les étapes résultat (visual/astrophoto) portent
// leur propre bloc sombre (même esprit que ProfileScreen) juste en dessous, donc le ScreenHeader
// générique s'efface (pas de titre, fond primary.main continu) uniquement sur ces deux étapes.
const NightPlannerContent = ({ title }: { title: string }) => {
  const { step } = useNightPlanner();
  const isResultStep = step === "visual" || step === "astrophoto";

  return (
    <>
      <ScreenHeader title={isResultStep ? undefined : title} main={isResultStep} />
      <NightPlannerSteps />
    </>
  );
};

// Écran racine du Planificateur de nuit : un seul Provider (état du wizard + brouillon + plan),
// quatre étapes rendues selon `step` — jamais de mode "jeu de piste", entièrement retiré du scope.
const NightPlannerScreen = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");

  return (
    <View style={globalStyles.screen}>
      <NightPlannerProvider>
        <NightPlannerContent title={t("title")} />
      </NightPlannerProvider>
    </View>
  );
};

export default NightPlannerScreen;
