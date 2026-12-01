import type { ImageSourcePropType } from "react-native";

// Fichier de configuration : à éditer directement pour corriger/affiner quelle image illustre
// quel objet quand il n'a pas de vraie photo (content.images toujours vide côté API, voir
// ObjectDetailsScreen.styles.ts). Toute la logique de résolution vit dans categoryIllustration.ts,
// qui ne fait que lire les tables ci-dessous — rien d'autre à modifier pour changer une image.

// 1) Registre des images disponibles (assets/images/catalog-icons/). Ajoute une entrée ici avant de
// pouvoir la référencer dans les tables plus bas. La clé (ex: "galaxyPair") est juste un nom lisible,
// aucun rapport avec le nom du fichier.
//
// "other.png" n'est PAS référencé ici : le fichier existe mais est entièrement blanc (export raté
// côté design) — à ajouter une fois son contenu réel fourni, voir CATEGORY_TYPE_ILLUSTRATIONS.other.
const ILLUSTRATIONS = {
  galaxy: require("../../../assets/images/catalog-icons/galaxy.png"),
  galaxyPair: require("../../../assets/images/catalog-icons/galaxy-pair.png"),
  galaxyTriplet: require("../../../assets/images/catalog-icons/galaxy-triplet.png"),
  galaxyGroup: require("../../../assets/images/catalog-icons/galaxy-group.png"),
  openCluster: require("../../../assets/images/catalog-icons/open-cluster.png"),
  globularCluster: require("../../../assets/images/catalog-icons/globular-cluster.png"),
  asterism: require("../../../assets/images/catalog-icons/asterism.png"),
  nebula: require("../../../assets/images/catalog-icons/nebula.png"),
  nebulaPlanetary: require("../../../assets/images/catalog-icons/planetary-nebula.png"),
  nebulaCluster: require("../../../assets/images/catalog-icons/cluster-nebula.png"),
  star: require("../../../assets/images/catalog-icons/star.png"),
  doubleStar: require("../../../assets/images/catalog-icons/double-star.png"),
  sun: require("../../../assets/images/catalog-icons/sun.png"),
  planetEarth: require("../../../assets/images/catalog-icons/planet-earth.png"), // pas encore utilisé, voir plus bas
  planetMercury: require("../../../assets/images/catalog-icons/planet-mercury.png"),
  planetVenus: require("../../../assets/images/catalog-icons/planet-venus.png"),
  planetMars: require("../../../assets/images/catalog-icons/planet-mars.png"),
  planetJupiter: require("../../../assets/images/catalog-icons/planet-jupiter.png"),
  planetSaturn: require("../../../assets/images/catalog-icons/planet-saturn.png"),
  planetUranus: require("../../../assets/images/catalog-icons/planet-uranus.png"),
  planetNeptune: require("../../../assets/images/catalog-icons/planet-neptune.png"),
} as const satisfies Record<string, ImageSourcePropType>;

export type IllustrationKey = keyof typeof ILLUSTRATIONS;

export const getIllustrationSource = (key: IllustrationKey): ImageSourcePropType => ILLUSTRATIONS[key];

// 2) Couverture exhaustive de (category, type) telle que renvoyée par /v3/objects — vérifiée en
// direct avec l'utilisateur le 2026-12-01 (131 798 objets au catalogue, répartition complète
// communiquée). Une valeur `null` signifie "pas d'illustration dédiée pour l'instant" :
// categoryIllustration.ts retombe alors sur le pictogramme Lucide générique (getCatalogObjectIcon,
// categoryIcon.ts) plutôt que d'afficher une image qui ne correspond pas.
//
// Un type absent d'ici (nouveau type ajouté côté API plus tard) retombe aussi sur `null` — jamais
// d'erreur, voir categoryIllustration.ts.
export const CATEGORY_TYPE_ILLUSTRATIONS: Record<string, Record<string, IllustrationKey | null>> = {
  galaxy: {
    galaxy: "galaxy", // 10 521
    galaxy_pair: "galaxyPair", // 231
    galaxy_triplet: "galaxyTriplet", // 26
    galaxy_group: "galaxyGroup", // 13
  },

  cluster: {
    open_cluster: "openCluster", // 663
    globular_cluster: "globularCluster", // 208
    // Pas d'image dédiée "association stellaire" : asterism (points reliés par des traits) rend
    // mieux cette idée de groupement lâche qu'un simple nuage de points.
    stellar_association: "asterism", // 64
  },

  nebula: {
    planetary_nebula: "nebulaPlanetary", // 130
    cluster_nebula: "nebulaCluster", // 67 — ex. M42, M16 (amas + nébuleuse, image avec points)
    // Les 5 types restants n'ont pas d'image dédiée : repli sur le nébuleuse générique.
    nebula: "nebula", // 94 — type non précisé par la source
    hii_region: "nebula", // 83
    reflection_nebula: "nebula", // 38
    supernova_remnant: "nebula", // 11
    emission_nebula: "nebula", // 8
    dark_nebula: "nebula", // 2
  },

  star: {
    double_star: "doubleStar", // 1 — M40 (seul cas réel, kind "dso")
    star: "star", // 113 633
    variable_star: "star", // 5 992 — pas de glyphe "variable" dédié, le même sert pour les deux
  },

  other: {
    // "other.png" est blanc (voir plus haut) : repli pictogramme tant qu'il n'est pas remplacé.
    nova: null, // 3
    other: null, // 1
  },
};

// 3) Comètes/astéroïdes (kind "small_body") : 0 objet au catalogue à ce jour (ils arriveront avec
// provider "orbit", voir CatalogObjectEphemeris). Pas d'image dédiée pour l'instant : l'ancienne
// illustration "comète" a été réattribuée à planet-mercury.png (voir SOLAR_SYSTEM_ILLUSTRATIONS) et
// n'existe plus comme fichier séparé.
export const SMALL_BODY_TYPE_ILLUSTRATIONS: Record<string, IllustrationKey | null> = {
  comet: null,
};

// 4) Système solaire : category vaut toujours "solar_system", et type seulement "sun" | "moon" |
// "planet" (les 7 planètes incluses dans le même "planet") — pas assez précis pour choisir une
// image, d'où un mapping par id catalogue stable (ex: "SS-SATURN", inchangé quelle que soit la
// langue) plutôt que par type. `null` = pas d'illustration dédiée pour l'instant.
//
// ATTENTION : planet-mars.png est une sphère grise cratérisée (plutôt l'allure de Mercure/la Lune)
// et planet-mercury.png est rougeâtre (plutôt l'allure de Mars) — les deux fichiers semblent
// inversés par rapport à ce que leur nom suggère. Mappé ici au pied de la lettre (par nom de
// fichier) ; à corriger ci-dessous (une seule ligne chacune) si l'inversion est bien involontaire.
export const SOLAR_SYSTEM_ILLUSTRATIONS: Record<string, IllustrationKey | null> = {
  "SS-SUN": "sun",
  "SS-MOON": null,
  "SS-MERCURY": "planetMercury",
  "SS-VENUS": "planetVenus",
  "SS-MARS": "planetMars",
  "SS-JUPITER": "planetJupiter",
  "SS-SATURN": "planetSaturn",
  "SS-URANUS": "planetUranus",
  "SS-NEPTUNE": "planetNeptune",
};
