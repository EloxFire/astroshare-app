import { useMemo } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import ValueCard from "../../../../../components/cards/ValueCard/ValueCard";
import GearComboCarousel from "../GearComboCarousel/GearComboCarousel";
import { gearSectionStyles } from "./GearSection.styles";
import { app_colors } from "../../../../../helpers/variables";
import { useUserDataStore } from "../../../../../store/userData.store";
import { getFieldSimulatorCombos } from "../../../../../helpers/fieldSimulator/setupCombos";
import { formatFieldOfViewValue } from "../../../../../helpers/fieldSimulator/fieldOfView";
import { computeGearSummaryStats } from "../../../../../helpers/nightPlanner/gearStats";
import { formatLocaleNumber } from "../../../../../helpers/format";
import { useNightPlanner } from "../../NightPlannerContext";
import { Plus } from "lucide-react-native";
import { router } from "expo-router";

// Choix du matériel (combinaison télescope+oculaire ou télescope+caméra) + statistiques résumées
// (magnitude limite, champ) de la combinaison choisie — pas de filtre si aucune n'est sélectionnée.
const GearSection = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { i18n } = useTranslation();
  const { draft, updateDraft } = useNightPlanner();
  const setups = useUserDataStore((state) => state.gear.setups);

  const combos = useMemo(() => getFieldSimulatorCombos(setups), [setups]);
  const selectedCombo = combos.find((combo) => combo.id === draft.gearComboId) ?? null;
  const stats = computeGearSummaryStats(selectedCombo);

  return (
    <View style={gearSectionStyles.container}>
      <SectionHeader number={4} title={t("gear.title")} button={{ label: t("gear.button"), icon: Plus, onPress: () => {router.push("/tools/journal/gear", { withAnchor: true })
      } }} />

      <GearComboCarousel combos={combos} selectedComboId={draft.gearComboId} onSelect={(comboId) => updateDraft({ gearComboId: comboId })} />

      {selectedCombo && (
        <View style={gearSectionStyles.statsRow}>
          <ValueCard
            title={t("gear.stats.limitingMagnitude")}
            value={stats.limitingMagnitude !== null ? formatLocaleNumber(stats.limitingMagnitude, i18n.language, 1) : "—"}
            containerStyle={{ backgroundColor: app_colors.yellow.light }}
          />
          <ValueCard
            title={t("gear.stats.fieldOfView")}
            value={
              stats.fieldOfView
                ? stats.fieldOfView.shape === "circle"
                  ? formatFieldOfViewValue(stats.fieldOfView.diameterDegrees, i18n.language, formatLocaleNumber)
                  : `${formatFieldOfViewValue(stats.fieldOfView.widthDegrees, i18n.language, formatLocaleNumber)} × ${formatFieldOfViewValue(stats.fieldOfView.heightDegrees, i18n.language, formatLocaleNumber)}`
                : "—"
            }
            containerStyle={{ backgroundColor: app_colors.white, borderWidth: 1, borderColor: app_colors.accent.light }}
          />
        </View>
      )}
    </View>
  );
};

export default GearSection;
