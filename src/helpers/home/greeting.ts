import type { TFunction } from "i18next";
import { getAstronomicalNightWindow } from "../astrometry/night/nightWindow";
import { getObservabilityScoreBand } from "../variables";
import type { GpsLocation } from "../../types/gpsLocation";

// Repli purement horaire, utilisé seulement quand la position GPS n'est pas encore connue (ou que
// le Soleil ne descend jamais sous le seuil de nuit astronomique ce jour-là, été/haute latitude) :
// pas de quoi bloquer le choix jour/nuit du titre d'accueil, contrairement au score d'observabilité
// qui lui dépend réellement de la météo.
const CLOCK_FALLBACK_NIGHT_START_HOUR = 20;
const CLOCK_FALLBACK_NIGHT_END_HOUR = 6;

const isNightByClock = (now: Date): boolean => {
  const hour = now.getHours();
  return hour >= CLOCK_FALLBACK_NIGHT_START_HOUR || hour < CLOCK_FALLBACK_NIGHT_END_HOUR;
};

// Jour/nuit pour le titre d'accueil : nuit ASTRONOMIQUE (même seuil que le reste de l'app, voir
// nightWindow.ts) dès que la position est connue, repli horaire sinon.
export const isNightNow = (location: GpsLocation | null, now: Date = new Date()): boolean => {
  if (!location) return isNightByClock(now);

  const observer = { latitude: location.latitude, longitude: location.longitude, altitude: location.elevation ?? 0 };
  const window = getAstronomicalNightWindow(now, observer);
  return window ? window.isCurrentlyNight : isNightByClock(now);
};

interface HomeGreetingParams {
  score: number | null; // observationScore?.total ?? null, voir WeatherDataContext
  isNight: boolean;
  // Prénom si un vrai compte est connecté (ni session anonyme, ni chargement en cours — voir
  // AuthContext : authUser reste `null` dans ces deux cas), sinon `null`.
  firstName: string | null;
}

// Titre d'accueil (ScreenHeader de HomeScreen) : une courte phrase adaptée au score d'observabilité
// de la nuit en cours/à venir (voir observabilityScore.ts), déclinée jour/nuit. Si le score est
// indisponible (météo pas encore chargée, position GPS refusée, échec API...), repli jour/nuit,
// personnalisé si un compte est connecté, générique sinon.
export const getHomeGreeting = (t: TFunction, { score, isNight, firstName }: HomeGreetingParams): string => {
  const band = getObservabilityScoreBand(score);
  const period = isNight ? "night" : "day";

  if (band) return t(`home.greeting.score.${period}.${band}`);

  return firstName
    ? t(`home.greeting.fallback.${period}.personalized`, { name: firstName })
    : t(`home.greeting.fallback.${period}.generic`);
};
