import { useCallback, useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { BookOpen, ChevronLeft, Clock, Download, Languages, Trash2 } from "lucide-react-native";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { HeroImageOverlay } from "../../../components/layout/HeroImageOverlay/HeroImageOverlay";
import Badge from "../../../components/Badges/Badge/Badge";
import Button from "../../../components/buttons/Button/Button";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors, withOpacity } from "../../../helpers/variables";
import { formatFileSizeValue } from "../../../helpers/resources/formatFileSize";
import { getResourceAssetSource } from "../../../helpers/resources/offlineStorage";
import { parseResourceMarkdown } from "../../../helpers/resources/markdown/parseResourceMarkdown";
import { isResourceLanguageMismatch } from "../../../helpers/resources/resourceLanguage";
import { useResourceCategories } from "../../../hooks/useResources";
import { useResourceOffline } from "../../../hooks/useResourceOffline";
import { useAppUnits } from "../../../hooks/useAppUnits";
import { ResourceMarkdown } from "./components/ResourceMarkdown/ResourceMarkdown";
import { resourceDetailScreenStyles as styles } from "./ResourceDetailScreen.styles";

const ResourceDetailScreen = () => {
  const id = useLocalSearchParams().id as string;
  const { t, i18n } = useTranslation("tools/resources/detail");
  const { formatDate } = useAppUnits();

  const { resource, isLoading, isDownloaded, downloading, downloadProgress, removedByTeam, download, remove } = useResourceOffline(id);
  const categoriesQuery = useResourceCategories();
  const category = categoriesQuery.data?.find((candidate) => candidate.id === resource?.categoryId);

  // La couverture fait partie de `assets` (voir le contrat de l'API) : même résolution locale/
  // distante qu'une image de contenu (voir ResourceMarkdown et offlineStorage.ts).
  const coverAsset = resource?.assets.find((asset) => asset.id === resource.coverAssetId);
  const coverUri = resource && coverAsset ? getResourceAssetSource(resource.id, coverAsset.id, coverAsset.contentType) : undefined;

  const markdownNodes = useMemo(() => (resource ? parseResourceMarkdown(resource.content) : []), [resource]);

  // Icônes de la barre de statut en clair tant que cet écran a le focus (hero sombre en haut
  // d'écran, voir ScreenHeader pour la même règle) — pas de reset au blur, l'écran suivant fixe
  // déjà sa propre couleur à son propre focus.
  useFocusEffect(
    useCallback(() => {
      StatusBar.setStyle("light");
    }, [])
  );

  // Repli de l'API jusqu'au français en ligne, ou copie hors ligne téléchargée dans une langue
  // depuis changée côté app : même bandeau dans les deux cas (spec Ressources § 3).
  const showLanguageBanner = resource && isResourceLanguageMismatch(resource.language, i18n.language);

  const body = (
    <View style={styles.body}>
      {removedByTeam && (
        <View style={styles.removedBanner}>
          <Text style={styles.removedBannerText}>{t("removedByTeam")}</Text>
        </View>
      )}

      {showLanguageBanner && (
        <View style={styles.languageBanner}>
          <Languages color={app_colors.primary.medium} size={16} />
          <Text style={styles.languageBannerText}>{t("notTranslated")}</Text>
          {/* TODO: bouton « Aider à la traduire » vers community.astroshare.fr */}
        </View>
      )}

      {resource ? (
        <ResourceMarkdown nodes={markdownNodes} resourceId={resource.id} assets={resource.assets} />
      ) : !isLoading ? (
        <View style={styles.unavailable}>
          <Text style={styles.unavailableText}>{t("unavailable")}</Text>
        </View>
      ) : null}
    </View>
  );

  if (isLoading && !resource) {
    return (
      <View style={globalStyles.screen}>
        <ScreenHeader title={t("title")} main={false} />
        <ActivityIndicator size="large" color={app_colors.accent.main} style={{ marginTop: 40 }} />
      </View>
    );
  }

  return (
    <View style={globalStyles.screen}>
      <ScrollView bounces={false}>
        <HeroImageOverlay
          uri={coverUri}
          style={styles.hero}
          topContent={
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <ChevronLeft color={app_colors.primary.main} size={22} />
            </TouchableOpacity>
          }
        >
          <View style={styles.heroContent}>
            {category && <Text style={styles.overline}>{category.title}</Text>}
            {resource && <Text style={styles.title}>{resource.title}</Text>}

            {resource && (
              <View style={styles.badgesRow}>
                <Badge icon={BookOpen} text={t(`tools/resources/common:levels.${resource.level}`)} backgroundColor={withOpacity(app_colors.white, 0.2)} foregroundColor={app_colors.white} />
                <Badge icon={Clock} text={t("tools/resources/common:readingMinutes", { count: resource.readingMinutes })} backgroundColor={withOpacity(app_colors.white, 0.2)} foregroundColor={app_colors.white} />
                <Badge text={t("updatedAt", { date: formatDate(resource.updatedAt).format("MMM YYYY") })} backgroundColor={withOpacity(app_colors.white, 0.2)} foregroundColor={app_colors.white} />
              </View>
            )}
          </View>
        </HeroImageOverlay>

        {resource && (
          <View style={styles.downloadSection}>
            {isDownloaded ? (
              <Button label={t("download.remove")} icon={Trash2} variant="danger" onPress={remove} />
            ) : (
              <Button
                label={t("download.keep", { size: formatFileSizeValue(resource.downloadSize, i18n.language) })}
                icon={Download}
                variant="color"
                loading={downloading}
                onPress={download}
              />
            )}
            {downloading && <Text style={styles.downloadProgressText}>{Math.round(downloadProgress * 100)}%</Text>}
          </View>
        )}

        {body}
      </ScrollView>
    </View>
  );
};

export default ResourceDetailScreen;
