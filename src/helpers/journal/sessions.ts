import type { TFunction } from "i18next";
import { AstronomySession, SessionObservedObject } from "../../types/statistics/AstronomySession";
import { CatalogObjectSummary } from "../../types/catalog/CatalogObject";
import { ObjectObservationRecord } from "../../types/statistics/ObjectObservationRecord";

export const getSessionMinutes = (session: AstronomySession): number => (session.endTime - session.startTime) / 60_000

// Lieux distincts parmi toutes les sessions : un observatoire se reconnaît à son id (stable), un
// lieu GPS libre n'en a pas — déduplitqué par coordonnées arrondies (~100m, assez pour ignorer le
// bruit GPS entre deux sessions au même endroit sans confondre deux lieux proches mais différents).
export const getVisitedPlacesCount = (sessions: AstronomySession[]): number => {
  const places = new Set<string>();
  for (const session of sessions) {
    places.add(session.observatoryId ?? `${session.location.latitude.toFixed(3)},${session.location.longitude.toFixed(3)}`);
  }
  return places.size;
};

export const getTotalObservationDuration = (sessions: AstronomySession[]): number => {
  return sessions.reduce((acc, session) => acc + getSessionMinutes(session), 0)
}

export const getTotalObservedObjects = (sessions: AstronomySession[]): number => {
  const totalObjects = sessions.reduce((acc, session) => {
    const sessionObjectsCount = session.observedObjects ? session.observedObjects.length : 0;
    return acc + sessionObjectsCount;
  }, 0);

  return totalObjects;
}

// Objets distincts les plus récemment observés, toutes sessions confondues, le plus récent
// d'abord — pour suggérer un ré-ajout rapide (ex: AddSession) sans ressaisir une recherche.
// Seulement les sessions (pas `objectsObserved`, qui ne garde qu'un résumé partiel du catalogue,
// pas assez pour reconstruire un `CatalogObjectSummary` complet et valide, voir
// ObjectObservationRecord).
export const getRecentlyObservedObjects = (sessions: AstronomySession[], limit: number): CatalogObjectSummary[] => {
  const seen = new Set<string>();
  const recent: CatalogObjectSummary[] = [];

  const sortedSessions = [...sessions].sort((a, b) => b.startTime - a.startTime);
  for (const session of sortedSessions) {
    for (const { object } of [...session.observedObjects].reverse()) {
      if (seen.has(object.id)) continue;
      seen.add(object.id);
      recent.push(object);
      if (recent.length >= limit) return recent;
    }
  }

  return recent;
}

// Titre d'un objet du catalogue dans une liste d'objets observés : "M31 · Galaxie d'Andromède", ou
// la seule désignation quand l'objet n'a pas d'autre nom.
export const getCatalogObjectTitle = (catalogObject: CatalogObjectSummary): string =>
  catalogObject.name === catalogObject.primary ? catalogObject.primary : `${catalogObject.name}`

// export const getCatalogObjectTitle = (catalogObject: CatalogObjectSummary): string =>
//   catalogObject.name === catalogObject.primary ? catalogObject.primary : `${catalogObject.primary} · ${catalogObject.name}`

// Un objet est "Messier" si sa désignation principale est de la forme "M 42" (préfixe suivi d'un
// chiffre — sans le chiffre, /^M/ reconnaîtrait aussi un nom propre comme « Makemake »).
export const isMessierObject = (catalogObject: CatalogObjectSummary): boolean => /^M\s?\d/.test(catalogObject.primary)

// "Galaxie · Messier" (catégorie + catalogue, déduit du préfixe de la désignation principale) —
// pas de catalogue déduit pour une désignation qui ne vient d'aucun des trois (ex: une étoile nommée).
// Catégories de l'API /v3/objects traduites dans le namespace du formulaire d'ajout, appelé
// explicitement (`ns:clé`) pour fonctionner avec le `t` de n'importe quel écran ; une catégorie
// inconnue s'affiche telle quelle (defaultValue). `t` est passée par le composant plutôt que de
// traduire au chargement du module : le libellé suit ainsi un changement de langue.
export const getCatalogObjectSubtitle = (catalogObject: CatalogObjectSummary, t: TFunction): string => {
  const categoryLabel = t(`tools/journal/sessions/add:observedObjects.categories.${catalogObject.category}`, { defaultValue: catalogObject.category })
  // Préfixe suivi d'un numéro : sans le chiffre, /^IC/i reconnaîtrait aussi un nom propre comme
  // « Icarus » (petit corps, kind small_body) et lui collerait le libellé "IC".
  const catalogLabel = isMessierObject(catalogObject) ? "Messier"
    : /^NGC\s?\d/i.test(catalogObject.primary) ? "NGC"
    : /^IC\s?\d/i.test(catalogObject.primary) ? "IC"
    : null

  return [categoryLabel, catalogLabel].filter(Boolean).join(" · ")
}

// Nombre d'objets d'une session pour lesquels `flag` est coché (ex: combien ont été photographiés).
export const countObservedObjectsWith = (
  observedObjects: SessionObservedObject[],
  flag: "observedAtEyepiece" | "photographed" | "sketched"
): number => observedObjects.filter(entry => entry[flag]).length

// Moyenne d'une note de session (seeing/transparence/noirceur), toutes sessions confondues —
// ignore les sessions sans cette note (`null`, "non renseignée dans le formulaire") plutôt que de
// les compter comme 0, ce qui tirerait la moyenne vers le bas à tort. `null` si aucune session n'a
// cette note.
export const getAverageGrade = (sessions: AstronomySession[], grade: keyof AstronomySession["grades"]): number | null => {
  const graded = sessions.filter((session) => session.grades[grade] != null);
  if (graded.length === 0) return null;
  return graded.reduce((acc, session) => acc + (session.grades[grade] as number), 0) / graded.length;
};

// Un objet observé, qu'il vienne d'une session ou d'un compteur rapide posé depuis sa fiche (voir
// recordObjectViewed). observedCount cumule les apparitions en session + le compteur rapide
// "observation" ; photographedCount/sketchedCount pareil pour "photo"/"dessin" — tous peuvent
// rester à 0 si le seul signal est un favori sans aucune activité.
export type ObservedObject = {
  id: string;
  primary: string;
  name: string;
  category: string;
  magnitude: number | null;
  observedCount: number;
  photographedCount: number;
  sketchedCount: number;
};

// Fusionne les deux sources du store en une seule liste d'objets distincts. Un compteur rapide
// (favori ou un des 3 compteurs) ne compte que s'il a un résumé catalogue en cache (primary/name/
// category) — absent pour les enregistrements posés avant recordObjectViewed, ou jamais visités.
//
// `year` (optionnel) scope un compteur rapide sur une année précise, via ses timestamps individuels
// (observationTimestamps/drawingTimestamps/photographTimestamps, voir
// incrementObjectObservationCount) plutôt que son total cumulé — `sessions` doit alors être déjà
// filtré sur la même année par l'appelant (voir Statistics.tsx). `null`/omis = toute la durée, les
// totaux cumulés font foi (comportement d'origine, incl. pour les compteurs posés avant l'ajout des
// timestamps individuels, qui n'en ont pas).
export const getObservedObjects = (
  sessions: AstronomySession[],
  objectsObserved: Record<string, ObjectObservationRecord>,
  year: number | null = null
): Map<string, ObservedObject> => {
  const observed = new Map<string, ObservedObject>();

  const entryFor = (base: Pick<ObservedObject, "id" | "primary" | "name" | "category" | "magnitude">): ObservedObject => {
    let entry = observed.get(base.id);
    if (!entry) {
      entry = { ...base, observedCount: 0, photographedCount: 0, sketchedCount: 0 };
      observed.set(base.id, entry);
    }
    return entry;
  };

  for (const session of sessions) {
    for (const { object, photographed, sketched } of session.observedObjects) {
      const entry = entryFor({ id: object.id, primary: object.primary, name: object.name, category: object.category, magnitude: object.magnitude });
      entry.observedCount += 1;
      if (photographed) entry.photographedCount += 1;
      if (sketched) entry.sketchedCount += 1;
    }
  }

  const countInYear = (timestamps: number[] | undefined) =>
    (timestamps ?? []).filter((timestamp) => new Date(timestamp).getFullYear() === year).length;

  for (const [id, record] of Object.entries(objectsObserved)) {
    if (!record.primary || !record.name || !record.category) continue;

    const observedCount = year === null ? record.observationCount : countInYear(record.observationTimestamps);
    const photographedCount = year === null ? record.photographCount : countInYear(record.photographTimestamps);
    const sketchedCount = year === null ? record.drawingCount : countInYear(record.drawingTimestamps);
    if (!record.favorite && observedCount === 0 && photographedCount === 0 && sketchedCount === 0) continue;

    const entry = entryFor({ id, primary: record.primary, name: record.name, category: record.category, magnitude: record.magnitude ?? null });
    entry.observedCount += observedCount;
    entry.photographedCount += photographedCount;
    entry.sketchedCount += sketchedCount;
  }

  return observed;
};

export type ObjectObservationStats = {
  distinctObjectsCount: number;
  messierObservedCount: number;
  mostObservedObject: { primary: string; name: string; count: number } | null;
}

// Statistiques par objet distinct observé (sessions + compteurs rapides, voir getObservedObjects) :
// un même objet ne compte qu'une fois pour distinctObjectsCount/messierObservedCount ; pour
// mostObservedObject, son nombre d'apparitions cumule les trois compteurs (oculaire + photo +
// dessin, pas seulement l'oculaire) — 1 par défaut pour un objet seulement favorisé, sans aucune
// activité. `primary` (désignation courte, ex: "M 31") plutôt que `name` : affiché seul dans une
// petite carte, voir Journal.tsx.
export const getObjectObservationStats = (
  sessions: AstronomySession[],
  objectsObserved: Record<string, ObjectObservationRecord>
): ObjectObservationStats => {
  const observed = getObservedObjects(sessions, objectsObserved);

  let mostObservedObject: { primary: string; name: string; count: number } | null = null;
  let messierObservedCount = 0;
  for (const { primary, name, observedCount, photographedCount, sketchedCount } of observed.values()) {
    const count = observedCount + photographedCount + sketchedCount || 1;
    if (/^M\s?\d/.test(primary)) messierObservedCount += 1;
    if (!mostObservedObject || count > mostObservedObject.count) mostObservedObject = { primary, name, count };
  }

  return { distinctObjectsCount: observed.size, messierObservedCount, mostObservedObject };
}
