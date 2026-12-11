import { CatalogObjectSummary } from "../catalog/CatalogObject";

export type ExclusionReason =
  // Jamais au-dessus de la hauteur minimale (ou jamais de nuit) pendant toute la fenêtre choisie.
  | { code: "tooLow" }
  // Au-dessus de l'horizon à un moment donné, mais la Lune (seule contrainte "douce" du jeu de
  // contraintes observerly — voir buildConstraints.ts) dégrade trop la qualité moyenne.
  | { code: "moonGlare" }
  // Taille angulaire de l'objet supérieure au champ réel du matériel sélectionné.
  | { code: "tooLargeForField" }
  // Objet valable, mais le programme était déjà plein (maxObjects atteint) avant de l'inclure.
  | { code: "capacityExceeded" };

export type ExcludedCandidate = {
  object: CatalogObjectSummary;
  reason: ExclusionReason;
};
