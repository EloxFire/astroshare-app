import { Text, TouchableOpacity, View } from "react-native";
import { featuredSatelliteCardStyles } from "./FeaturedSatelliteCard.styles";
import Badge from "../../Badges/Badge/Badge";

interface FeaturedSatelliteCardProps {
  title: string;
  subtitle: string;
  noradId: number;
  statusLabel: string;
  statusColor: { background: string; foreground: string };
  nextPassLabel?: string | null;
  onPress?: () => void;
}

/**
 * <FeaturedSatelliteCard title="Hubble" subtitle="Charge utile · télescope" noradId={20580} statusLabel="Opérationnel" statusColor={{...}} nextPassLabel="Demain 18:42 | 67°" onPress={...} />
 *
 * Tuile légère (grille 2 colonnes) pour un satellite mis en avant sans suivi live — juste sa fiche
 * catalogue (type, statut) et son prochain passage visible (même calcul que SatelliteStationCard,
 * voir SatellitesScreen). Contraste avec SatelliteStationCard, réservée aux satellites avec
 * position/trace calculées (stations spatiales).
 */
const FeaturedSatelliteCard = ({ title, subtitle, noradId, statusLabel, statusColor, nextPassLabel, onPress }: FeaturedSatelliteCardProps) => {
  return (
    <TouchableOpacity style={featuredSatelliteCardStyles.card} onPress={onPress} disabled={!onPress} activeOpacity={0.85}>
      <View style={featuredSatelliteCardStyles.texts}>
        <Text style={featuredSatelliteCardStyles.texts.title} numberOfLines={1}>{title}</Text>
        <Text style={featuredSatelliteCardStyles.texts.subtitle} numberOfLines={1}>{`#${noradId} - ${subtitle}`}</Text>
      </View>

      <Badge small text={statusLabel} backgroundColor={statusColor.background} foregroundColor={statusColor.foreground} />

      {nextPassLabel && <Text style={featuredSatelliteCardStyles.nextPass} numberOfLines={2}>{nextPassLabel}</Text>}
    </TouchableOpacity>
  );
};

export default FeaturedSatelliteCard;
