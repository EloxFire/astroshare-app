import { ResourceApiError, ResourceApiErrorCode } from "../../types/resources/Resource";

// /resources renvoie { error: { code, message } } côté serveur — `message` est un texte en
// français, jamais affiché tel quel (voir types/resources/Resource.ts). On traduit par `code`
// (prioritaire) ou, à défaut, par statut HTTP, même principe que authErrors.ts.
export type ResourceErrorKey = "notFound" | "assetNotFound" | "network" | "generic";

const ERROR_CODE_KEYS: Record<ResourceApiErrorCode, ResourceErrorKey> = {
  RESOURCE_NOT_FOUND: "notFound",
  RESOURCE_ASSET_NOT_FOUND: "assetNotFound",
  INTERNAL_ERROR: "generic",
};

export const getResourceErrorKey = (error: unknown): ResourceErrorKey => {
  if (!(error instanceof Error) || !("code" in error || "status" in error)) return "generic";

  const { code, status } = error as Error & Partial<ResourceApiError>;
  if (code && code in ERROR_CODE_KEYS) return ERROR_CODE_KEYS[code as ResourceApiErrorCode];
  if (status === 404) return "notFound";
  return "generic";
};
