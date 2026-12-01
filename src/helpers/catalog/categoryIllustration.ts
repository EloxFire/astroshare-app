import type { ImageSourcePropType } from "react-native";
import {
  CATEGORY_TYPE_ILLUSTRATIONS,
  SMALL_BODY_TYPE_ILLUSTRATIONS,
  SOLAR_SYSTEM_ILLUSTRATIONS,
  getIllustrationSource,
} from "./catalogIllustrations.config";

// Illustrations bitmap (fond primary.main) utilisées en repli quand un objet n'a pas de vraie photo —
// un cran au-dessus du pictogramme Lucide générique de categoryIcon.ts, qui reste le repli final.
// Toute la correspondance (category, type) → image vit dans catalogIllustrations.config.ts : ce
// fichier ne fait QUE la résolution, pour que la config reste le seul endroit à éditer.

// Objet minimal nécessaire au choix de l'illustration — un sous-ensemble de CatalogObjectSummary
// (type générique plutôt qu'un import direct : utilisé aussi pour un corps du système solaire pas
// encore chargé en détail, voir ObjectSelectionSheet, où seul l'id catalogue "SS-*" est connu).
type IllustrationTarget = {
  id: string;
  kind: string;
  category: string;
  type: string;
};

// `null` : pas d'illustration dédiée pour cet objet, au composant appelant de retomber sur
// getCatalogObjectIcon (categoryIcon.ts).
export const getCatalogObjectIllustration = (object: IllustrationTarget): ImageSourcePropType | null => {
  const key =
    object.category === "solar_system"
      ? SOLAR_SYSTEM_ILLUSTRATIONS[object.id]
      : object.kind === "small_body"
        ? SMALL_BODY_TYPE_ILLUSTRATIONS[object.type]
        : CATEGORY_TYPE_ILLUSTRATIONS[object.category]?.[object.type];

  return key ? getIllustrationSource(key) : null;
};
