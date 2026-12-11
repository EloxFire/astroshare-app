import type { HourlyObservabilityPoint } from "./hourlyWeatherForecast";

export type WeatherDegradation = { at: Date };

const DEGRADATION_SCORE_THRESHOLD = 50;

// Détecte un décrochage des conditions dans la fenêtre choisie : le premier point où le score
// d'observabilité (déjà capé nuages/précipitations/lune/vent/humidité, voir observabilityScore.ts)
// retombe sous un seuil médiocre, alors que le début de la fenêtre était correct — sert la bannière
// "Voile nuageux attendu vers 23h..." plutôt qu'un simple seuil sur la couverture nuageuse brute (le
// score agrège déjà tout ce qui compte).
export const findWeatherDegradation = (forecast: HourlyObservabilityPoint[]): WeatherDegradation | null => {
  const firstScore = forecast[0]?.score?.total;
  if (firstScore === undefined || firstScore < DEGRADATION_SCORE_THRESHOLD) return null;

  const degradedPoint = forecast.find((point) => (point.score?.total ?? 100) < DEGRADATION_SCORE_THRESHOLD);
  return degradedPoint ? { at: degradedPoint.time } : null;
};
