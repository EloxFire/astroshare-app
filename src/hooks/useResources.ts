import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getResourceById, getResourceCategories, getResources } from "../helpers/api/resources/resources";
import { SupportedLanguage } from "../i18n";

// Clés de cache react-query pour /resources — voir src/helpers/api/resources/resources.ts et
// src/helpers/api/queryClient.ts (première utilisation de react-query dans ce projet). La langue
// fait partie de la clé (spec Ressources, traductions) : une ressource/catégorie en cache dépend
// de la langue envoyée à l'API, et react-query doit refaire la requête si elle change.
export const resourceQueryKeys = {
  categories: (language: string) => ["resources", "categories", language] as const,
  list: (categoryId: string | undefined, language: string) => ["resources", "list", categoryId ?? null, language] as const,
  detail: (id: string, language: string) => ["resources", "detail", id, language] as const,
};

// `i18n.language` est réactif (react-i18next re-rend au changement de langue) : la clé de requête
// change avec lui, donc react-query relance automatiquement la liste/les catégories à chaque
// `languageChanged`, sans abonnement manuel à l'événement (spec Ressources § 1).
export const useResourceCategories = () => {
  const { i18n } = useTranslation();
  const language = i18n.language as SupportedLanguage;

  return useQuery({
    queryKey: resourceQueryKeys.categories(language),
    queryFn: () => getResourceCategories(language),
  });
};

export const useResources = (categoryId?: string) => {
  const { i18n } = useTranslation();
  const language = i18n.language as SupportedLanguage;

  return useQuery({
    queryKey: resourceQueryKeys.list(categoryId, language),
    queryFn: () => getResources(language, categoryId),
  });
};

export const useResource = (id: string) => {
  const { i18n } = useTranslation();
  const language = i18n.language as SupportedLanguage;

  return useQuery({
    queryKey: resourceQueryKeys.detail(id, language),
    queryFn: () => getResourceById(id, language),
  });
};
