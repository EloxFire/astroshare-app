import { View, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { Moon } from "lucide-react-native";
import Badge from "../../../../../components/Badges/Badge/Badge";
import { availabilityGanttChartStyles } from "./AvailabilityGanttChart.styles";
import { app_colors } from "../../../../../helpers/variables";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { getCatalogObjectTitle } from "../../../../../helpers/journal/sessions";
import type { AstrophotoTarget } from "../../../../../types/nightPlanner/AstrophotoPlan";

// Même seuil que le moteur (buildAstrophotoPlan.ts, exclusionReason.ts) : 0 = qualité neutre.
const GOOD_QUALITY_THRESHOLD = 0.3;
const AXIS_TICK_COUNT = 4;

type AvailabilityGanttChartProps = {
  targets: AstrophotoTarget[];
  nightRange: { start: Date; end: Date };
  moonIlluminationPercent: number;
};

const toPercent = (date: Date, nightRange: { start: Date; end: Date }): number => {
  const totalMs = nightRange.end.getTime() - nightRange.start.getTime();
  if (totalMs <= 0) return 0;
  return Math.min(Math.max(((date.getTime() - nightRange.start.getTime()) / totalMs) * 100, 0), 100);
};

// Carte sombre "Fenêtres de la nuit" : une ligne par cible, barres de disponibilité positionnées en
// % de la plage choisie, une par fenêtre observerly (quality élevée = couleur pleine, qualité
// faible mais encore observable = atténuée), avec la plage horaire inscrite dans chaque segment
// assez large — même principe de positionnement en pourcentage que getVisibilitySegments, ici
// calculé directement à partir des fenêtres déjà connues plutôt que recalculé. Axe d'heures en bas.
const AvailabilityGanttChart = ({ targets, nightRange, moonIlluminationPercent }: AvailabilityGanttChartProps) => {
  const { t } = useTranslation("tools/nightPlanner/astrophotoPlan");
  const { formatDate } = useAppUnits();

  const totalMs = nightRange.end.getTime() - nightRange.start.getTime();
  const axisTicks = Array.from({ length: AXIS_TICK_COUNT + 1 }, (_, index) => new Date(nightRange.start.getTime() + (totalMs * index) / AXIS_TICK_COUNT));

  return (
    <View style={availabilityGanttChartStyles.container}>
      <View style={availabilityGanttChartStyles.header}>
        <Text style={availabilityGanttChartStyles.header.title}>{t("gantt.title")}</Text>
        <Badge text={`${Math.round(moonIlluminationPercent)}%`} icon={Moon} backgroundColor={app_colors.yellow.main} foregroundColor={app_colors.primary.main} />
      </View>

      <View style={availabilityGanttChartStyles.rows}>
        {targets.map((target) => (
          <View key={target.object.id} style={availabilityGanttChartStyles.row}>
            <Text style={availabilityGanttChartStyles.row.label} numberOfLines={1}>{getCatalogObjectTitle(target.object)}</Text>

            <View style={availabilityGanttChartStyles.row.track}>
              {target.windows.map((window, index) => {
                const left = toPercent(window.interval.from, nightRange);
                const width = Math.max(toPercent(window.interval.to, nightRange) - left, 1);
                const dim = window.quality < GOOD_QUALITY_THRESHOLD;

                return (
                  <View
                    key={index}
                    style={[
                      availabilityGanttChartStyles.row.segment,
                      dim && availabilityGanttChartStyles.row.segmentDim,
                      { left: `${left}%`, width: `${width}%` },
                    ]}
                  >
                    {width > 18 && (
                      <Text style={availabilityGanttChartStyles.row.segment.text} numberOfLines={1}>
                        {formatDate(window.interval.from).format("HH:mm")} → {formatDate(window.interval.to).format("HH:mm")}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </View>

      <View style={availabilityGanttChartStyles.axis}>
        {axisTicks.map((tick, index) => (
          <Text key={index} style={availabilityGanttChartStyles.axis.label}>{formatDate(tick).format("HH:mm")}</Text>
        ))}
      </View>
    </View>
  );
};

export default AvailabilityGanttChart;
