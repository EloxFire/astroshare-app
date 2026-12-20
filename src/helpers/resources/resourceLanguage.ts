// Langue d'une ressource/catégorie (`ResourceCategory.language`/`ResourceSummary.language`) : voir
// docs/agents-reference.md § Ressources et le commentaire de ces champs dans Resource.ts.

// Code de langue sans sa région ('pt-BR' -> 'pt') : une app en 'pt-BR' ne doit pas voir le bandeau
// "pas encore traduite" pour une ressource servie en 'pt' générique.
export const primaryLanguage = (languageCode: string): string => languageCode.split("-")[0];

// La ressource affichée (distante ou hors ligne) n'est pas dans la langue de l'app : même règle en
// ligne (repli de l'API jusqu'au français) et hors ligne (copie téléchargée dans une langue, app
// depuis passée dans une autre) — voir ResourceDetailScreen.
export const isResourceLanguageMismatch = (resourceLanguage: string, appLanguage: string): boolean =>
  primaryLanguage(resourceLanguage) !== primaryLanguage(appLanguage);
