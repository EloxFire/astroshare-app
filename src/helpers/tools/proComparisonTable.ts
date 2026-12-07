// Lignes du tableau "Gratuit ou PRO" de la page d'abonnement (ProScreen) : chaque ligne réutilise
// le champ `access` déjà déclaré sur un outil dans toolsList (seule source de vérité sur ce qui est
// gratuit/freemium/premium) plutôt que d'inventer une répartition séparée. Ajouter/retirer/réordonner
// une ligne = modifier ce tableau ; le libellé (tools:names.<id>) et la valeur affichée par colonne
// (tools/pro:comparison.access.<access>) suivent automatiquement.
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
