import { QueryClient } from "@tanstack/react-query";

// Première utilisation de @tanstack/react-query dans ce projet (voir Ressources) : les autres
// helpers API du projet (norad, apod, etc.) sont de simples fonctions consommées via useState/
// useEffect, react-query n'apporte rien tant qu'il n'y a pas besoin de cache partagé entre écrans
// (ex: la liste de catégories, visitée aussi bien depuis l'onglet Explorer que Hors ligne).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Contenu Cosmos : change rarement, et la fraîcheur réelle est gérée par `revision` côté
      // stockage hors ligne (voir offlineStorage.ts), pas par un refetch périodique.
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});
