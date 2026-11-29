// Horloge du monde épinglée par l'utilisateur (outil Horloges, "Mes fuseaux") — recherche libre de
// ville (pas une liste d'observatoires connus, voir docs/agents-reference.md) : le fuseau horaire
// vient de `getWeather` (seule route de l'API qui résout un fuseau IANA réel, DST compris, pour des
// coordonnées quelconques — la géolocalisation par nom de ville n'en renvoie pas).
export type WorldClockEntry = {
  id: string;
  name: string; // ville choisie à la recherche (GpsLocation.name)
  country?: string | null;
  state?: string | null;
  latitude: number;
  longitude: number;
  timezone: string; // IANA, ex. "Europe/Paris"
};
