import { ResourceCategory, ResourceDetail, ResourceSummary } from "../../../types/resources/Resource";
import { SupportedLanguage } from "../../../i18n";

// Contenu rédigé dans Cosmos, servi par /v3/resources (EXPO_PUBLIC_ASTROSHARE_API_URL inclut déjà
// /v3). Contrairement aux autres helpers API du projet (ex: norad.ts, qui renvoie null et logue en
// cas d'échec), ces fonctions lancent une ResourceFetchError : consommées via @tanstack/react-query
// (voir useResourceCategories, useResources, useResource), qui a besoin d'un throw pour peupler son
// état `error` plutôt que de confondre "aucun résultat" et "échec réseau".
const BASE_URL = `${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/resources`;

export class ResourceFetchError extends Error {
  code?: string;
  status: number;

  constructor(status: number, code?: string, message?: string) {
    super(message ?? `Resource API error ${status}`);
    this.name = "ResourceFetchError";
    this.status = status;
    this.code = code;
  }
}

const throwIfNotOk = async (response: Response): Promise<void> => {
  if (response.ok) return;

  // Forme serveur : { error: { code, message } }. `message` est en français, jamais affiché — voir
  // resourceErrors.ts, qui traduit par `code` ou par statut.
  let code: string | undefined;
  try {
    const body = await response.json();
    code = body?.error?.code;
  } catch {
    // Réponse sans corps JSON exploitable (ex: erreur réseau intermédiaire) : on se rabat sur le statut.
  }

  throw new ResourceFetchError(response.status, code);
};

// `language` manque tant que l'API n'a pas déployé les traductions (voir la spec Ressources) :
// traité comme 'fr' ici, au seul endroit où la réponse est lue, plutôt que de laisser `undefined`
// se propager jusqu'à l'écran (qui le comparerait alors à la langue de l'app sans jamais matcher).
const withDefaultLanguage = <T extends { language: string }>(value: Omit<T, "language"> & { language?: string }): T =>
  ({ ...value, language: value.language ?? "fr" }) as T;

export const getResourceCategories = async (language: SupportedLanguage): Promise<ResourceCategory[]> => {
  const response = await fetch(`${BASE_URL}/categories?lang=${language}`);
  await throwIfNotOk(response);
  const categories: (Omit<ResourceCategory, "language"> & { language?: string })[] = await response.json();
  return categories.map(withDefaultLanguage<ResourceCategory>);
};

export const getResources = async (language: SupportedLanguage, categoryId?: string): Promise<ResourceSummary[]> => {
  const query = new URLSearchParams({ lang: language });
  if (categoryId) query.set("categoryId", categoryId);

  const response = await fetch(`${BASE_URL}?${query.toString()}`);
  await throwIfNotOk(response);
  const resources: (Omit<ResourceSummary, "language"> & { language?: string })[] = await response.json();
  return resources.map(withDefaultLanguage<ResourceSummary>);
};

export const getResourceById = async (id: string, language: SupportedLanguage): Promise<ResourceDetail> => {
  const response = await fetch(`${BASE_URL}/${encodeURIComponent(id)}?lang=${language}`);
  await throwIfNotOk(response);
  const detail: Omit<ResourceDetail, "language"> & { language?: string } = await response.json();
  return withDefaultLanguage<ResourceDetail>(detail);
};

// Même URL utilisée pour l'affichage distant (expo-image) et pour le téléchargement hors ligne
// (voir src/helpers/resources/offlineStorage.ts).
export const getResourceAssetUrl = (assetId: string): string => `${BASE_URL}/assets/${encodeURIComponent(assetId)}`;
