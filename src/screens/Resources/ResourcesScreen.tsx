import { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { ScreenHeader } from "../../components/layout/ScreenHeader/ScreenHeader";
import SectionHeader from "../../components/layout/SectionHeader/SectionHeader";
import TabSwitch from "../../components/inputs/TabSwitch/TabSwitch";
import { globalStyles } from "../../helpers/globalStyles";
import { app_colors } from "../../helpers/variables";
import { useResourceCategories, useResources } from "../../hooks/useResources";
import { useDownloadedResources } from "../../hooks/useResourceOffline";
import { getCategoryIcon } from "./helpers/categoryVisuals";
import FeaturedResourceCard from "./components/FeaturedResourceCard/FeaturedResourceCard";
import ResourceCategoryCard from "./components/ResourceCategoryCard/ResourceCategoryCard";
import RecentResourceRow from "./components/RecentResourceRow/RecentResourceRow";
import ResourceRow from "./components/ResourceRow/ResourceRow";
import { resourceCategoryCardStyles } from "./components/ResourceCategoryCard/ResourceCategoryCard.styles";
import { resourcesScreenStyles as styles } from "./ResourcesScreen.styles";

const EXPLORE_TAB = 0;
const OFFLINE_TAB = 1;

const ResourcesScreen = () => {
  const { t } = useTranslation("tools/resources/screen");
  const [activeTab, setActiveTab] = useState(EXPLORE_TAB);

  const categoriesQuery = useResourceCategories();
  const allResourcesQuery = useResources();
  const downloadedResources = useDownloadedResources();

  const categoryIndexById = useMemo(() => {
    const map = new Map<string, number>();
    categoriesQuery.data?.forEach((category, index) => map.set(category.id, index));
    return map;
  }, [categoriesQuery.data]);

  // Pas de champ "mis en avant" côté API (voir le contrat Ressources) : la plus récente sert de
  // "À la une", et la même liste triée sert ensuite de "Récemment ajoutées" (elle y réapparaît
  // donc en premier, comme sur la maquette).
  const recentResources = useMemo(
    () => [...(allResourcesQuery.data ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [allResourcesQuery.data]
  );
  const featuredResource = recentResources[0];

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("title")} subtitle={t("subtitle")} main={false} />

      <ScrollView>
        <View style={globalStyles.content}>
          <TabSwitch
            tabs={[{ text: t("tabs.explore") }, { text: t("tabs.offline", { count: downloadedResources.length }) }]}
            activeTab={activeTab}
            onTabPress={setActiveTab}
          />

          {activeTab === EXPLORE_TAB ? (
            categoriesQuery.isLoading || allResourcesQuery.isLoading ? (
              <ActivityIndicator size="large" color={app_colors.accent.main} />
            ) : (
              <>
                {featuredResource && (
                  <FeaturedResourceCard
                    resource={featuredResource}
                    categoryTitle={categoriesQuery.data?.find((category) => category.id === featuredResource.categoryId)?.title}
                    onPress={() => router.push(`/resources/${featuredResource.id}`)}
                  />
                )}

                {categoriesQuery.data && categoriesQuery.data.length > 0 && (
                  <View>
                    <SectionHeader title={t("sections.categories")} />
                    <View style={[resourceCategoryCardStyles.grid, { marginTop: 10 }]}>
                      {categoriesQuery.data.map((category, index) => (
                        <ResourceCategoryCard
                          key={category.id}
                          category={category}
                          categoryIndex={index}
                          onPress={() => router.push(`/resources/category/${category.id}`)}
                        />
                      ))}
                    </View>
                  </View>
                )}

                {recentResources.length > 0 ? (
                  <View>
                    <SectionHeader title={t("sections.recent")} />
                    <View style={[styles.list, { marginTop: 10 }]}>
                      {recentResources.map((resource) => {
                        const categoryIndex = categoryIndexById.get(resource.categoryId) ?? 0;
                        return (
                          <RecentResourceRow
                            key={resource.id}
                            resource={resource}
                            categoryTitle={categoriesQuery.data?.find((category) => category.id === resource.categoryId)?.title}
                            categoryIcon={getCategoryIcon(categoryIndex)}
                            onPress={() => router.push(`/resources/${resource.id}`)}
                          />
                        );
                      })}
                    </View>
                  </View>
                ) : (
                  !featuredResource && (
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyStateText}>{t("explore.empty")}</Text>
                    </View>
                  )
                )}
              </>
            )
          ) : downloadedResources.length > 0 ? (
            <View style={styles.list}>
              {downloadedResources.map((resource) => (
                <ResourceRow key={resource.id} resource={resource} onPress={() => router.push(`/resources/${resource.id}`)} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>{t("offline.empty")}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default ResourcesScreen;
