import { app_colors, radius } from "../../helpers/variables";

export const catalogObjectIconStyles = {
  // width/height/borderRadius passés en prop (size) plutôt que figés ici : réutilisé à 45px
  // (résultat de recherche) comme à 150px (en-tête de fiche objet sans photo) — un rayon fixe ici ne
  // ferait un vrai cercle qu'à une seule taille, voir CatalogObjectIcon.tsx.
  badge: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: app_colors.primary.main,
    overflow: "hidden" as const,
    borderRadius: radius.badge32
  },
};
