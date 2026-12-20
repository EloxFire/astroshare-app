import { useCallback, useState } from "react";
import { ActivityIndicator, InteractionManager, View, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { tonightStyles } from "./Tonight.styles";
import { app_colors, typography } from "../../../../helpers/variables";
import { useLocation } from "../../../../context/LocationContext";
import { getTonightPicks, type TonightPick } from "../../../../helpers/catalog/tonightPicks";
import type { CatalogObjectCategory } from "../../../../types/catalog/CatalogObject";
import TonightPickCard from "../../../Search/components/TonightPickCard/TonightPickCard";

// Mêmes objets "bien placés ce soir" que l'écran Recherche (getTonightPicks), mais restreints au
// ciel profond "grand public" (galaxie, nébuleuse, amas) : pas d'étoile isolée, moins parlant en un
// coup d'oeil sur l'accueil qu'une jolie cible à pointer.
const TONIGHT_CATEGORIES: CatalogObjectCategory[] = ["galaxy", "nebula", "cluster"];

export default function Tonight() {
  const { t } = useTranslation();
  const { location } = useLocation();
  const [tonightPicks, setTonightPicks] = useState<TonightPick[] | null>(null);

  // Même convention que SearchScreen (recalculé à chaque focus, différé via InteractionManager) :
  // l'onglet Accueil reste monté en arrière-plan, la visibilité doit rester à jour au retour.
  useFocusEffect(
    useCallback(() => {
      if (!location) return;
      let cancelled = false;

      const task = InteractionManager.runAfterInteractions(async () => {
        const picks = await getTonightPicks(
          { latitude: location.latitude, longitude: location.longitude, elevation: location.elevation ?? 0 },
          new Date(),
          { categories: TONIGHT_CATEGORIES }
        );
        if (!cancelled) setTonightPicks(picks);
      });

      return () => {
        cancelled = true;
        task.cancel();
      };
    }, [location])
  );

  return (
    <View style={tonightStyles.container}>
      <View style={tonightStyles.container.header}>
        <Text style={typography.ztNature.cardTitle}>{t("home.tonightSection")}</Text>
      </View>

      {tonightPicks === null ? (
        <ActivityIndicator size="large" color={app_colors.accent.main} style={tonightStyles.loader} />
      ) : (
        tonightPicks.length > 0 && (
          <View style={tonightStyles.grid}>
            {tonightPicks.map((pick, index) => (
              <TonightPickCard key={pick.object.id} pick={pick} index={index} onPress={() => router.push(`/objects/${pick.object.id}`)} />
            ))}
          </View>
        )
      )}
    </View>
  );
}
