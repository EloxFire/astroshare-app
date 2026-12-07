import { Text, TouchableOpacity, View } from "react-native";
import { pricingPlanCardStyles as styles } from "./PricingPlanCard.styles";

interface PricingPlanCardProps {
  name: string;
  price: string;
  note?: string;
  discountLabel?: string;
  selected: boolean;
  onPress: () => void;
}

// <PricingPlanCard name="Annuel" price="49,99 €" note="soit 4,17 € / mois" selected discountLabel="-20 %" onPress={…} />
//
// Carte "offre" (mensuel/annuel/à vie) de ProScreen : sélectionnée = fond sombre + bordure dorée +
// radio plein, non sélectionnée = fond clair + radio vide. Pas de bouton d'achat ici, juste la
// sélection — l'achat se fait via le bouton principal en bas de ProScreen.
const PricingPlanCard = ({ name, price, note, discountLabel, selected, onPress }: PricingPlanCardProps) => {
  return (
    <TouchableOpacity style={[styles.card, selected && styles.card.selected]} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}>
      {discountLabel && (
        <View style={styles.card.discountBadge}>
          <Text style={styles.card.discountBadge.text}>{discountLabel}</Text>
        </View>
      )}

      <View style={[styles.card.radio, selected && styles.card.radio.onDark]}>
        {selected && <View style={styles.card.radio.dot} />}
      </View>

      <Text style={[styles.card.name, selected && styles.card.name.onDark]}>{name}</Text>
      <Text style={[styles.card.price, selected && styles.card.price.onDark]}>{price}</Text>
      {note && <Text style={[styles.card.note, selected && styles.card.note.onDark]}>{note}</Text>}
    </TouchableOpacity>
  );
};

export default PricingPlanCard;
