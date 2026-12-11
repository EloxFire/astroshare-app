import { useEffect } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react-native";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import ListCard from "../../../../../components/cards/ListCard/ListCard";
import ChipsMultiSelect, { type ChipsMultiSelectOption } from "../../../../../components/inputs/ChipsMultiSelect/ChipsMultiSelect";
import { stepperStyles } from "../../../../../components/inputs/Stepper/Stepper.styles";
import { settingsSectionStyles } from "./SettingsSection.styles";
import { app_colors } from "../../../../../helpers/variables";
import { getIllustrationSource } from "../../../../../helpers/catalog/catalogIllustrations.config";
import type { ObjectTypeFilterId } from "../../../../../types/nightPlanner/ObjectTypeFilter";
import { useNightPlanner } from "../../NightPlannerContext";

// Mêmes illustrations bitmap que CatalogObjectIcon (assets/images/catalog-icons/), plus
// reconnaissables ici que des pictogrammes Lucide génériques. "planets" n'a pas d'illustration
// générique (une image par planète) : Jupiter en représentante, demande utilisateur.
const OBJECT_TYPE_ICONS: Record<ObjectTypeFilterId, ChipsMultiSelectOption["icon"]> = {
  galaxies: getIllustrationSource("galaxy"),
  nebulae: getIllustrationSource("nebula"),
  openClusters: getIllustrationSource("openCluster"),
  globularClusters: getIllustrationSource("globularCluster"),
  planets: getIllustrationSource("planetJupiter"),
  doubleStars: getIllustrationSource("doubleStar"),
};

const OBJECT_TYPE_IDS: ObjectTypeFilterId[] = ["galaxies", "nebulae", "openClusters", "globularClusters", "planets", "doubleStars"];

// Sans instrument, la limite réaliste est celle de l'œil nu sous un bon ciel — le réglage est figé
// à cette valeur plutôt que laissé réglable sur toute la plage 4-16 (pensée pour un instrument).
const NAKED_EYE_MAX_MAGNITUDE = 6;

// Pastille -/+ seule (sans son propre libellé, déjà porté par la ligne de ListCard qui l'accueille)
// — reprend les styles de Stepper plutôt que le composant lui-même, pensé pour afficher aussi son
// libellé (voir ProgramModeSection.subExposureSeconds, qui lui reste un Stepper autonome).
const renderStepperValue = (value: number, min: number, max: number, step: number, onChange: (value: number) => void, unit?: string) => (
  <View style={stepperStyles.container.controls}>
    <TouchableOpacity
      style={[stepperStyles.container.controls.button, value <= min && stepperStyles.container.controls.button.disabled]}
      onPress={() => onChange(Math.max(min, value - step))}
      disabled={value <= min}
      accessibilityRole="button"
    >
      <Minus size={16} color={app_colors.primary.main} />
    </TouchableOpacity>

    <Text style={stepperStyles.container.controls.value}>{unit ? `${value} ${unit}` : value}</Text>

    <TouchableOpacity
      style={[stepperStyles.container.controls.button, value >= max && stepperStyles.container.controls.button.disabled]}
      onPress={() => onChange(Math.min(max, value + step))}
      disabled={value >= max}
      accessibilityRole="button"
    >
      <Plus size={16} color={app_colors.primary.main} />
    </TouchableOpacity>
  </View>
);

// Réglages numériques (temps par objet, nombre d'objets, hauteur mini, magnitude max), en une
// carte ListCard (titre/valeur par ligne, comme la maquette), + filtres de type d'objet — sans le
// stepper "Durée de pose" (astrophoto uniquement), placé dans ProgramModeSection pour rester
// visible juste après le choix du mode.
const SettingsSection = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { draft, updateDraft } = useNightPlanner();
  const hasGear = draft.gearComboId !== null;

  useEffect(() => {
    if (!hasGear && draft.maxMagnitude !== NAKED_EYE_MAX_MAGNITUDE) updateDraft({ maxMagnitude: NAKED_EYE_MAX_MAGNITUDE });
  }, [hasGear, draft.maxMagnitude, updateDraft]);

  const objectTypeOptions: ChipsMultiSelectOption[] = OBJECT_TYPE_IDS.map((id) => ({
    id,
    label: t(`settings.objectTypes.${id}`),
    icon: OBJECT_TYPE_ICONS[id],
  }));

  const toggleObjectType = (id: string) => {
    const filterId = id as ObjectTypeFilterId;
    updateDraft({
      objectTypes: draft.objectTypes.includes(filterId)
        ? draft.objectTypes.filter((entry) => entry !== filterId)
        : [...draft.objectTypes, filterId],
    });
  };

  return (
    <View style={settingsSectionStyles.container}>
      <SectionHeader number={6} title={t("settings.title")} />

      <ListCard
        items={[
          { title: t("settings.minutesPerObject"), value: renderStepperValue(draft.minutesPerObject, 5, 60, 5, (value) => updateDraft({ minutesPerObject: value }), "min") },
          { title: t("settings.maxObjects"), value: renderStepperValue(draft.maxObjects, 1, 20, 1, (value) => updateDraft({ maxObjects: value })) },
          { title: t("settings.minAltitudeDeg"), value: renderStepperValue(draft.minAltitudeDeg, 0, 60, 5, (value) => updateDraft({ minAltitudeDeg: value }), "°") },
          {
            title: t("settings.maxMagnitude"),
            value: hasGear
              ? renderStepperValue(draft.maxMagnitude, 4, 16, 0.5, (value) => updateDraft({ maxMagnitude: value }))
              : renderStepperValue(NAKED_EYE_MAX_MAGNITUDE, NAKED_EYE_MAX_MAGNITUDE, NAKED_EYE_MAX_MAGNITUDE, 0.5, () => {}),
          },
        ]}
      />

      <ChipsMultiSelect title={t("settings.objectTypes.title")} options={objectTypeOptions} selectedIds={draft.objectTypes} onToggle={toggleObjectType} />
    </View>
  );
};

export default SettingsSection;
