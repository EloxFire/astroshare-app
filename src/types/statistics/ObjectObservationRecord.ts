// Suivi personnel d'un objet du catalogue, par son id (CatalogObjectSummary.id) — jamais une copie
// de l'objet lui-même : le store ne garde qu'un identifiant stable, comme trackedSatellites (IDs
// NORAD) ou worldClocks, jamais une donnée catalogue qui pourrait diverger de la vraie fiche.
export type ObjectObservationRecord = {
  favorite: boolean;
  // Dernière visite de la fiche objet (favori, incrément d'un compteur, ou simple consultation —
  // voir recordObjectViewed) — sert à faire remonter le dernier objet observé dans le Journal même
  // sans passer par une session complète (voir Journal.tsx, lastObservation).
  lastObservedAt: number | null; // timestamp ms
  observationCount: number; // "observé à l'oculaire", incrémenté manuellement depuis la fiche
  drawingCount: number;
  photographCount: number;
  notes: string;
  // Copie minimale du catalogue, posée à la visite de la fiche (voir recordObjectViewed) — sans ça,
  // impossible de savoir si cet id est un Messier/sa catégorie/sa magnitude pour les statistiques et
  // succès qui ne viennent pas d'une session (voir getObservedObjects, sessions.ts). Absents tant
  // que l'objet n'a jamais été visité (anciens enregistrements, ou favori posé avant cet ajout).
  primary?: string;
  name?: string;
  category?: string;
  magnitude?: number | null;
};
