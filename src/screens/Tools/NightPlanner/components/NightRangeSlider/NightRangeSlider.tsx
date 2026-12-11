import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { nightRangeSliderStyles } from "./NightRangeSlider.styles";
import { useAppUnits } from "../../../../../hooks/useAppUnits";

type NightRange = { start: Date; end: Date };

type NightRangeSliderProps = {
  nightWindow: NightRange;
  value: NightRange;
  // Heure de coucher de la Lune, affichée comme repère fixe sur la piste — absente si la Lune ne se
  // couche pas pendant la nuit astronomique du jour (toujours levée, ou déjà couchée).
  moonsetAt?: Date | null;
};

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

// Piste purement informative (nuit astronomique + repère lune) : la sélection du début/de la fin se
// fait via les deux boutons DateTimePicker juste au-dessus (voir WhenSection), pas ici — un geste ou
// une poignée tapable sur une piste aussi étroite s'est révélé peu compréhensible.
const NightRangeSlider = ({ nightWindow, value, moonsetAt }: NightRangeSliderProps) => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { formatDate } = useAppUnits();

  const toFraction = (date: Date): number => {
    const totalMs = nightWindow.end.getTime() - nightWindow.start.getTime();
    if (totalMs <= 0) return 0;
    return clamp((date.getTime() - nightWindow.start.getTime()) / totalMs, 0, 1);
  };

  const startPercent = toFraction(value.start) * 100;
  const endPercent = toFraction(value.end) * 100;
  const moonsetPercent = moonsetAt ? toFraction(moonsetAt) * 100 : null;
  const showMoonsetMarker = moonsetPercent !== null && moonsetPercent >= 0 && moonsetPercent <= 100;

  return (
    <View>
      <View style={nightRangeSliderStyles.boundsRow}>
        <Text style={nightRangeSliderStyles.boundsRow.text}>{formatDate(nightWindow.start).format("HH:mm")} · {t("when.nightfall")}</Text>
        <Text style={nightRangeSliderStyles.boundsRow.text}>{formatDate(nightWindow.end).format("HH:mm")} · {t("when.dawn")}</Text>
      </View>

      <View style={nightRangeSliderStyles.track}>
        <View style={[nightRangeSliderStyles.fill, { left: `${startPercent}%`, width: `${endPercent - startPercent}%` }]} />

        {showMoonsetMarker && <View style={[nightRangeSliderStyles.moonsetMarker, { left: `${moonsetPercent}%` }]} />}

        <View style={[nightRangeSliderStyles.edgeDot, { left: `${startPercent}%` }]} />
        <View style={[nightRangeSliderStyles.edgeDot, { left: `${endPercent}%` }]} />
      </View>

      {showMoonsetMarker && (
        <Text style={nightRangeSliderStyles.moonsetCaption}>{t("when.moonset", { time: formatDate(moonsetAt!).format("HH:mm") })}</Text>
      )}
    </View>
  );
};

export default NightRangeSlider;
