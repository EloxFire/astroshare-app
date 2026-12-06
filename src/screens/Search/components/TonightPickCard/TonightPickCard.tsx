import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import CatalogObjectIcon from "../../../../components/CatalogObjectIcon/CatalogObjectIcon";
import { getConstellationName } from "../../../../helpers/astrometry/constellations/constellationName";
import { convertAzimuthToCardinalDirection } from "../../../../helpers/location/convert";
import type { TonightPick } from "../../../../helpers/catalog/tonightPicks";
import { tonightPickCardStyles } from "./TonightPickCard.styles";

interface TonightPickCardProps {
  pick: TonightPick;
  index: number;
  onPress: () => void;
}

const NEAR_ZENITH_THRESHOLD = 80; // degrés — au-delà, la direction cardinale n'est plus très parlante

/**
 * Carte "bien placé ce soir" (accueil de la recherche) : illustration de catégorie (CatalogObjectIcon)
 * sur un anneau pointillé décoratif, catégorie + constellation en sous-titre, nom en dessous — même
 * esprit que la fiche objet sans photo (ObjectDetailsScreen). Alterne fond sombre/ambre selon la
 * position dans la grille (purement décoratif, voir le commentaire dans les styles). Badge de
 * position (zénith ou point cardinal + hauteur) en vignette, seule info qui dit pourquoi cet objet
 * est "bien placé ce soir".
 */
const TonightPickCard = ({ pick, index, onPress }: TonightPickCardProps) => {
  const { t } = useTranslation("search");

  const positionLabel = pick.altitude >= NEAR_ZENITH_THRESHOLD
    ? t("tonight.nearZenith")
    : `${convertAzimuthToCardinalDirection(pick.azimuth)} · ${pick.altitude.toFixed(0)}°`;

  const categoryLabel = t(`tools/journal/sessions/add:observedObjects.categories.${pick.object.category}`, { defaultValue: pick.object.category });
  const constellationName = pick.object.position?.const ? getConstellationName(pick.object.position.const) : null;

  return (
    <TouchableOpacity
      style={tonightPickCardStyles.card}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={tonightPickCardStyles.card.badge}>
        <Text style={tonightPickCardStyles.card.badge.text}>
          {positionLabel}
        </Text>
      </View>

      <View style={tonightPickCardStyles.card.illustration}>
        <CatalogObjectIcon object={pick.object} size={62} contentSize={48} backgroundColor="transparent" />
      </View>

      <Text style={tonightPickCardStyles.card.subtitle} numberOfLines={1}>
        {[categoryLabel, constellationName].filter(Boolean).join(" · ")}
      </Text>

      <Text style={tonightPickCardStyles.card.name} numberOfLines={2}>
        {pick.object.name}
      </Text>
    </TouchableOpacity>
  );
};

export default TonightPickCard;
