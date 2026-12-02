// Suivi personnel d'un objet du catalogue, par son id (CatalogObjectSummary.id) — jamais une copie
// de l'objet lui-même : le store ne garde qu'un identifiant stable, comme trackedSatellites (IDs
// NORAD) ou worldClocks, jamais une donnée catalogue qui pourrait diverger de la vraie fiche.
export type ObjectObservationRecord = {
  favorite: boolean;
  // Dernière fois que cet objet a été "touché" depuis sa fiche (mise en favori, ou incrément d'un
  // des compteurs ci-dessous) — sert à faire remonter le dernier objet observé dans le Journal même
  // sans passer par une session complète (voir Journal.tsx, lastObservation).
  lastObservedAt: number | null; // timestamp ms
  observationCount: number; // "observé à l'oculaire", incrémenté manuellement depuis la fiche
  drawingCount: number;
  photographCount: number;
  notes: string;
};
