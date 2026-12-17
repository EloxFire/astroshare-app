// Lignes du tableau "Gratuit ou PRO" de la page d'abonnement (ProScreen) : seule la sélection et
// l'ordre des outils affichés vivent ici. Le libellé (tools:names.<id>) et le texte par colonne
// (tools/pro:comparison.access.<id>.free/.pro) sont des traductions libres par outil (ex: "ISS/CSS"
// → "Illimité"), pas dérivées de `access` — ajouter un outil ici implique d'ajouter ses deux textes
// dans les 3 langues de tools/pro.
export const PRO_COMPARISON_TOOL_IDS: string[] = [
  "satellite-tracker",
  "3d-viewer",
  "light-pollution-map",
  "eclipses",
  "satellite-transits",
  "night-planner",
  "conjunctions-calculator",
  "space-weather",
];
