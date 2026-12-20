import { ResourceCategory, ResourceDetail, ResourceSummary } from "../../../types/resources/Resource";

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

export const getResourceCategories = async (): Promise<ResourceCategory[]> => {
  const response = await fetch(`${BASE_URL}/categories`);
  await throwIfNotOk(response);
  return response.json();
};

export const getResources = async (categoryId?: string): Promise<ResourceSummary[]> => {
  const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : "";
  const response = await fetch(`${BASE_URL}${query}`);
  await throwIfNotOk(response);
  return response.json();
};

export const getResourceById = async (id: string): Promise<ResourceDetail> => {
  const response = await fetch(`${BASE_URL}/${encodeURIComponent(id)}`);
  await throwIfNotOk(response);
  return response.json();
};

// Même URL utilisée pour l'affichage distant (expo-image) et pour le téléchargement hors ligne
// (voir src/helpers/resources/offlineStorage.ts).
export const getResourceAssetUrl = (assetId: string): string => `${BASE_URL}/assets/${encodeURIComponent(assetId)}`;
