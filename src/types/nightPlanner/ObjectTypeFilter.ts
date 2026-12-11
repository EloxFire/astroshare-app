import { CatalogObjectCategory, CatalogObjectKind } from "../catalog/CatalogObject";

// Chips de type d'objet du formulaire du planificateur, mappées sur les filtres réels de l'API
// catalogue (/v3/objects). L'API n'a pas de `category` séparée pour amas ouverts/globulaires (les
// deux sont "cluster", distingués par `type`) : queryCandidateSummaries.ts fait donc un appel par
// filtre sélectionné plutôt qu'un seul appel combiné.
export type ObjectTypeFilterId = "galaxies" | "nebulae" | "openClusters" | "globularClusters" | "planets" | "doubleStars";

export type ObjectTypeFilterQuery = {
  kind?: CatalogObjectKind;
  category?: CatalogObjectCategory;
  type?: string;
};

export const OBJECT_TYPE_FILTERS: Record<ObjectTypeFilterId, ObjectTypeFilterQuery> = {
  galaxies: { kind: "dso", category: "galaxy" },
  nebulae: { kind: "dso", category: "nebula" },
  openClusters: { kind: "dso", category: "cluster", type: "open_cluster" },
  globularClusters: { kind: "dso", category: "cluster", type: "globular_cluster" },
  planets: { kind: "solar_system", category: "solar_system", type: "planet" },
  doubleStars: { kind: "star", category: "star", type: "double_star" },
};
