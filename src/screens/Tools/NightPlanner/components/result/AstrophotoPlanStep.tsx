import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { ChevronLeft, Clock, Telescope } from "lucide-react-native";
import { globalStyles } from "../../../../../helpers/globalStyles";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import Badge from "../../../../../components/Badges/Badge/Badge";
import ChipsContainer from "../../../../../components/ChipsContainer/ChipsContainer";
import CatalogObjectIcon from "../../../../../components/CatalogObjectIcon/CatalogObjectIcon";
import AvailabilityGanttChart from "../AvailabilityGanttChart/AvailabilityGanttChart";
import PlanActionButtons from "./PlanActionButtons";
import { astrophotoPlanStepStyles } from "./AstrophotoPlanStep.styles";
import { app_colors, withOpacity } from "../../../../../helpers/variables";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { formatCompactDuration } from "../../../../../helpers/format";
import { getCatalogObjectTitle } from "../../../../../helpers/journal/sessions";
import { useNightPlanner } from "../../NightPlannerContext";
import type { AstrophotoPlan } from "../../../../../types/nightPlanner/AstrophotoPlan";

const MOON_BADGE_COLORS: Record<string, string> = {
  present: app_colors.red.main,
  lowAfter: app_colors.yellow.main,
  none: app_colors.green.main,
};

const AstrophotoPlanStep = () => {
  const { t } = useTranslation("tools/nightPlanner/astrophotoPlan");
  const { formatDate } = useAppUnits();
  const { plan, goToForm, draft, locationLabel } = useNightPlanner();

  const astrophotoPlan = plan as AstrophotoPlan;
  const totalIntegrationMinutes = astrophotoPlan.targets.reduce((total, target) => total + target.totalIntegrationMinutes, 0);

  return (
    <ScrollView>
      <View style={astrophotoPlanStepStyles.header}>
        <TouchableOpacity style={astrophotoPlanStepStyles.header.backRow} onPress={goToForm}>
          <ChevronLeft size={18} color={app_colors.white} />
          <Text style={astrophotoPlanStepStyles.header.backRow.text}>{t("backToForm")}</Text>
        </TouchableOpacity>

        <Text style={astrophotoPlanStepStyles.header.overline}>
          {formatDate(draft.date).format("ddd D MMM").toUpperCase()} · {locationLabel.toUpperCase()}
          {astrophotoPlan.summary.gearLabel ? ` · ${astrophotoPlan.summary.gearLabel}` : ""}
        </Text>
        <Text style={astrophotoPlanStepStyles.header.title}>
          {t("title", { count: astrophotoPlan.targets.length, duration: formatCompactDuration(totalIntegrationMinutes) })}
        </Text>

        <View style={astrophotoPlanStepStyles.header.pills}>
          <Badge
            text={`${formatDate(astrophotoPlan.summary.rangeStart).format("HH:mm")} → ${formatDate(astrophotoPlan.summary.rangeEnd).format("HH:mm")}`}
            icon={Clock}
            backgroundColor={withOpacity(app_colors.white, 0.16)}
            foregroundColor={app_colors.white}
          />
        </View>
      </View>

      <View style={globalStyles.content}>
        {astrophotoPlan.targets.length > 0 && (
          <View style={astrophotoPlanStepStyles.ganttSection}>
            <AvailabilityGanttChart
              targets={astrophotoPlan.targets}
              nightRange={{ start: astrophotoPlan.summary.rangeStart, end: astrophotoPlan.summary.rangeEnd }}
              moonIlluminationPercent={astrophotoPlan.summary.moonIlluminationPercent}
            />
          </View>
        )}

        <SectionHeader title={t("targets.title")} />
        {astrophotoPlan.targets.length === 0 ? (
          <Text style={astrophotoPlanStepStyles.emptyTargets}>{t("targets.empty")}</Text>
        ) : (
          astrophotoPlan.targets.map((target) => (
            <View key={target.object.id} style={astrophotoPlanStepStyles.target}>
              <View style={astrophotoPlanStepStyles.target.header}>
                <CatalogObjectIcon object={target.object} size={48} contentSize={26} />
                <View style={astrophotoPlanStepStyles.target.header.texts}>
                  <Text style={astrophotoPlanStepStyles.target.header.texts.title} numberOfLines={1}>{getCatalogObjectTitle(target.object)}</Text>
                  <Badge text={t(`moonBadges.${target.moonBadge}`)} backgroundColor={MOON_BADGE_COLORS[target.moonBadge]} foregroundColor={app_colors.white} />
                </View>
              </View>

              <ChipsContainer
                chips={[
                  { title: t("targets.stats.exposures"), value: `${target.exposureCount}` },
                  { title: t("targets.stats.integration"), value: t("targets.stats.integrationValue", { minutes: Math.round(target.totalIntegrationMinutes) }) },
                  { title: t("targets.stats.maxAltitude"), value: `${Math.round(target.maxAltitudeDeg)}°` },
                ]}
              />

              <TouchableOpacity
                style={astrophotoPlanStepStyles.target.checkButton}
                onPress={() => router.push({ pathname: "/tools/field-simulator", params: { objectId: target.object.id } })}
              >
                <Telescope size={14} color={app_colors.accent.main} />
                <Text style={astrophotoPlanStepStyles.target.checkButton.text}>{t("targets.checkFraming")}</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <PlanActionButtons />
      </View>
    </ScrollView>
  );
};

export default AstrophotoPlanStep;
