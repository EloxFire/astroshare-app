import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import SiderealDial from "./SiderealDial";
import { formatHoursAsClock, formatHoursAsShortRa, type MeridianHighlight } from "../../../../helpers/clocks/siderealClock";
import { siderealClockCardStyles as styles } from "./SiderealClockCard.styles";

interface SiderealClockCardProps {
  lstHours: number;
  locationLabel: string;
  highlights: MeridianHighlight[] | null;
}

/**
 * Carte "Temps sidéral local" (outil Horloges) : cadran + lecture chiffrée, et un encart qui traduit
 * la valeur en quelque chose de concret ("quels objets connus passent plein sud maintenant") — le
 * temps sidéral seul ne veut rien dire pour qui n'est pas déjà familier du concept.
 */
const SiderealClockCard = ({ lstHours, locationLabel, highlights }: SiderealClockCardProps) => {
  const { t } = useTranslation("tools/clocks");
  const clock = formatHoursAsClock(lstHours);
  const [hms, seconds] = [clock.slice(0, 5), clock.slice(6, 8)];

  const examplesText =
    highlights && highlights.length > 0
      ? highlights.map((highlight) => `${highlight.object.primary} (${formatHoursAsShortRa(highlight.raHours)})`).join(` ${t("meridian.and")} `)
      : null;

  return (
    <View style={styles.card}>
      <View style={styles.card.header}>
        <SiderealDial hours={lstHours} />
        <View style={styles.card.header.texts}>
          <Text style={styles.card.header.texts.label}>{t("meridian.label")}</Text>
          <View style={styles.card.header.texts.time}>
            <Text style={styles.card.header.texts.time.main}>{hms}</Text>
            <Text style={styles.card.header.texts.time.seconds}>:{seconds}</Text>
          </View>
          <Text style={styles.card.header.texts.location}>{locationLabel}</Text>
        </View>
      </View>

      <View style={styles.card.meridianBox}>
        <Text style={styles.card.meridianBox.text}>
          {t("meridian.prefix")} <Text style={styles.card.meridianBox.bold}>{hms}</Text> {t("meridian.suffix")}
          {examplesText ? ` ${t("meridian.example", { examples: examplesText })}` : ""}
        </Text>
      </View>
    </View>
  );
};

export default SiderealClockCard;
