import { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { CloudRain, ChevronLeft, Moon, Telescope, Clock } from "lucide-react-native";
import { globalStyles } from "../../../../../helpers/globalStyles";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import Badge from "../../../../../components/Badges/Badge/Badge";
import TimelineObjectRow from "../TimelineObjectRow/TimelineObjectRow";
import PlanActionButtons from "./PlanActionButtons";
import { visualPlanStepStyles } from "./VisualPlanStep.styles";
import { app_colors, withOpacity } from "../../../../../helpers/variables";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { formatCompactDuration } from "../../../../../helpers/format";
import { useWeatherData } from "../../../../../context/WeatherDataContext";
import { getHourlyObservabilityForecast } from "../../../../../helpers/nightPlanner/hourlyWeatherForecast";
import { findWeatherDegradation } from "../../../../../helpers/nightPlanner/weatherBanner";
import { useNightPlanner } from "../../NightPlannerContext";
import type { VisualPlan } from "../../../../../types/nightPlanner/VisualPlan";

const VisualPlanStep = () => {
  const { t } = useTranslation("tools/nightPlanner/visualPlan");
  const { formatDate } = useAppUnits();
  const { plan, goToForm, draft, locationLabel } = useNightPlanner();
  const { weather, astroConditions } = useWeatherData();
  const [observedIds, setObservedIds] = useState<Record<string, boolean>>({});

  const visualPlan = plan as VisualPlan;
  const now = new Date();
  const observedCount = Object.values(observedIds).filter(Boolean).length;
  const durationMinutes = Math.round((visualPlan.summary.rangeEnd.getTime() - visualPlan.summary.rangeStart.getTime()) / 60000);

  // Même limitation documentée que SkyForecastSection : météo de la position effective de l'app,
  // pas forcément celle du lieu du plan.
  const degradation = weather
    ? findWeatherDegradation(getHourlyObservabilityForecast(weather, astroConditions, { start: visualPlan.summary.rangeStart, end: visualPlan.summary.rangeEnd }))
    : null;

  const toggleObserved = (objectId: string) => setObservedIds((previous) => ({ ...previous, [objectId]: !previous[objectId] }));

  return (
    <ScrollView>
      <View style={visualPlanStepStyles.header}>
        <TouchableOpacity style={visualPlanStepStyles.header.backRow} onPress={goToForm}>
          <ChevronLeft size={18} color={app_colors.white} />
          <Text style={visualPlanStepStyles.header.backRow.text}>{t("backToForm")}</Text>
        </TouchableOpacity>

        <Text style={visualPlanStepStyles.header.overline}>
          {formatDate(draft.date).format("ddd D MMM").toUpperCase()} · {locationLabel.toUpperCase()}
        </Text>
        <Text style={visualPlanStepStyles.header.title}>
          {t("title", { count: visualPlan.items.length, duration: formatCompactDuration(durationMinutes) })}
        </Text>

        <View style={visualPlanStepStyles.header.pills}>
          {visualPlan.summary.gearLabel && (
            <Badge text={visualPlan.summary.gearLabel} icon={Telescope} backgroundColor={withOpacity(app_colors.white, 0.16)} foregroundColor={app_colors.white} />
          )}
          <Badge
            text={`${formatDate(visualPlan.summary.rangeStart).format("HH:mm")} → ${formatDate(visualPlan.summary.rangeEnd).format("HH:mm")}`}
            icon={Clock}
            backgroundColor={withOpacity(app_colors.white, 0.16)}
            foregroundColor={app_colors.white}
          />
          <Badge
            text={
              visualPlan.summary.moonsetAt
                ? t("pills.moonUntil", { percent: Math.round(visualPlan.summary.moonIlluminationPercent), time: formatDate(visualPlan.summary.moonsetAt).format("HH:mm") })
                : t("pills.moon", { percent: Math.round(visualPlan.summary.moonIlluminationPercent) })
            }
            icon={Moon}
            backgroundColor={app_colors.yellow.light}
            foregroundColor={app_colors.primary.main}
          />
        </View>
      </View>

      <View style={globalStyles.content}>
        {degradation && (
          <View style={visualPlanStepStyles.weatherBanner}>
            <CloudRain size={18} color={app_colors.primary.main} />
            <Text style={visualPlanStepStyles.weatherBanner.text}>{t("weatherDegradation", { time: formatDate(degradation.at).format("HH:mm") })}</Text>
          </View>
        )}

        <SectionHeader title={t("timeline.title")} subtitle={visualPlan.items.length > 0 ? `${observedCount}/${visualPlan.items.length}` : undefined} />
        {visualPlan.items.length === 0 ? (
          <Text style={visualPlanStepStyles.emptyTimeline}>{t("timeline.empty")}</Text>
        ) : (
          visualPlan.items.map((item, index) => {
            const isPast = item.endAt.getTime() < now.getTime();
            const isCurrent = !isPast && item.startAt.getTime() <= now.getTime();

            return (
              <View key={item.object.id} style={visualPlanStepStyles.timelineRow}>
                <View style={visualPlanStepStyles.timelineRow.gutter}>
                  <Text style={visualPlanStepStyles.timelineRow.gutter.time}>{formatDate(item.startAt).format("HH:mm")}</Text>
                  <View
                    style={[
                      visualPlanStepStyles.timelineRow.gutter.dot,
                      isPast && visualPlanStepStyles.timelineRow.gutter.dot.past,
                      isCurrent && visualPlanStepStyles.timelineRow.gutter.dot.current,
                    ]}
                  />
                  {index < visualPlan.items.length - 1 && <View style={visualPlanStepStyles.timelineRow.gutter.connector} />}
                </View>

                <View style={visualPlanStepStyles.timelineRow.card}>
                  <TimelineObjectRow
                    item={item}
                    observed={!!observedIds[item.object.id]}
                    onToggleObserved={() => toggleObserved(item.object.id)}
                    isPast={isPast}
                    isCurrent={isCurrent}
                  />
                </View>
              </View>
            );
          })
        )}

        <PlanActionButtons />
      </View>
    </ScrollView>
  );
};

export default VisualPlanStep;
