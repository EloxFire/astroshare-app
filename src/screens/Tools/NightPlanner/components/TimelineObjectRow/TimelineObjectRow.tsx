import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react-native";
import CatalogObjectIcon from "../../../../../components/CatalogObjectIcon/CatalogObjectIcon";
import Badge from "../../../../../components/Badges/Badge/Badge";
import { timelineObjectRowStyles } from "./TimelineObjectRow.styles";
import { app_colors, withOpacity } from "../../../../../helpers/variables";
import { formatCompactDuration } from "../../../../../helpers/format";
import { getCardinalDirectionLabel } from "../../../../../helpers/nightPlanner/azimuth";
import { getCatalogObjectSubtitle, getCatalogObjectTitle } from "../../../../../helpers/journal/sessions";
import type { VisualTimelineItem } from "../../../../../types/nightPlanner/VisualPlan";

type TimelineObjectRowProps = {
  item: VisualTimelineItem;
  observed: boolean;
  onToggleObserved: () => void;
  // Calculés une seule fois par VisualPlanStep (et partagés avec la timeline à gauche) plutôt que
  // recalculés ici à partir de `now` : les deux doivent rester rigoureusement synchronisés.
  isPast: boolean;
  isCurrent: boolean;
};

// Une carte de la timeline "Votre nuit" : vignette illustrée (catégorie), nom + badges
// direction/hauteur/durée, case "observé" — l'heure est affichée dans la timeline à gauche
// (VisualPlanStep), pas ici. Barrée automatiquement une fois le créneau passé, indépendamment de la
// case cochée : un objet non coché mais déjà passé reste visuellement distinct de ceux encore à
// venir. Mise en avant (bordure accent) tant que son créneau est en cours.
const TimelineObjectRow = ({ item, observed, onToggleObserved, isPast, isCurrent }: TimelineObjectRowProps) => {
  const { t } = useTranslation("tools/journal/sessions/add");
  const durationMinutes = Math.round((item.endAt.getTime() - item.startAt.getTime()) / 60000);

  return (
    <View style={[timelineObjectRowStyles.row, isCurrent && timelineObjectRowStyles.row.current]}>
      <CatalogObjectIcon object={item.object} size={48} contentSize={26} />

      <View style={timelineObjectRowStyles.row.main}>
        <Text style={[timelineObjectRowStyles.row.main.header.title, isPast && timelineObjectRowStyles.row.main.header.title.pastStrike]} numberOfLines={1}>
          {getCatalogObjectTitle(item.object)}
        </Text>
        <Text style={timelineObjectRowStyles.row.main.subtitle} numberOfLines={1}>{getCatalogObjectSubtitle(item.object, t)}</Text>

        <View style={timelineObjectRowStyles.row.main.badges}>
          <Badge
            text={`${getCardinalDirectionLabel(item.azimuthDeg)} · ${Math.round(item.altitudeDeg)}°`}
            backgroundColor={withOpacity(app_colors.primary.main, 0.06)}
            foregroundColor={app_colors.primary.main}
          />
          <Badge
            text={formatCompactDuration(durationMinutes)}
            backgroundColor={withOpacity(app_colors.primary.main, 0.06)}
            foregroundColor={app_colors.primary.main}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[timelineObjectRowStyles.row.checkbox, observed && timelineObjectRowStyles.row.checkbox.checked]}
        onPress={onToggleObserved}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: observed }}
        hitSlop={8}
      >
        {observed && <Check size={16} color={app_colors.white} strokeWidth={3} />}
      </TouchableOpacity>
    </View>
  );
};

export default TimelineObjectRow;
