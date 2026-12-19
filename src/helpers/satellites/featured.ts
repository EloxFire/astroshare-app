// Satellites mis en avant sur l'écran Satellites ("Stations spatiales" / "À suivre aussi"). On les
// désigne par un bout de nom (résolu via /v3/norad/:query, recherche partielle) plutôt que par un
// ID NORAD codé en dur : l'app n'a pas de source fiable pour vérifier chaque ID à la main, et
// /v3/satellite/* accepte de toute façon `name=` directement — l'ID NORAD réel n'est lu qu'une
// fois la fiche catalogue résolue (norad_id), pour la navigation vers la fiche détail.
export type FeaturedSatelliteQuery = {
  key: string; // clé stable (traductions, React key), indépendante du nom réellement retourné par l'API
  query: string;
  // Nom usuel à afficher à la place de `object_name` (ex: "Hubble" plutôt que "HST"), identique dans
  // les 3 langues (nom propre) — pas la peine de passer par l'i18n pour ça. Facultatif : son absence
  // retombe sur `object_name` tel que renvoyé par le catalogue (voir SatellitesScreen).
  displayName?: string;
};

export const FEATURED_STATIONS: FeaturedSatelliteQuery[] = [
  { key: "iss", query: "ISS (ZARYA)" },
  { key: "tiangong", query: "CSS (TIANHE)" },
];

export const FEATURED_SATELLITES: FeaturedSatelliteQuery[] = [
  { key: "hubble", query: "HST", displayName: "Hubble" },
  { key: "bluewalker-3", query: "BLUEWALKER-3", displayName: "BlueWalker 3" },
  { key: "chandra", query: "CXO", displayName: "Chandra" },
  { key: "landsat-9", query: "LANDSAT 9", displayName: "Landsat 9" },
];
