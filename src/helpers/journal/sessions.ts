import type { TFunction } from "i18next";
import { AstronomySession, SessionObservedObject } from "../../types/statistics/AstronomySession";
import { CatalogObjectSummary } from "../../types/catalog/CatalogObject";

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

export type ObjectObservationStats = {
  distinctObjectsCount: number;
  messierObservedCount: number;
  mostObservedObject: { name: string; count: number } | null;
}

// Statistiques par objet distinct observé, toutes sessions confondues : un même objet observé dans
// plusieurs sessions ne compte qu'une fois pour distinctObjectsCount/messierObservedCount, mais
// chaque session où il apparaît incrémente son compteur d'apparitions (pour mostObservedObject).
export const getObjectObservationStats = (sessions: AstronomySession[]): ObjectObservationStats => {
  const occurrences = new Map<string, { object: CatalogObjectSummary; count: number }>()

  for (const session of sessions) {
    for (const { object } of session.observedObjects) {
      const existing = occurrences.get(object.id)
      if (existing) existing.count += 1
      else occurrences.set(object.id, { object, count: 1 })
    }
  }

  let mostObservedObject: { name: string; count: number } | null = null
  let messierObservedCount = 0
  for (const { object, count } of occurrences.values()) {
    if (isMessierObject(object)) messierObservedCount += 1
    if (!mostObservedObject || count > mostObservedObject.count) mostObservedObject = { name: object.name, count }
  }

  return { distinctObjectsCount: occurrences.size, messierObservedCount, mostObservedObject }
}
