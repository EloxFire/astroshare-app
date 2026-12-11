import { useState } from "react";
import { Modal, Platform, Pressable, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Clock, X } from "lucide-react-native";
import DateTimePicker, { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import dayjs from "dayjs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SectionHeader from "../../../../../components/layout/SectionHeader/SectionHeader";
import NightRangeShortcuts from "../NightRangeShortcuts/NightRangeShortcuts";
import NightRangeSlider from "../NightRangeSlider/NightRangeSlider";
import { whenSectionStyles } from "./WhenSection.styles";
import { app_colors, spacing } from "../../../../../helpers/variables";
import { useAppUnits } from "../../../../../hooks/useAppUnits";
import { formatCompactDuration } from "../../../../../helpers/format";
import { findNextHorizonCrossing } from "../../../../../helpers/astrometry/altitude/altitudeCurve";
import { getLunarEquatorialCoordinate } from "@observerly/astrometry";
import { resolveObserver } from "../../../../../helpers/nightPlanner/resolveObserver";
import { useUserDataStore } from "../../../../../store/userData.store";
import { useNightPlanner } from "../../NightPlannerContext";

type RangeTarget = "start" | "end";
// Même convention qu'AddSession : Android enchaîne date puis heure (pas de mode "datetime" natif),
// iOS gère les deux d'un coup dans un panneau maison.
type AndroidPickerStep = "date" | "time";

const clampTime = (date: Date, min: Date, max: Date): Date =>
  new Date(Math.min(Math.max(date.getTime(), min.getTime()), max.getTime()));

// Marge au-delà du crépuscule astro./de l'aube : la nuit astronomique reste le repère visuel de la
// piste, mais le début/la fin de session peuvent déborder de quelques heures (montage du matériel
// avant la nuit noire, rangement après l'aube).
const RANGE_MARGIN_MS = 3 * 60 * 60 * 1000;

// Carte sombre "Quand ?" : date de la nuit + piste de visualisation de la plage d'observation,
// réglée en tapant une poignée (ouvre un DateTimePicker, comme AddSession) plutôt qu'en la faisant
// glisser — bornée à la nuit astronomique du jour — et raccourcis juste en dessous.
const WhenSection = () => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { formatDate } = useAppUnits();
  const { draft, updateDraft, nightWindow } = useNightPlanner();
  const observatories = useUserDataStore((state) => state.observatories);
  const insets = useSafeAreaInsets();

  const [datePickerVisible, setDatePickerVisible] = useState(false);
  // null : aucun picker de plage ouvert. `step` ne sert qu'à Android.
  const [activeRangePicker, setActiveRangePicker] = useState<{ target: RangeTarget; step: AndroidPickerStep } | null>(null);

  const handleDateChange = (_event: DateTimePickerChangeEvent, selectedDate: Date) => {
    setDatePickerVisible(false);
    updateDraft({ date: selectedDate });
  };

  const openRangePicker = (target: RangeTarget) => setActiveRangePicker({ target, step: "date" });
  const closeRangePicker = () => setActiveRangePicker(null);

  // Bornes effectives pour un bord donné : la nuit astronomique élargie de RANGE_MARGIN_MS, sans
  // jamais laisser un bord dépasser l'autre.
  const getEffectiveBounds = (target: RangeTarget) => {
    if (!nightWindow) return null;
    const extendedStart = new Date(nightWindow.start.getTime() - RANGE_MARGIN_MS);
    const extendedEnd = new Date(nightWindow.end.getTime() + RANGE_MARGIN_MS);
    return {
      min: target === "end" ? (draft.nightRange.start > extendedStart ? draft.nightRange.start : extendedStart) : extendedStart,
      max: target === "start" ? (draft.nightRange.end < extendedEnd ? draft.nightRange.end : extendedEnd) : extendedEnd,
    };
  };

  const handleRangePickerChange = (_event: DateTimePickerChangeEvent, selectedDate: Date) => {
    if (!activeRangePicker) return;
    const { target } = activeRangePicker;
    const bounds = getEffectiveBounds(target);
    if (!bounds) return;
    const baseDate = target === "start" ? draft.nightRange.start : draft.nightRange.end;

    let newDate: Date;
    if (Platform.OS === "android") {
      newDate = activeRangePicker.step === "date"
        ? dayjs(baseDate).year(selectedDate.getFullYear()).month(selectedDate.getMonth()).date(selectedDate.getDate()).toDate()
        : dayjs(baseDate).hour(selectedDate.getHours()).minute(selectedDate.getMinutes()).toDate();
    } else {
      // iOS : picker combiné, mis à jour en direct, fermé via le bouton "Valider" du panneau.
      newDate = selectedDate;
    }

    // Un bord ne peut jamais dépasser l'autre ni sortir de la nuit astronomique élargie — on
    // bloque (clamp) plutôt que de repousser l'autre bord, même principe que l'ancienne piste à
    // glisser.
    const clamped = clampTime(newDate, bounds.min, bounds.max);

    updateDraft({
      nightRange: target === "start" ? { start: clamped, end: draft.nightRange.end } : { start: draft.nightRange.start, end: clamped },
    });

    if (Platform.OS === "android") {
      setActiveRangePicker(activeRangePicker.step === "date" ? { ...activeRangePicker, step: "time" } : null);
    }
  };

  const observer = resolveObserver(draft.location, observatories);
  const moonsetAt = nightWindow && observer
    ? findNextHorizonCrossing(nightWindow.start, observer, getLunarEquatorialCoordinate, "set", 0) ?? null
    : null;

  // Bornes effectives du picker actif, pour les props minimumDate/maximumDate (date Android + datetime iOS).
  const activeBounds = activeRangePicker ? getEffectiveBounds(activeRangePicker.target) : null;

  return (
    <View style={whenSectionStyles.container}>
      <SectionHeader number={2} title={t("when.title")} />

      {nightWindow ? (
        <>
          <View style={whenSectionStyles.rangeCard}>
            <View style={whenSectionStyles.rangeCard.header}>
              <Text style={whenSectionStyles.rangeCard.header.date}>{formatDate(draft.date).format("ddd D MMMM")}</Text>
              <TouchableOpacity style={whenSectionStyles.rangeCard.header.changeButton} onPress={() => setDatePickerVisible(true)}>
                <Text style={whenSectionStyles.rangeCard.header.changeButton.text}>{t("when.change")}</Text>
              </TouchableOpacity>
            </View>

            <View style={whenSectionStyles.rangeCard.pickerRow}>
              <TouchableOpacity style={whenSectionStyles.rangeCard.pickerRow.picker} onPress={() => openRangePicker("start")}>
                <Text style={whenSectionStyles.rangeCard.pickerRow.picker.label}>{t("when.start")}</Text>
                <Text style={whenSectionStyles.rangeCard.pickerRow.picker.time}>{formatDate(draft.nightRange.start).format("HH:mm")}</Text>
                <Text style={whenSectionStyles.rangeCard.pickerRow.picker.date}>{formatDate(draft.nightRange.start).format("ddd D MMM")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={whenSectionStyles.rangeCard.pickerRow.picker} onPress={() => openRangePicker("end")}>
                <Text style={whenSectionStyles.rangeCard.pickerRow.picker.label}>{t("when.end")}</Text>
                <Text style={whenSectionStyles.rangeCard.pickerRow.picker.time}>{formatDate(draft.nightRange.end).format("HH:mm")}</Text>
                <Text style={whenSectionStyles.rangeCard.pickerRow.picker.date}>{formatDate(draft.nightRange.end).format("ddd D MMM")}</Text>
              </TouchableOpacity>
            </View>

            <View style={whenSectionStyles.rangeCard.durationRow}>
              <Clock color={app_colors.yellow.main} size={16} />
              <Text style={whenSectionStyles.rangeCard.durationRow.text}>
                {t("when.duration", { duration: formatCompactDuration(dayjs(draft.nightRange.end).diff(draft.nightRange.start, "minute")) })}
              </Text>
            </View>

            <NightRangeSlider nightWindow={nightWindow} value={draft.nightRange} moonsetAt={moonsetAt} />

            <NightRangeShortcuts nightWindow={nightWindow} value={draft.nightRange} onSelect={(range) => updateDraft({ nightRange: range })} />
          </View>

          {datePickerVisible && (
            <DateTimePicker value={draft.date} mode="date" display="default" minimumDate={new Date()} onValueChange={handleDateChange} onDismiss={() => setDatePickerVisible(false)} />
          )}

          {/* Android : boîte de dialogue native (date puis heure). */}
          {Platform.OS === "android" && activeRangePicker && activeBounds && (
            <DateTimePicker
              value={activeRangePicker.target === "start" ? draft.nightRange.start : draft.nightRange.end}
              mode={activeRangePicker.step}
              display="default"
              minimumDate={activeBounds.min}
              maximumDate={activeBounds.max}
              onValueChange={handleRangePickerChange}
              onDismiss={closeRangePicker}
            />
          )}

          {/* iOS : panneau maison, même structure que AddSession. */}
          {Platform.OS === "ios" && (
            <Modal visible={activeRangePicker !== null} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={closeRangePicker}>
              <View style={whenSectionStyles.pickerSheet.backdrop}>
                <Pressable style={whenSectionStyles.pickerSheet.dismissArea} onPress={closeRangePicker} />

                <View style={[whenSectionStyles.pickerSheet.container, { paddingBottom: spacing.modalSheet.bottom + insets.bottom }]}>
                  <View style={whenSectionStyles.pickerSheet.container.header}>
                    <Text style={whenSectionStyles.pickerSheet.container.header.title}>
                      {activeRangePicker?.target === "start" ? t("when.picker.startTitle") : t("when.picker.endTitle")}
                    </Text>
                    <TouchableOpacity onPress={closeRangePicker} accessibilityRole="button" hitSlop={10}>
                      <X color={app_colors.primary.main} size={20} />
                    </TouchableOpacity>
                  </View>

                  {activeRangePicker && activeBounds && (
                    <DateTimePicker
                      value={activeRangePicker.target === "start" ? draft.nightRange.start : draft.nightRange.end}
                      mode="datetime"
                      display="spinner"
                      minimumDate={activeBounds.min}
                      maximumDate={activeBounds.max}
                      onValueChange={handleRangePickerChange}
                    />
                  )}

                  <TouchableOpacity style={whenSectionStyles.pickerSheet.container.doneButton} onPress={closeRangePicker}>
                    <Text style={whenSectionStyles.pickerSheet.container.doneButton.text}>{t("when.picker.done")}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
          )}
        </>
      ) : (
        <Text style={whenSectionStyles.noNightWindow}>{t("when.noAstronomicalNight")}</Text>
      )}
    </View>
  );
};

export default WhenSection;
