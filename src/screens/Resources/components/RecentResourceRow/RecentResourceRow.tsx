import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LucideIcon } from "lucide-react-native";
import CategoryIconChip from "../CategoryIconChip/CategoryIconChip";
import { isResourceDownloaded } from "../../../../helpers/resources/offlineStorage";
import { ResourceSummary } from "../../../../types/resources/Resource";
import { recentResourceRowStyles as styles } from "./RecentResourceRow.styles";

interface RecentResourceRowProps {
  resource: ResourceSummary;
  categoryTitle?: string;
  categoryIcon: LucideIcon;
  onPress: () => void;
}

const RecentResourceRow = ({ resource, categoryTitle, categoryIcon, onPress }: RecentResourceRowProps) => {
  const { t } = useTranslation(["tools/resources/common"]);
  const metaLine = [t("readingMinutes", { count: resource.readingMinutes }), t(`levels.${resource.level}`)].join(" · ");

  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <CategoryIconChip icon={categoryIcon} size={40} />
      <View style={styles.texts}>
        {categoryTitle && <Text style={styles.category}>{categoryTitle}</Text>}
        <Text style={styles.title} numberOfLines={2}>
          {resource.title}
        </Text>
        <Text style={styles.meta}>
          {metaLine}
          {isResourceDownloaded(resource.id) && <Text style={styles.offline}> · {t("offlineIndicator")} ✓</Text>}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default RecentResourceRow;
