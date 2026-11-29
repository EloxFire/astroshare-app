import { Text, TouchableOpacity, View } from "react-native";
import { Moon, Sun, X } from "lucide-react-native";
import { convertEquatorialToHorizontal, getSolarEquatorialCoordinate } from "@observerly/astrometry";
import { app_colors } from "../../../../helpers/variables";
import { dayjsInTimezone } from "../../../../helpers/timezones";
import type { WorldClockEntry } from "../../../../types/worldClocks/WorldClockEntry";
import { worldClockRowStyles as styles } from "./WorldClockRow.styles";

interface WorldClockRowProps {
  entry: WorldClockEntry;
  now: Date;
  userLocalOffsetMinutes: number;
  onRemove: () => void;
}

const formatOffsetHours = (diffMinutes: number): string => {
  const sign = diffMinutes > 0 ? "+" : diffMinutes < 0 ? "-" : "";
  const absMinutes = Math.abs(diffMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  return `${sign}${hours}${minutes ? `h${minutes.toString().padStart(2, "0")}` : " h"}`;
};

// Ligne d'une horloge épinglée ("Mes fuseaux") : heure locale de la ville, écart avec l'heure locale
// EFFECTIVE de l'app (pas un écart à UTC — plus parlant : "cette ville a 4h de retard sur moi" plutôt
// que deux décalages UTC qu'il faudrait soustraire soi-même), jour/nuit réel (altitude du Soleil à
// ses coordonnées, pas une plage horaire fixe 6h-18h).
const WorldClockRow = ({ entry, now, userLocalOffsetMinutes, onRemove }: WorldClockRowProps) => {
  // `dayjs(now).tz(entry.timezone)` retombe silencieusement sur un offset 0 pour tout fuseau
  // non-UTC sur Hermes — voir dayjsInTimezone (helpers/timezones.ts).
  const localDate = dayjsInTimezone(now, entry.timezone);
  const { alt } = convertEquatorialToHorizontal(
    now,
    { latitude: entry.latitude, longitude: entry.longitude, elevation: 0 },
    getSolarEquatorialCoordinate(now)
  );
  const isDaytime = alt >= 0;
  const diffMinutes = localDate.utcOffset() - userLocalOffsetMinutes;

  return (
    <View style={styles.row}>
      <View style={[styles.row.icon, isDaytime ? styles.row.icon.day : styles.row.icon.night]}>
        {isDaytime ? <Sun size={18} color={app_colors.primary.main} /> : <Moon size={18} color={app_colors.white} />}
      </View>

      <View style={styles.row.texts}>
        <Text style={styles.row.texts.title} numberOfLines={1}>
          {entry.name}
        </Text>
        <Text style={styles.row.texts.subtitle}>{formatOffsetHours(diffMinutes)}</Text>
      </View>

      <Text style={styles.row.time}>{localDate.format("HH:mm")}</Text>

      <TouchableOpacity onPress={onRemove} hitSlop={8}>
        <X size={16} color={app_colors.primary.medium} />
      </TouchableOpacity>
    </View>
  );
};

export default WorldClockRow;
