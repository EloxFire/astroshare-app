import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { captitalizeFirstLetter, formatLocaleNumber } from "../../../../../helpers/format";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import CatalogObjectIcon from "../../../../../components/CatalogObjectIcon/CatalogObjectIcon";
import { getCatalogObjectTitle } from "../../../../../helpers/journal/sessions";
import type { Conjunction } from "../../../../../helpers/catalog/conjunctions";
import type { CatalogObjectDetail } from "../../../../../types/catalog/CatalogObject";
import { conjunctionCardStyles } from "./ConjunctionCard.styles";

interface ConjunctionCardProps {
  conjunction: Conjunction;
  objectA: CatalogObjectDetail;
  objectB: CatalogObjectDetail;
  onPress: () => void;
}

const ConjunctionCard = ({ conjunction, objectA, objectB, onPress }: ConjunctionCardProps) => {
  const { t, i18n } = useTranslation("tools/conjunctions");
  const { formatDate } = useAppUnits();

  return (
    <TouchableOpacity style={conjunctionCardStyles.card} onPress={onPress}>
      <View style={conjunctionCardStyles.card.icons}>
        <CatalogObjectIcon object={objectA} size={36} contentSize={26} />
        <CatalogObjectIcon object={objectB} size={36} contentSize={26} style={conjunctionCardStyles.card.icons.badge.overlap} />
      </View>

      <View style={conjunctionCardStyles.card.texts}>
        <Text style={conjunctionCardStyles.card.texts.title}>
          {getCatalogObjectTitle(objectA)} · {getCatalogObjectTitle(objectB)}
        </Text>
        <Text style={conjunctionCardStyles.card.texts.date}>{captitalizeFirstLetter(formatDate(conjunction.midDate).format("dddd DD MMMM YYYY · HH:mm"))}</Text>
        <Text style={conjunctionCardStyles.card.texts.subtitle}>
          {t("list.cardSubtitle", { separation: formatLocaleNumber(conjunction.separationArcmin / 60, i18n.language, 1), altitude: conjunction.altitude.toFixed(0) })}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default ConjunctionCard;
