import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react-native";
import { globalStyles } from "../../../../../helpers/globalStyles";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import ConfirmModal from "../../../../../components/overlays/ConfirmModal/ConfirmModal";
import SavedPlanCard from "../SavedPlanCard/SavedPlanCard";
import { savedPlansLibraryStepStyles } from "./SavedPlansLibraryStep.styles";
import { useNightPlanner } from "../../NightPlannerContext";
import Button from "../../../../../components/buttons/Button/Button";

// Bibliothèque des plans enregistrés, étape initiale du wizard s'il en existe au moins un (voir
// NightPlannerContext). Suppression confirmée via ConfirmModal (même filet que
// ChecklistDetailsScreen) : un plan représente plusieurs appels catalogue/météo, pas une simple
// case cochée.
const SavedPlansLibraryStep = () => {
  const { t } = useTranslation("tools/nightPlanner/library");
  const { savedPlans, goToForm, loadSavedPlan, deleteSavedPlan } = useNightPlanner();
  const [planIdPendingDelete, setPlanIdPendingDelete] = useState<string | null>(null);

  const sortedPlans = [...savedPlans].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <ScrollView>
      <View style={globalStyles.content}>
        <SectionHeader title={t("title")} button={{ label: t("newPlan"), onPress: goToForm, icon: Plus }} />

        {sortedPlans.length === 0 ? (
          <View style={savedPlansLibraryStepStyles.emptyContainer}>
            <Text style={savedPlansLibraryStepStyles.empty}>{t("empty")}</Text>
            <Button
              icon={Plus}
              label={t("newPlan")}
              onPress={goToForm}
            />
          </View>
        ) : (
          <View style={savedPlansLibraryStepStyles.container}>
            {sortedPlans.map((plan) => (
              <SavedPlanCard key={plan.id} plan={plan} onPress={() => loadSavedPlan(plan)} onDelete={() => setPlanIdPendingDelete(plan.id)} />
            ))}
          </View>
        )}
      
        <Button
          icon={Plus}
          label={t("newPlan")}
          onPress={goToForm}
        />
      </View>


      <ConfirmModal
        visible={planIdPendingDelete !== null}
        title={t("deleteConfirm.title")}
        message={t("deleteConfirm.message")}
        confirmLabel={t("deleteConfirm.confirm")}
        cancelLabel={t("deleteConfirm.cancel")}
        destructive
        onConfirm={() => {
          if (planIdPendingDelete) deleteSavedPlan(planIdPendingDelete);
          setPlanIdPendingDelete(null);
        }}
        onCancel={() => setPlanIdPendingDelete(null)}
      />
    </ScrollView>
  );
};

export default SavedPlansLibraryStep;
