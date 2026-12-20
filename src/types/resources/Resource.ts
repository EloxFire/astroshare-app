// Forme des réponses de l'API publique /resources (base EXPO_PUBLIC_ASTROSHARE_API_URL, qui inclut
// déjà /v3) — contenu rédigé dans Cosmos, servi en lecture seule ici. Ne pas confondre avec les
// anciennes routes /resources et /categories (sans /v3), qui servent l'app en production et ne sont
// pas utilisées par ce module.

export type ResourceLevel = "beginner" | "intermediate" | "advanced";

export type ResourceAsset = {
  id: string;
  contentType: "image/jpeg" | "image/png";
  width: number;
  height: number;
  size: number;
  sha256: string;
};

export type ResourceCategory = {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverAssetId: string | null;
  position: number;
  visible: boolean;
  resourceCount: number;
  updatedAt: string; // ISO 8601
  // Langue réellement servie (code canonique, ex: 'fr', 'en', 'pt-BR'), choisie par l'API d'après
  // `?lang=` et son repli (langue demandée → sans région → français) — jamais calculée ici. Une
  // API pas encore à jour ne l'envoie pas du tout : traité comme 'fr' au seul endroit où la
  // réponse est lue, voir src/helpers/api/resources/resources.ts.
  language: string;
};

export type ResourceSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  categoryId: string;
  level: ResourceLevel;
  readingMinutes: number;
  coverAssetId: string | null;
  visible: boolean;
  // +1 à chaque enregistrement dans Cosmos, dans n'importe quelle langue : indique si une copie
  // locale (resource.json) est périmée — voir src/helpers/resources/offlineStorage.ts.
  revision: number;
  // Octets, contenu + images : affiché avant de lancer "Garder hors ligne".
  downloadSize: number;
  updatedAt: string; // ISO 8601
  // Voir le commentaire de ResourceCategory.language ci-dessus.
  language: string;
};

export type ResourceDetail = ResourceSummary & {
  content: string; // markdown, voir src/helpers/resources/markdown/
  assets: ResourceAsset[]; // tout ce qu'il faut télécharger : couverture puis images du contenu
  createdAt: string; // ISO 8601
};

// Erreur renvoyée par l'API : { error: { code, message } }. `message` est un texte serveur en
// français, jamais affiché tel quel — voir src/helpers/resources/resourceErrors.ts.
export type ResourceApiErrorCode = "RESOURCE_NOT_FOUND" | "RESOURCE_ASSET_NOT_FOUND" | "INTERNAL_ERROR";

export type ResourceApiError = {
  code: ResourceApiErrorCode | string;
  status: number;
};
