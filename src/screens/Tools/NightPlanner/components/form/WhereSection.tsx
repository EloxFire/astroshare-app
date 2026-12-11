import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react-native";
import { router } from "expo-router";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import TabSwitch from "../../../../../components/inputs/TabSwitch/TabSwitch";
import FavoriteLocationList from "../FavoriteLocationList/FavoriteLocationList";
import CoordinatesLocationPicker from "../CoordinatesLocationPicker/CoordinatesLocationPicker";
import { whereSectionStyles } from "./WhereSection.styles";
import { app_colors } from "../../../../../helpers/variables";
import { useUserDataStore } from "../../../../../store/userData.store";
import { useLocation } from "../../../../../context/LocationContext";
import { useNightPlanner } from "../../NightPlannerContext";

// Choix du lieu de la nuit : un observatoire enregistré (favori), ou des coordonnées (position GPS
// actuelle, recherche d'une ville, ou saisie manuelle lat/lon via CoordinatesLocationPicker) — même
// structure à deux onglets que AddSession.tsx (venue section).
const WhereSection = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { draft, updateDraft } = useNightPlanner();
  const observatories = useUserDataStore((state) => state.observatories);
  const { gpsLocation } = useLocation();

  const activeTab = draft.location?.kind === "coordinates" ? 1 : 0;

  const selectTab = (tab: number) => {
    if (tab === 0) {
      updateDraft({ location: observatories[0] ? { kind: "observatory", observatoryId: observatories[0].id } : null });
    } else if (gpsLocation) {
      updateDraft({ location: { kind: "coordinates", location: gpsLocation } });
    }
  };

  const selectedObservatoryId = draft.location?.kind === "observatory" ? draft.location.observatoryId : null;

  return (
    <View style={whereSectionStyles.container}>
      <SectionHeader number={1} title={t("where.title")} />

      <TabSwitch
        tabs={[{ text: t("where.tabs.observatory") }, { text: t("where.tabs.coordinates") }]}
        activeTab={activeTab}
        onTabPress={selectTab}
      />

      {activeTab === 0 && (
        observatories.length === 0 ? (
          <View style={whereSectionStyles.empty}>
            <Text style={whereSectionStyles.empty.text}>{t("where.noObservatories")}</Text>
            <TouchableOpacity style={whereSectionStyles.empty.button} onPress={() => router.push("/settings/observatories/addNewObservatory", { withAnchor: true })}>
              <Plus size={20} color={app_colors.white} />
              <Text style={whereSectionStyles.empty.button.text}>{t("where.addObservatory")}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FavoriteLocationList
            observatories={observatories}
            selectedId={selectedObservatoryId}
            onSelect={(observatoryId) => updateDraft({ location: { kind: "observatory", observatoryId } })}
          />
        )
      )}

      {activeTab === 1 && (
        <CoordinatesLocationPicker
          value={draft.location?.kind === "coordinates" ? draft.location.location : null}
          onChange={(location) => updateDraft({ location: { kind: "coordinates", location } })}
        />
      )}
    </View>
  );
};

export default WhereSection;
