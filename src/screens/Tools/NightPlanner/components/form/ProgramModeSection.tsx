import { useEffect, useMemo } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Camera, Eye } from "lucide-react-native";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import IconButtonCard from "../../../../../components/cards/IconButtonCard/IconButtonCard";
import Stepper from "../../../../../components/inputs/Stepper/Stepper";
import { programModeSectionStyles } from "./ProgramModeSection.styles";
import type { PlannerMode } from "../../../../../types/nightPlanner/PlannerMode";
import { useNightPlanner } from "../../NightPlannerContext";
import { useUserDataStore } from "../../../../../store/userData.store";
import { getFieldSimulatorCombos } from "../../../../../helpers/fieldSimulator/setupCombos";
import { app_colors } from "../../../../../helpers/variables";
import ValueCard from "../../../../../components/cards/ValueCard/ValueCard";

// Choix du mode (Visuel / Astrophoto) — réglage dédié "Durée de pose" affiché juste en dessous dès
// que Astrophoto est sélectionné, dans cette même section plutôt que dans SettingsSection : évite
// qu'un champ apparaisse/disparaisse au-dessus d'un toggle plus bas dans le formulaire.
const ProgramModeSection = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { draft, updateDraft } = useNightPlanner();
  const setups = useUserDataStore((state) => state.gear.setups);

  // L'astrophoto exige un instrument (poses via une combinaison télescope+caméra) : sans aucun
  // matériel enregistré, ce mode n'a rien à calculer et reste désactivé.
  const hasGear = useMemo(() => getFieldSimulatorCombos(setups).length > 0, [setups]);

  useEffect(() => {
    if (!hasGear && draft.mode === "astrophoto") updateDraft({ mode: "visual" });
  }, [hasGear, draft.mode, updateDraft]);

  const selectMode = (mode: PlannerMode) => updateDraft({ mode });

  return (
    <View style={programModeSectionStyles.container}>
      <SectionHeader number={5} title={t("mode.title")} />

      <View style={programModeSectionStyles.modeRow}>
        <View style={programModeSectionStyles.modeRow.card}>
          <IconButtonCard
            icon={Eye} title={t("mode.visual")}
            selected={draft.mode === "visual"}
            onPress={() => selectMode("visual")}
            small
          />
        </View>
        <View style={programModeSectionStyles.modeRow.card}>
          <IconButtonCard
            icon={Camera}
            title={t("mode.astrophoto")}
            subtitle={hasGear ? undefined : t("mode.astrophotoRequiresGear")}
            selected={draft.mode === "astrophoto"}
            disabled={!hasGear}
            onPress={() => selectMode("astrophoto")}
            small
          />
        </View>
      </View>

      {draft.mode === "astrophoto" && (
        <Stepper
          label={t("mode.subExposureSeconds")}
          value={draft.subExposureSeconds}
          min={5}
          max={600}
          step={5}
          unit="s"
          onChange={(value) => updateDraft({ subExposureSeconds: value })}
        />
      )}
    </View>
  );
};

export default ProgramModeSection;
