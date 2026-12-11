import { listObjects } from "../../api/catalog/objects";
import type { CatalogObjectSummary } from "../../../types/catalog/CatalogObject";
import { OBJECT_TYPE_FILTERS, type ObjectTypeFilterId } from "../../../types/nightPlanner/ObjectTypeFilter";

// Une requête catalogue par filtre de type sélectionné (l'API n'accepte qu'un seul `type` à la fois,
// et amas ouverts/globulaires partagent la même `category` — voir ObjectTypeFilter.ts), fusionnées
// et dédupliquées côté client. Plafond par appel ET plafond global : contrairement au planétarium
// (qui charge tout le ciel en une fois, ~2000 objets), le planificateur n'a besoin que d'un vivier
// de candidats raisonnable à trier ensuite par qualité d'observation.
const LIMIT_PER_FILTER = 100;
const MAX_TOTAL_CANDIDATES = 300;

export const queryCandidateSummaries = async (objectTypes: ObjectTypeFilterId[], maxMagnitude: number): Promise<CatalogObjectSummary[]> => {
  if (objectTypes.length === 0) return [];

  const responses = await Promise.all(
    objectTypes.map((filterId) => {
      const query = OBJECT_TYPE_FILTERS[filterId];
      // maxMag exclut d'office les objets du système solaire (magnitude toujours null côté API) :
      // ne jamais le passer pour le filtre "planets", sous peine de ne plus jamais recevoir aucune
      // planète (voir ListObjectsParams, src/helpers/api/catalog/objects.ts).
      const maxMag = query.kind === "solar_system" ? undefined : maxMagnitude;
      return listObjects({ ...query, maxMag, limit: LIMIT_PER_FILTER });
    })
  );

  const byId = new Map<string, CatalogObjectSummary>();
  for (const response of responses) {
    if (!response) continue;
    for (const summary of response.data) {
      if (!byId.has(summary.id)) byId.set(summary.id, summary);
    }
  }

  return [...byId.values()]
    .sort((a, b) => (a.magnitude ?? Infinity) - (b.magnitude ?? Infinity))
    .slice(0, MAX_TOTAL_CANDIDATES);
};
