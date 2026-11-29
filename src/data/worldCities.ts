// Liste statique de grandes villes, pour une recherche instantanée (pas d'appel réseau) de
// suggestions pendant la saisie — portée de astroshare-public-tools/src/data/cities.ts. Coordonnées
// approximatives, population en millions (sert uniquement à prioriser l'affichage/le tri des
// suggestions). Récupérée depuis l'outil Éclipses (`eclipseCities.ts`), où elle avait été ajoutée
// pour la fonctionnalité "villes suivies" puis jamais branchée après le retrait de cette dernière
// (voir docs/agents-reference.md §2 "Éclipses") — réutilisée ici pour l'outil Horloges.
export type WorldCity = {
  name: string;
  latitude: number;
  longitude: number;
  population: number;
};

export const WORLD_CITIES: WorldCity[] = [
  // France (couverture dense, public principalement francophone)
  { name: "Paris", latitude: 48.8566, longitude: 2.3522, population: 11.1 },
  { name: "Marseille", latitude: 43.2965, longitude: 5.3698, population: 1.9 },
  { name: "Lyon", latitude: 45.764, longitude: 4.8357, population: 1.7 },
  { name: "Toulouse", latitude: 43.6047, longitude: 1.4442, population: 1.4 },
  { name: "Nice", latitude: 43.7102, longitude: 7.262, population: 1.0 },
  { name: "Nantes", latitude: 47.2184, longitude: -1.5536, population: 0.96 },
  { name: "Strasbourg", latitude: 48.5734, longitude: 7.7521, population: 0.85 },
  { name: "Montpellier", latitude: 43.6108, longitude: 3.8767, population: 0.83 },
  { name: "Bordeaux", latitude: 44.8378, longitude: -0.5792, population: 0.99 },
  { name: "Lille", latitude: 50.6292, longitude: 3.0573, population: 1.2 },
  { name: "Rennes", latitude: 48.1173, longitude: -1.6778, population: 0.75 },
  { name: "Reims", latitude: 49.2583, longitude: 4.0317, population: 0.32 },
  { name: "Toulon", latitude: 43.1242, longitude: 5.928, population: 0.62 },
  { name: "Grenoble", latitude: 45.1885, longitude: 5.7245, population: 0.68 },
  { name: "Dijon", latitude: 47.322, longitude: 5.0415, population: 0.39 },
  { name: "Nîmes", latitude: 43.8367, longitude: 4.3601, population: 0.25 },
  { name: "Clermont-Ferrand", latitude: 45.7772, longitude: 3.087, population: 0.28 },
  { name: "Le Havre", latitude: 49.4944, longitude: 0.1079, population: 0.17 },
  { name: "Metz", latitude: 49.1193, longitude: 6.1757, population: 0.12 },
  { name: "Ajaccio", latitude: 41.9192, longitude: 8.7386, population: 0.07 },

  // Europe
  { name: "Londres", latitude: 51.5074, longitude: -0.1278, population: 9.5 },
  { name: "Manchester", latitude: 53.4808, longitude: -2.2426, population: 2.8 },
  { name: "Édimbourg", latitude: 55.9533, longitude: -3.1883, population: 0.54 },
  { name: "Madrid", latitude: 40.4168, longitude: -3.7038, population: 6.7 },
  { name: "Barcelone", latitude: 41.3851, longitude: 2.1734, population: 5.6 },
  { name: "Valence", latitude: 39.4699, longitude: -0.3763, population: 1.6 },
  { name: "Séville", latitude: 37.3891, longitude: -5.9845, population: 1.9 },
  { name: "Bilbao", latitude: 43.263, longitude: -2.935, population: 0.9 },
  { name: "Lisbonne", latitude: 38.7223, longitude: -9.1393, population: 2.9 },
  { name: "Porto", latitude: 41.1579, longitude: -8.6291, population: 1.3 },
  { name: "Rome", latitude: 41.9028, longitude: 12.4964, population: 4.3 },
  { name: "Milan", latitude: 45.4642, longitude: 9.19, population: 3.2 },
  { name: "Naples", latitude: 40.8518, longitude: 14.2681, population: 3.0 },
  { name: "Turin", latitude: 45.0703, longitude: 7.6869, population: 1.7 },
  { name: "Venise", latitude: 45.4408, longitude: 12.3155, population: 0.26 },
  { name: "Florence", latitude: 43.7696, longitude: 11.2558, population: 0.7 },
  { name: "Palerme", latitude: 38.1157, longitude: 13.3615, population: 1.2 },
  { name: "Berlin", latitude: 52.52, longitude: 13.405, population: 3.7 },
  { name: "Munich", latitude: 48.1351, longitude: 11.582, population: 1.5 },
  { name: "Hambourg", latitude: 53.5511, longitude: 9.9937, population: 1.8 },
  { name: "Francfort", latitude: 50.1109, longitude: 8.6821, population: 0.75 },
  { name: "Cologne", latitude: 50.9375, longitude: 6.9603, population: 1.1 },
  { name: "Stuttgart", latitude: 48.7758, longitude: 9.1829, population: 0.63 },
  { name: "Amsterdam", latitude: 52.3676, longitude: 4.9041, population: 2.5 },
  { name: "Rotterdam", latitude: 51.9225, longitude: 4.4792, population: 1.3 },
  { name: "Bruxelles", latitude: 50.8503, longitude: 4.3517, population: 2.1 },
  { name: "Anvers", latitude: 51.2194, longitude: 4.4025, population: 1.2 },
  { name: "Luxembourg", latitude: 49.6116, longitude: 6.1319, population: 0.13 },
  { name: "Zurich", latitude: 47.3769, longitude: 8.5417, population: 1.4 },
  { name: "Genève", latitude: 46.2044, longitude: 6.1432, population: 1.3 },
  { name: "Berne", latitude: 46.948, longitude: 7.4474, population: 0.44 },
  { name: "Vienne", latitude: 48.2082, longitude: 16.3738, population: 1.9 },
  { name: "Salzbourg", latitude: 47.8095, longitude: 13.055, population: 0.16 },
  { name: "Prague", latitude: 50.0755, longitude: 14.4378, population: 1.3 },
  { name: "Brno", latitude: 49.1951, longitude: 16.6068, population: 0.38 },
  { name: "Varsovie", latitude: 52.2297, longitude: 21.0122, population: 1.8 },
  { name: "Cracovie", latitude: 50.0647, longitude: 19.945, population: 0.78 },
  { name: "Budapest", latitude: 47.4979, longitude: 19.0402, population: 1.7 },
  { name: "Bucarest", latitude: 44.4268, longitude: 26.1025, population: 1.8 },
  { name: "Sofia", latitude: 42.6977, longitude: 23.3219, population: 1.2 },
  { name: "Belgrade", latitude: 44.7866, longitude: 20.4489, population: 1.4 },
  { name: "Zagreb", latitude: 45.815, longitude: 15.9819, population: 0.8 },
  { name: "Athènes", latitude: 37.9838, longitude: 23.7275, population: 3.2 },
  { name: "Thessalonique", latitude: 40.6401, longitude: 22.9444, population: 0.79 },
  { name: "Dublin", latitude: 53.3498, longitude: -6.2603, population: 1.4 },
  { name: "Copenhague", latitude: 55.6761, longitude: 12.5683, population: 1.3 },
  { name: "Stockholm", latitude: 59.3293, longitude: 18.0686, population: 1.6 },
  { name: "Göteborg", latitude: 57.7089, longitude: 11.9746, population: 0.58 },
  { name: "Oslo", latitude: 59.9139, longitude: 10.7522, population: 1.0 },
  { name: "Helsinki", latitude: 60.1699, longitude: 24.9384, population: 1.3 },
  { name: "Reykjavik", latitude: 64.1466, longitude: -21.9426, population: 0.13 },
  { name: "Moscou", latitude: 55.7558, longitude: 37.6173, population: 12.5 },
  { name: "Saint-Pétersbourg", latitude: 59.9311, longitude: 30.3609, population: 5.4 },
  { name: "Kiev", latitude: 50.4501, longitude: 30.5234, population: 2.9 },
  { name: "Istanbul", latitude: 41.0082, longitude: 28.9784, population: 15.5 },
  { name: "Ankara", latitude: 39.9334, longitude: 32.8597, population: 5.7 },

  // Afrique
  { name: "Le Caire", latitude: 30.0444, longitude: 31.2357, population: 20.9 },
  { name: "Alexandrie", latitude: 31.2001, longitude: 29.9187, population: 5.2 },
  { name: "Alger", latitude: 36.7538, longitude: 3.0588, population: 2.7 },
  { name: "Oran", latitude: 35.6969, longitude: -0.6331, population: 0.85 },
  { name: "Casablanca", latitude: 33.5731, longitude: -7.5898, population: 3.7 },
  { name: "Rabat", latitude: 34.0209, longitude: -6.8416, population: 1.9 },
  { name: "Marrakech", latitude: 31.6295, longitude: -7.9811, population: 0.93 },
  { name: "Tunis", latitude: 36.8065, longitude: 10.1815, population: 2.3 },
  { name: "Tripoli", latitude: 32.8872, longitude: 13.1913, population: 1.1 },
  { name: "Dakar", latitude: 14.7167, longitude: -17.4677, population: 3.1 },
  { name: "Abidjan", latitude: 5.36, longitude: -4.0083, population: 5.6 },
  { name: "Accra", latitude: 5.6037, longitude: -0.187, population: 2.6 },
  { name: "Lagos", latitude: 6.5244, longitude: 3.3792, population: 15.4 },
  { name: "Abuja", latitude: 9.0765, longitude: 7.3986, population: 3.6 },
  { name: "Kinshasa", latitude: -4.4419, longitude: 15.2663, population: 15.6 },
  { name: "Nairobi", latitude: -1.2921, longitude: 36.8219, population: 4.7 },
  { name: "Addis-Abeba", latitude: 9.03, longitude: 38.74, population: 5.2 },
  { name: "Khartoum", latitude: 15.5007, longitude: 32.5599, population: 5.3 },
  { name: "Johannesburg", latitude: -26.2041, longitude: 28.0473, population: 5.9 },
  { name: "Le Cap", latitude: -33.9249, longitude: 18.4241, population: 4.6 },
  { name: "Antananarivo", latitude: -18.8792, longitude: 47.5079, population: 1.4 },
  { name: "Saint-Denis (Réunion)", latitude: -20.8823, longitude: 55.4504, population: 0.15 },

  // Amérique du Nord
  { name: "New York", latitude: 40.7128, longitude: -74.006, population: 8.4 },
  { name: "Washington", latitude: 38.9072, longitude: -77.0369, population: 0.7 },
  { name: "Boston", latitude: 42.3601, longitude: -71.0589, population: 0.69 },
  { name: "Chicago", latitude: 41.8781, longitude: -87.6298, population: 2.7 },
  { name: "Miami", latitude: 25.7617, longitude: -80.1918, population: 0.47 },
  { name: "Atlanta", latitude: 33.749, longitude: -84.388, population: 0.5 },
  { name: "Houston", latitude: 29.7604, longitude: -95.3698, population: 2.3 },
  { name: "Dallas", latitude: 32.7767, longitude: -96.797, population: 1.3 },
  { name: "Denver", latitude: 39.7392, longitude: -104.9903, population: 0.72 },
  { name: "Phoenix", latitude: 33.4484, longitude: -112.074, population: 1.7 },
  { name: "Los Angeles", latitude: 34.0522, longitude: -118.2437, population: 3.9 },
  { name: "San Francisco", latitude: 37.7749, longitude: -122.4194, population: 0.87 },
  { name: "Seattle", latitude: 47.6062, longitude: -122.3321, population: 0.75 },
  { name: "Mexico", latitude: 19.4326, longitude: -99.1332, population: 9.2 },
  { name: "Guadalajara", latitude: 20.6597, longitude: -103.3496, population: 1.5 },
  { name: "Monterrey", latitude: 25.6866, longitude: -100.3161, population: 1.1 },
  { name: "Toronto", latitude: 43.6532, longitude: -79.3832, population: 2.9 },
  { name: "Montréal", latitude: 45.5019, longitude: -73.5674, population: 1.8 },
  { name: "Vancouver", latitude: 49.2827, longitude: -123.1207, population: 0.68 },
  { name: "Québec", latitude: 46.8139, longitude: -71.208, population: 0.55 },

  // Amérique centrale & Caraïbes
  { name: "La Havane", latitude: 23.1136, longitude: -82.3666, population: 2.1 },
  { name: "Saint-Domingue", latitude: 18.4861, longitude: -69.9312, population: 1.0 },
  { name: "Fort-de-France", latitude: 14.6161, longitude: -61.0588, population: 0.09 },
  { name: "Pointe-à-Pitre", latitude: 16.2415, longitude: -61.5328, population: 0.02 },
  { name: "Panama", latitude: 8.9824, longitude: -79.5199, population: 0.88 },

  // Amérique du Sud
  { name: "Bogota", latitude: 4.711, longitude: -74.0721, population: 7.4 },
  { name: "Medellin", latitude: 6.2442, longitude: -75.5812, population: 2.5 },
  { name: "Caracas", latitude: 10.4806, longitude: -66.9036, population: 2.9 },
  { name: "Quito", latitude: -0.1807, longitude: -78.4678, population: 1.8 },
  { name: "Lima", latitude: -12.0464, longitude: -77.0428, population: 10.1 },
  { name: "La Paz", latitude: -16.5, longitude: -68.15, population: 0.82 },
  { name: "Sao Paulo", latitude: -23.5505, longitude: -46.6333, population: 12.3 },
  { name: "Rio de Janeiro", latitude: -22.9068, longitude: -43.1729, population: 6.7 },
  { name: "Brasilia", latitude: -15.8267, longitude: -47.9218, population: 3.1 },
  { name: "Salvador", latitude: -12.9777, longitude: -38.5016, population: 2.9 },
  { name: "Cayenne", latitude: 4.9224, longitude: -52.3135, population: 0.06 },
  { name: "Asuncion", latitude: -25.2637, longitude: -57.5759, population: 0.52 },
  { name: "Montevideo", latitude: -34.9011, longitude: -56.1645, population: 1.3 },
  { name: "Buenos Aires", latitude: -34.6037, longitude: -58.3816, population: 3.1 },
  { name: "Cordoba (Argentine)", latitude: -31.4201, longitude: -64.1888, population: 1.4 },
  { name: "Santiago", latitude: -33.4489, longitude: -70.6693, population: 6.3 },

  // Moyen-Orient
  { name: "Dubai", latitude: 25.2048, longitude: 55.2708, population: 3.3 },
  { name: "Abou Dabi", latitude: 24.4539, longitude: 54.3773, population: 1.5 },
  { name: "Riyad", latitude: 24.7136, longitude: 46.6753, population: 7.6 },
  { name: "Djeddah", latitude: 21.4858, longitude: 39.1925, population: 4.7 },
  { name: "Doha", latitude: 25.2854, longitude: 51.531, population: 1.2 },
  { name: "Koweït", latitude: 29.3759, longitude: 47.9774, population: 3.1 },
  { name: "Bagdad", latitude: 33.3152, longitude: 44.3661, population: 7.1 },
  { name: "Beyrouth", latitude: 33.8938, longitude: 35.5018, population: 2.4 },
  { name: "Damas", latitude: 33.5138, longitude: 36.2765, population: 2.5 },
  { name: "Amman", latitude: 31.9454, longitude: 35.9284, population: 4.0 },
  { name: "Jérusalem", latitude: 31.7683, longitude: 35.2137, population: 0.94 },
  { name: "Tel Aviv", latitude: 32.0853, longitude: 34.7818, population: 0.46 },
  { name: "Téhéran", latitude: 35.6892, longitude: 51.389, population: 9.1 },
  { name: "Ispahan", latitude: 32.6546, longitude: 51.668, population: 2.2 },

  // Asie du Sud
  { name: "New Delhi", latitude: 28.6139, longitude: 77.209, population: 32.9 },
  { name: "Mumbai", latitude: 19.076, longitude: 72.8777, population: 20.4 },
  { name: "Bangalore", latitude: 12.9716, longitude: 77.5946, population: 12.3 },
  { name: "Kolkata", latitude: 22.5726, longitude: 88.3639, population: 14.9 },
  { name: "Chennai", latitude: 13.0827, longitude: 80.2707, population: 10.9 },
  { name: "Karachi", latitude: 24.8607, longitude: 67.0011, population: 16.1 },
  { name: "Lahore", latitude: 31.5497, longitude: 74.3436, population: 13.1 },
  { name: "Islamabad", latitude: 33.6844, longitude: 73.0479, population: 1.1 },
  { name: "Dacca", latitude: 23.8103, longitude: 90.4125, population: 22.5 },
  { name: "Colombo", latitude: 6.9271, longitude: 79.8612, population: 0.75 },
  { name: "Katmandou", latitude: 27.7172, longitude: 85.324, population: 1.5 },

  // Asie de l'Est / Sud-Est
  { name: "Pékin", latitude: 39.9042, longitude: 116.4074, population: 21.5 },
  { name: "Shanghai", latitude: 31.2304, longitude: 121.4737, population: 24.9 },
  { name: "Canton", latitude: 23.1291, longitude: 113.2644, population: 15.3 },
  { name: "Shenzhen", latitude: 22.5431, longitude: 114.0579, population: 17.6 },
  { name: "Chengdu", latitude: 30.5728, longitude: 104.0668, population: 16.3 },
  { name: "Xi'an", latitude: 34.3416, longitude: 108.9398, population: 12.9 },
  { name: "Hong Kong", latitude: 22.3193, longitude: 114.1694, population: 7.5 },
  { name: "Taipei", latitude: 25.033, longitude: 121.5654, population: 2.6 },
  { name: "Tokyo", latitude: 35.6762, longitude: 139.6503, population: 37.4 },
  { name: "Osaka", latitude: 34.6937, longitude: 135.5023, population: 19.2 },
  { name: "Nagoya", latitude: 35.1815, longitude: 136.9066, population: 9.5 },
  { name: "Sapporo", latitude: 43.0618, longitude: 141.3545, population: 1.9 },
  { name: "Séoul", latitude: 37.5665, longitude: 126.978, population: 9.9 },
  { name: "Busan", latitude: 35.1796, longitude: 129.0756, population: 3.4 },
  { name: "Pyongyang", latitude: 39.0392, longitude: 125.7625, population: 3.0 },
  { name: "Oulan-Bator", latitude: 47.8864, longitude: 106.9057, population: 1.6 },
  { name: "Hanoï", latitude: 21.0278, longitude: 105.8342, population: 5.3 },
  { name: "Hô Chi Minh-Ville", latitude: 10.8231, longitude: 106.6297, population: 9.3 },
  { name: "Phnom Penh", latitude: 11.5564, longitude: 104.9282, population: 2.3 },
  { name: "Vientiane", latitude: 17.9757, longitude: 102.6331, population: 0.95 },
  { name: "Bangkok", latitude: 13.7563, longitude: 100.5018, population: 10.5 },
  { name: "Kuala Lumpur", latitude: 3.139, longitude: 101.6869, population: 8.0 },
  { name: "Singapour", latitude: 1.3521, longitude: 103.8198, population: 5.7 },
  { name: "Jakarta", latitude: -6.2088, longitude: 106.8456, population: 10.6 },
  { name: "Bali (Denpasar)", latitude: -8.65, longitude: 115.2167, population: 0.9 },
  { name: "Manille", latitude: 14.5995, longitude: 120.9842, population: 13.9 },

  // Océanie
  { name: "Sydney", latitude: -33.8688, longitude: 151.2093, population: 5.3 },
  { name: "Melbourne", latitude: -37.8136, longitude: 144.9631, population: 5.1 },
  { name: "Brisbane", latitude: -27.4698, longitude: 153.0251, population: 2.5 },
  { name: "Perth", latitude: -31.9505, longitude: 115.8605, population: 2.1 },
  { name: "Canberra", latitude: -35.2809, longitude: 149.13, population: 0.46 },
  { name: "Auckland", latitude: -36.8485, longitude: 174.7633, population: 1.7 },
  { name: "Wellington", latitude: -41.2865, longitude: 174.7762, population: 0.42 },
  { name: "Nouméa", latitude: -22.2758, longitude: 166.458, population: 0.19 },
  { name: "Papeete", latitude: -17.5516, longitude: -149.5585, population: 0.13 },
];

// Fond diacritique minimal (pas de dépendance à String.prototype.normalize, non garanti sur Hermes
// sans données ICU) : suffisant pour les caractères latins accentués de cette liste (fr/es/etc.).
const DIACRITICS_MAP: Record<string, string> = {
  à: "a", â: "a", ä: "a", á: "a",
  é: "e", è: "e", ê: "e", ë: "e",
  î: "i", ï: "i", í: "i",
  ô: "o", ö: "o", ó: "o",
  ù: "u", û: "u", ü: "u", ú: "u",
  ç: "c", ñ: "n",
};

const foldDiacritics = (value: string): string =>
  value.toLowerCase().replace(/[àâäáéèêëîïíôöóùûüúçñ]/g, (char) => DIACRITICS_MAP[char] ?? char);

// Recherche instantanée (pas d'appel réseau) pour les suggestions pendant la saisie — ne remplace
// pas la recherche libre par nom (plus large, via l'API de géocodage), qui reste le filet de secours
// pour toute ville absente de cette liste forcément incomplète.
export const searchWorldCities = (query: string, limit = 6): WorldCity[] => {
  const normalizedQuery = foldDiacritics(query.trim());
  if (normalizedQuery.length < 2) return [];

  return WORLD_CITIES
    .filter((city) => foldDiacritics(city.name).includes(normalizedQuery))
    .sort((a, b) => b.population - a.population)
    .slice(0, limit);
};
