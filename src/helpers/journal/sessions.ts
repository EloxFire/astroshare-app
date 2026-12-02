import type { TFunction } from "i18next";
import { AstronomySession, SessionObservedObject } from "../../types/statistics/AstronomySession";
import { CatalogObjectSummary } from "../../types/catalog/CatalogObject";
import { ObjectObservationRecord } from "../../types/statistics/ObjectObservationRecord";

export const getSessionMinutes = (session: AstronomySession): number => (session.endTime - session.startTime) / 60_000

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

// Moyenne du seeing, toutes sessions confondues — ignore les sessions sans note (grades.seeing
// `null`, "non renseignée dans le formulaire") plutôt que de les compter comme 0, ce qui tirerait
// la moyenne vers le bas à tort. `null` si aucune session n'a de note de seeing.
export const getAverageSeeing = (sessions: AstronomySession[]): number | null => {
  const graded = sessions.filter((session) => session.grades.seeing != null);
  if (graded.length === 0) return null;
  return graded.reduce((acc, session) => acc + (session.grades.seeing as number), 0) / graded.length;
};

// Un objet observé, qu'il vienne d'une session ou d'un compteur rapide posé depuis sa fiche (voir
// recordObjectViewed) — sessionCount ne compte que les apparitions en session (0 pour un objet vu
// uniquement via la fiche), photographed/sketched sont vrais dès qu'UNE des deux sources le dit.
export type ObservedObject = {
  id: string;
  primary: string;
  name: string;
  category: string;
  magnitude: number | null;
  sessionCount: number;
  photographed: boolean;
  sketched: boolean;
};

// Fusionne les deux sources du store en une seule liste d'objets distincts. Un compteur rapide
// (favori ou un des 3 compteurs) ne compte que s'il a un résumé catalogue en cache (primary/name/
// category) — absent pour les enregistrements posés avant recordObjectViewed, ou jamais visités.
export const getObservedObjects = (
  sessions: AstronomySession[],
  objectsObserved: Record<string, ObjectObservationRecord>
): Map<string, ObservedObject> => {
  const observed = new Map<string, ObservedObject>();

  for (const session of sessions) {
    for (const { object, photographed, sketched } of session.observedObjects) {
      const existing = observed.get(object.id);
      if (existing) {
        existing.sessionCount += 1;
        existing.photographed = existing.photographed || photographed;
        existing.sketched = existing.sketched || sketched;
      } else {
        observed.set(object.id, {
          id: object.id, primary: object.primary, name: object.name, category: object.category,
          magnitude: object.magnitude, sessionCount: 1, photographed, sketched,
        });
      }
    }
  }

  for (const [id, record] of Object.entries(objectsObserved)) {
    if (!record.primary || !record.name || !record.category) continue;
    if (!record.favorite && record.observationCount === 0 && record.drawingCount === 0 && record.photographCount === 0) continue;

    const existing = observed.get(id);
    if (existing) {
      existing.photographed = existing.photographed || record.photographCount > 0;
      existing.sketched = existing.sketched || record.drawingCount > 0;
    } else {
      observed.set(id, {
        id, primary: record.primary, name: record.name, category: record.category, magnitude: record.magnitude ?? null,
        sessionCount: 0, photographed: record.photographCount > 0, sketched: record.drawingCount > 0,
      });
    }
  }

  return observed;
};

export type ObjectObservationStats = {
  distinctObjectsCount: number;
  messierObservedCount: number;
  mostObservedObject: { name: string; count: number } | null;
}

// Statistiques par objet distinct observé (sessions + compteurs rapides, voir getObservedObjects) :
// un même objet ne compte qu'une fois pour distinctObjectsCount/messierObservedCount ; pour
// mostObservedObject, ses apparitions en session comptent (1 par défaut pour un objet vu seulement
// via sa fiche, jamais en session).
export const getObjectObservationStats = (
  sessions: AstronomySession[],
  objectsObserved: Record<string, ObjectObservationRecord>
): ObjectObservationStats => {
  const observed = getObservedObjects(sessions, objectsObserved);

  let mostObservedObject: { name: string; count: number } | null = null;
  let messierObservedCount = 0;
  for (const { primary, name, sessionCount } of observed.values()) {
    const count = sessionCount || 1;
    if (/^M\s?\d/.test(primary)) messierObservedCount += 1;
    if (!mostObservedObject || count > mostObservedObject.count) mostObservedObject = { name, count };
  }

  return { distinctObjectsCount: observed.size, messierObservedCount, mostObservedObject };
}
