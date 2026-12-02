import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { globalStyles } from "../../../../helpers/globalStyles";
import { ScreenHeader } from "../../../../components/layout/ScreenHeader/ScreenHeader";
import SearchResultRow from "../../../Search/components/SearchResultRow/SearchResultRow";
import { useUserDataStore } from "../../../../store/userData.store";
import { getObjectById } from "../../../../helpers/api/catalog/objects";
import { app_colors } from "../../../../helpers/variables";
import type { CatalogObjectDetail } from "../../../../types/catalog/CatalogObject";
import { favoritesScreenStyles } from "./FavoritesScreen.styles";

const FavoritesScreen = () => {
  const { t } = useTranslation("tools/journal");
  const objectsObserved = useUserDataStore((state) => state.statistics.objectsObserved);

  // Le store ne garde que des ids (voir ObjectObservationRecord) : il faut une fiche complète par
  // id pour afficher titre/catégorie/magnitude (même principe que ObservationCard, à l'échelle
  // d'une liste). `favoriteIds.join(",")` en dépendance de l'effet plutôt que le tableau lui-même
  // (un nouveau tableau à chaque render à cause de `useMemo` recalculé) : seul son contenu compte.
  const favoriteIds = useMemo(
    () => Object.entries(objectsObserved).filter(([, record]) => record.favorite).map(([id]) => id),
    [objectsObserved]
  );
  const [favorites, setFavorites] = useState<CatalogObjectDetail[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFavorites(null);
    (async () => {
      const results = await Promise.all(favoriteIds.map((id) => getObjectById(id)));
      if (cancelled) return;
      setFavorites(results.filter((object): object is CatalogObjectDetail => object !== null));
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoriteIds.join(",")]);

  // Pas de reset au blur : voir le commentaire équivalent dans ObservationsScreen.tsx (course avec
  // le focus de l'écran suivant).
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("dark");
    }, [])
  );

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("favorites.title")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>
          {favorites === null ? (
            <ActivityIndicator size="large" color={app_colors.accent.main} style={favoritesScreenStyles.loader} />
          ) : favorites.length === 0 ? (
            <View style={favoritesScreenStyles.empty}>
              <Text style={favoritesScreenStyles.empty.text}>{t("favorites.empty")}</Text>
            </View>
          ) : (
            <View style={favoritesScreenStyles.list}>
              {favorites.map((object, index) => (
                <SearchResultRow
                  key={object.id}
                  object={object}
                  withBorder={index < favorites.length - 1}
                  onPress={() => router.push(`/objects/${object.id}`)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default FavoritesScreen;
