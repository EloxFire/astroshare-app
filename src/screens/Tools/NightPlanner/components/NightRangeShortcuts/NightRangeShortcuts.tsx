import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { nightRangeShortcutsStyles } from "./NightRangeShortcuts.styles";
import { getFullNightShortcut, getMidEveningShortcut, getStartOfNightShortcut, type NightRange } from "../../../../../helpers/nightPlanner/nightRange";
import type { AstronomicalNightWindow } from "../../../../../helpers/astrometry/night/nightWindow";

type ShortcutId = "startOfNight" | "midEvening" | "fullNight";

const SHORTCUTS: { id: ShortcutId; getRange: (window: AstronomicalNightWindow) => NightRange }[] = [
  { id: "startOfNight", getRange: getStartOfNightShortcut },
  { id: "midEvening", getRange: getMidEveningShortcut },
  { id: "fullNight", getRange: getFullNightShortcut },
];

type NightRangeShortcutsProps = {
  nightWindow: AstronomicalNightWindow;
  value: NightRange;
  onSelect: (range: NightRange) => void;
};

// Les 3 boutons raccourcis de la section "Quand ?" — actif si la plage courante correspond
// exactement à ce que produirait ce raccourci (comparaison par timestamp, pas de tolérance : un
// ajustement manuel ultérieur via NightRangeSlider désélectionne naturellement les 3 boutons).
const NightRangeShortcuts = ({ nightWindow, value, onSelect }: NightRangeShortcutsProps) => {
  const { t } = useTranslation("tools/nightPlanner/screen");

  return (
    <View style={nightRangeShortcutsStyles.container}>
      {SHORTCUTS.map(({ id, getRange }) => {
        const range = getRange(nightWindow);
        const active = range.start.getTime() === value.start.getTime() && range.end.getTime() === value.end.getTime();

        return (
          <TouchableOpacity
            key={id}
            style={[nightRangeShortcutsStyles.container.button, active && nightRangeShortcutsStyles.container.button.active]}
            onPress={() => onSelect(range)}
          >
            <Text style={[nightRangeShortcutsStyles.container.button.text, active && nightRangeShortcutsStyles.container.button.text.active]}>
              {t(`when.shortcuts.${id}`)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default NightRangeShortcuts;
