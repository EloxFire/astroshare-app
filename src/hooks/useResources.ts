import { useQuery } from "@tanstack/react-query";
import { getResourceById, getResourceCategories, getResources } from "../helpers/api/resources/resources";

// Clés de cache react-query pour /resources — voir src/helpers/api/resources/resources.ts et
// src/helpers/api/queryClient.ts (première utilisation de react-query dans ce projet).
export const resourceQueryKeys = {
  categories: ["resources", "categories"] as const,
  list: (categoryId?: string) => ["resources", "list", categoryId ?? null] as const,
  detail: (id: string) => ["resources", "detail", id] as const,
};

export const useResourceCategories = () =>
  useQuery({
    queryKey: resourceQueryKeys.categories,
    queryFn: getResourceCategories,
  });

export const useResources = (categoryId?: string) =>
  useQuery({
    queryKey: resourceQueryKeys.list(categoryId),
    queryFn: () => getResources(categoryId),
  });

export const useResource = (id: string) =>
  useQuery({
    queryKey: resourceQueryKeys.detail(id),
    queryFn: () => getResourceById(id),
  });
