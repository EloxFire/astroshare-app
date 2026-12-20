import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Badge from "../../../../components/Badges/Badge/Badge";
import { HeroImageOverlay } from "../../../../components/layout/HeroImageOverlay/HeroImageOverlay";
import { app_colors, withOpacity } from "../../../../helpers/variables";
import { getResourceAssetUrl } from "../../../../helpers/api/resources/resources";
import { ResourceSummary } from "../../../../types/resources/Resource";
import { featuredResourceCardStyles as styles } from "./FeaturedResourceCard.styles";

interface FeaturedResourceCardProps {
  resource: ResourceSummary;
  categoryTitle?: string;
  onPress: () => void;
}

const FeaturedResourceCard = ({ resource, categoryTitle, onPress }: FeaturedResourceCardProps) => {
  const { t } = useTranslation(["tools/resources/screen", "tools/resources/common"]);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <HeroImageOverlay uri={resource.coverAssetId ? getResourceAssetUrl(resource.coverAssetId) : undefined} style={styles.hero}>
        <View style={styles.content}>
          <Text style={styles.overline}>
            {t("tools/resources/screen:featured.overline")}
            {categoryTitle ? ` · ${categoryTitle.toUpperCase()}` : ""}
          </Text>
          <Text style={styles.title}>{resource.title}</Text>
          <View style={styles.badgesRow}>
            <Badge text={t("tools/resources/common:readingMinutes", { count: resource.readingMinutes })} backgroundColor={withOpacity(app_colors.white, 0.2)} foregroundColor={app_colors.white} small />
            <Badge text={t(`tools/resources/common:levels.${resource.level}`)} backgroundColor={withOpacity(app_colors.white, 0.2)} foregroundColor={app_colors.white} small />
          </View>
        </View>
      </HeroImageOverlay>
    </TouchableOpacity>
  );
};

export default FeaturedResourceCard;
