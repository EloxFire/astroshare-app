import dayjs, { type Dayjs } from "dayjs";

// Liste statique des fuseaux IANA, plutôt que Intl.supportedValuesOf("timeZone") : cette
// API est récente (ES2022) et son support sur Hermes (moteur JS de React Native) n'est pas
// garanti selon la version/plateforme — une liste embarquée fonctionne partout, sans dépendre
// du support ICU du moteur JS.
export const ALL_TIMEZONES: string[] = [
  "UTC",

  // Afrique
  "Africa/Abidjan", "Africa/Accra", "Africa/Algiers", "Africa/Cairo", "Africa/Casablanca",
  "Africa/Dakar", "Africa/Johannesburg", "Africa/Khartoum", "Africa/Lagos", "Africa/Nairobi",
  "Africa/Tunis",

  // Amériques
  "America/Anchorage", "America/Argentina/Buenos_Aires", "America/Bogota", "America/Chicago",
  "America/Denver", "America/Halifax", "America/Lima", "America/Los_Angeles", "America/Mexico_City",
  "America/New_York", "America/Santiago", "America/Sao_Paulo", "America/Toronto", "America/Vancouver",

  // Antarctique
  "Antarctica/McMurdo",

  // Asie
  "Asia/Bangkok", "Asia/Dhaka", "Asia/Dubai", "Asia/Hong_Kong", "Asia/Istanbul",
  "Asia/Jakarta", "Asia/Jerusalem", "Asia/Karachi", "Asia/Kolkata", "Asia/Kuala_Lumpur",
  "Asia/Manila", "Asia/Riyadh", "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore",
  "Asia/Taipei", "Asia/Tehran", "Asia/Tokyo",

  // Atlantique
  "Atlantic/Azores", "Atlantic/Canary", "Atlantic/Reykjavik",

  // Australie / Pacifique
  "Australia/Adelaide", "Australia/Brisbane", "Australia/Melbourne", "Australia/Perth", "Australia/Sydney",
  "Pacific/Auckland", "Pacific/Fiji", "Pacific/Honolulu", "Pacific/Tahiti",

  // Europe
  "Europe/Amsterdam", "Europe/Athens", "Europe/Berlin", "Europe/Brussels", "Europe/Bucharest",
  "Europe/Budapest", "Europe/Copenhagen", "Europe/Dublin", "Europe/Helsinki", "Europe/Lisbon",
  "Europe/London", "Europe/Madrid", "Europe/Moscow", "Europe/Oslo", "Europe/Paris",
  "Europe/Prague", "Europe/Rome", "Europe/Stockholm", "Europe/Vienna", "Europe/Warsaw",
  "Europe/Zurich",

  // Océan Indien
  "Indian/Maldives", "Indian/Reunion",
];

// Décalage (en minutes) d'un fuseau IANA à un instant donné, SANS passer par `dayjs.tz()` : le
// plugin `timezone` de dayjs retombe silencieusement sur un offset 0 pour tout fuseau non-UTC sur
// Hermes (constaté en conditions réelles sur l'outil Horloges — une option `Intl` qu'il utilise en
// interne n'y est probablement pas supportée), alors que `Intl.DateTimeFormat` lui-même fonctionne
// très bien. Principe robuste et indépendant de tout format d'offset `Intl` fragile : formate
// l'instant dans le fuseau visé avec des champs numériques simples (année→seconde), reconstruit la
// date "comme si" ces valeurs étaient de l'UTC, et la différence avec l'instant d'origine EST le
// décalage du fuseau — gère aussi les fuseaux à 30/45 min (Inde, Népal...).
export const getTimezoneOffsetMinutes = (date: Date, timezone: string): number => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((part) => part.type === type)?.value ?? 0);
  // L'heure "24" que certains moteurs rendent pour minuit en hour12:false doit redevenir 0.
  const hour = get("hour") % 24;

  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second"));
  return Math.round((asUtc - date.getTime()) / 60000);
};

// Remplacement fiable de `dayjs.tz(date, timezone)` (cassé, voir `getTimezoneOffsetMinutes`
// ci-dessus) : applique l'offset calculé via `.utcOffset(minutes)`, l'API dayjs qui fixe un décalage
// numérique directement (plugin `utc` de base, aucune résolution de nom de fuseau derrière, donc pas
// touchée par le bug du plugin `timezone`). Résultat utilisable exactement comme un dayjs normal
// (`.format(...)`, `.utcOffset()`, `.diff(...)`...), contrairement au contournement "décaler puis
// afficher en UTC" (qui casse `.utcOffset()`).
export const dayjsInTimezone = (date: Date, timezone: string): Dayjs =>
  dayjs(date).utcOffset(getTimezoneOffsetMinutes(date, timezone));
