import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors } from "../../../helpers/variables";
import { useResourceCategories, useResources } from "../../../hooks/useResources";
import ResourceRow from "../components/ResourceRow/ResourceRow";
import { resourceCategoryScreenStyles as styles } from "./ResourceCategoryScreen.styles";

const ResourceCategoryScreen = () => {
  const categoryId = useLocalSearchParams().categoryId as string;
  const { t } = useTranslation("tools/resources/category");

  // Pas de GET /resources/categories/:id dédié (voir le contrat de l'API) : la catégorie vient du
  // même cache que l'écran précédent (ResourcesScreen), réutilisé sans nouvel appel réseau.
  const categoriesQuery = useResourceCategories();
  const category = categoriesQuery.data?.find((candidate) => candidate.id === categoryId);
  const resourcesQuery = useResources(categoryId);

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={category?.title ?? t("title")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>
          {category?.description && <Text style={styles.description}>{category.description}</Text>}

          {resourcesQuery.isLoading ? (
            <ActivityIndicator size="large" color={app_colors.accent.main} />
          ) : resourcesQuery.data && resourcesQuery.data.length > 0 ? (
            <View style={styles.list}>
              {resourcesQuery.data.map((resource) => (
                <ResourceRow key={resource.id} resource={resource} onPress={() => router.push(`/resources/${resource.id}`)} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>{t("empty")}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default ResourceCategoryScreen;
