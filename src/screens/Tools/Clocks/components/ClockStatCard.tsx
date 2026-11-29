import { Text, View } from "react-native";
import { clockStatCardStyles as styles } from "./ClockStatCard.styles";

interface ClockStatCardProps {
  label: string;
  time: string; // "HH:MM:SS"
  subtitle: string;
  backgroundColor: string;
}

// Carte UTC/Heure locale (outil Horloges) : même esprit que `ValueCard` (titre + grande valeur),
// mais avec une 3e ligne (sous-titre) qu'il ne prévoit pas — pas réutilisé ici pour cette raison,
// les deux autres cartes de l'écran (Jour Julien, Nuit noire) restent de vraies `ValueCard`.
const ClockStatCard = ({ label, time, subtitle, backgroundColor }: ClockStatCardProps) => {
  const [hms, seconds] = [time.slice(0, 5), time.slice(6, 8)];

  return (
    <View style={[styles.card, { backgroundColor }]}>
      <Text style={styles.card.label}>{label}</Text>
      <View style={styles.card.time}>
        <Text style={styles.card.time.main}>{hms}</Text>
        <Text style={styles.card.time.seconds}>:{seconds}</Text>
      </View>
      <Text style={styles.card.subtitle}>{subtitle}</Text>
    </View>
  );
};

export default ClockStatCard;
