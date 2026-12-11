import type { WeatherData, HourlyWeather } from "../../types/weather/Weather";
import type { AstroConditionsData } from "../../types/weather/AstroConditions";
import { computeObservabilityScore, type ObservabilityScore } from "../weather/observabilityScore";

const DEFAULT_STEP_MINUTES = 60;

// Même principe que findClosestHourlyWeather (nightConditions.ts, non exportée) : point de la
// série horaire OpenWeather le plus proche d'un instant donné.
const findClosestHourlyWeather = (hourly: HourlyWeather[], date: Date): HourlyWeather | undefined => {
  if (hourly.length === 0) return undefined;
  const targetSeconds = Math.floor(date.getTime() / 1000);
  return hourly.reduce((closest, point) =>
    Math.abs(point.dt - targetSeconds) < Math.abs(closest.dt - targetSeconds) ? point : closest
  );
};

export type HourlyObservabilityPoint = { time: Date; score: ObservabilityScore | null };

// Score météo (computeObservabilityScore, maison) heure par heure sur la fenêtre choisie — même
// technique que computeNightDerivedData (cloner WeatherData avec `current` remplacé par le point
// horaire le plus proche), répétée à chaque pas plutôt qu'une seule fois sur "la nuit". Consommée
// par le scheduler (axe météo, jamais fusionné à l'axe astro observerly) et par weatherBanner.ts.
export const getHourlyObservabilityForecast = (weather: WeatherData, astro: AstroConditionsData | null, interval: { start: Date; end: Date }, stepMinutes: number = DEFAULT_STEP_MINUTES): HourlyObservabilityPoint[] => {
  const stepMs = stepMinutes * 60 * 1000;
  const points: HourlyObservabilityPoint[] = [];

  for (let time = interval.start.getTime(); time <= interval.end.getTime(); time += stepMs) {
    const date = new Date(time);
    const closestHourly = findClosestHourlyWeather(weather.hourly, date);
    const hourlyWeather: WeatherData = closestHourly ? { ...weather, current: closestHourly } : weather;
    points.push({ time: date, score: computeObservabilityScore(hourlyWeather, astro, date) });
  }

  return points;
};
