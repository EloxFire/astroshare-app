import { useEffect, useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { app_colors } from "../../../helpers/variables";
import { getObjectById } from "../../../helpers/api/catalog/objects";
import type { CatalogObjectDetail } from "../../../types/catalog/CatalogObject";
import { observationCardStyles } from "./ObservationCard.styles";

interface ObservationCardProps {
  // Objet du catalogue à afficher : résolu en interne (fiche complète, voir getObjectById), avec
  // son image si le catalogue en fournit une (content.images — aujourd'hui toujours vide côté API,
  // voir docs/agents-reference.md, d'où le disque sombre de repli la plupart du temps).
  // Absent : carte d'exemple figée (même esprit que SessionCard pour "pas encore de session" dans
  // Journal.tsx), jamais cliquable quel que soit `onPress`.
  objectId?: string;
  // Surtitre en majuscules au-dessus du titre (ex: "Dernier objet observé").
  label?: string;
  // Ligne de détails sous le nom, déjà formatée par l'appelant (ex: "12 jan. - Plateau de Valensole").
  details?: string;
  onPress?: () => void;
}

// Carte d'exemple quand il n'y a encore aucun objet à montrer (pas de vrai appel catalogue, juste
// un visuel figé) — M31 pour rester cohérent avec l'exemple historique de ce composant.
const PLACEHOLDER_TITLE = "M 31";
const PLACEHOLDER_NAME = "Galaxie d'Andromède";

/**
 * <ObservationCard label="Dernier objet observé" objectId="NGC224" details="12 jan. - Plateau de Valensole" onPress={…} />
 *
 * Carte d'une observation du Journal : illustration ronde de l'objet (sa photo si le catalogue en
 * fournit une, sinon un disque sombre), désignation, nom et détails, avec un chevron. Le chevron
 * est toujours affiché (la carte est pensée comme un lien vers l'objet) ; la carte ne réagit au
 * toucher que si `objectId` et `onPress` sont tous les deux fournis.
 */
const ObservationCard = ({ objectId, label, details, onPress }: ObservationCardProps) => {
  const [object, setObject] = useState<CatalogObjectDetail | null>(null);

  useEffect(() => {
    if (!objectId) { setObject(null); return; }
    let cancelled = false;
    (async () => {
      const detail = await getObjectById(objectId);
      if (!cancelled) setObject(detail);
    })();
    return () => { cancelled = true; };
  }, [objectId]);

  // Encore en train de charger un vrai objet : rien à afficher plutôt qu'une carte à moitié vide
  // (pas de squelette de chargement ailleurs dans l'app pour un composant aussi petit).
  if (objectId && !object) return null;

  const title = objectId ? object!.primary : PLACEHOLDER_TITLE;
  // Le nom n'est affiché que s'il apporte quelque chose de plus que la désignation (même logique
  // que getCatalogObjectTitle, src/helpers/journal/sessions.ts).
  const name = objectId ? (object!.name !== object!.primary ? object!.name : undefined) : PLACEHOLDER_NAME;
  // thumb (vignette) si fournie, sinon l'image pleine taille — jamais thumb+url en même temps,
  // voir le commentaire de CatalogObjectImage.
  const firstImage = object?.content.images?.[0];
  const image = firstImage ? { uri: firstImage.thumb ?? firstImage.url } : undefined;
  const canPress = Boolean(objectId && onPress);

  return (
    <TouchableOpacity
      style={observationCardStyles.card}
      onPress={onPress}
      disabled={!canPress}
      accessibilityRole={canPress ? "button" : undefined}
    >
      {image ? (
        <Image source={image} style={observationCardStyles.card.illustration} />
      ) : (
        <View style={observationCardStyles.card.illustration} />
      )}

      <View style={observationCardStyles.card.content}>
        {label && <Text style={observationCardStyles.card.content.label}>{label}</Text>}
        <View>
          <Text style={observationCardStyles.card.content.title}>{title}</Text>
          {name && <Text style={observationCardStyles.card.content.name}>{name}</Text>}
        </View>
        {details && <Text style={observationCardStyles.card.content.details}>{details}</Text>}
      </View>

      <View style={observationCardStyles.card.chevronContainer}>
        <ChevronRight size={20} color={app_colors.accent.main} />
      </View>
    </TouchableOpacity>
  );
};

export default ObservationCard;
