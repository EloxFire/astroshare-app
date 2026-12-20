import { Text, TouchableOpacity, View } from "react-native";
import { CheckCircle2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import Badge from "../../../../components/Badges/Badge/Badge";
import { app_colors } from "../../../../helpers/variables";
import { ResourceSummary } from "../../../../types/resources/Resource";
import { isResourceDownloaded } from "../../../../helpers/resources/offlineStorage";
import { resourceRowStyles as styles } from "./ResourceRow.styles";

interface ResourceRowProps {
  resource: ResourceSummary;
  onPress: () => void;
}

const ResourceRow = ({ resource, onPress }: ResourceRowProps) => {
  const { t } = useTranslation("tools/resources/common");

  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <Text style={styles.title}>{resource.title}</Text>
      <Text style={styles.description} numberOfLines={2}>
        {resource.description}
      </Text>

      <View style={styles.badgesRow}>
        <Badge text={t(`levels.${resource.level}`)} backgroundColor={app_colors.accent.light} foregroundColor={app_colors.accent.main} small />
        <Badge text={t("readingMinutes", { count: resource.readingMinutes })} backgroundColor={app_colors.primary.light} foregroundColor={app_colors.primary.main} small />
      </View>

      {isResourceDownloaded(resource.id) && (
        <View style={styles.offlineIndicator}>
          <CheckCircle2 size={12} color={app_colors.green.main} />
          <Text style={styles.offlineIndicatorText}>{t("offlineIndicator")}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default ResourceRow;
