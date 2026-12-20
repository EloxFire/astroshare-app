import { formatLocaleNumber } from "../format";

// Valeur seule ("1,2"), à insérer dans un libellé déjà traduit avec son unité (ex: "Garder hors
// ligne ({{size}} Mo)", voir tools/resources/detail.json) — l'unité elle-même dépend de la langue
// ("Mo" en français, "MB" ailleurs), donc traduite plutôt que codée ici.
export const formatFileSizeValue = (bytes: number, language: string): string => {
  const megabytes = bytes / (1024 * 1024);
  return formatLocaleNumber(megabytes, language, megabytes < 10 ? 1 : 0);
};
