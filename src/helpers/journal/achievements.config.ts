// Liste des succès et leurs conditions. Un succès absent d'ici n'existe pas ; en ajouter un =
// une ligne ici + ses clés de traduction dans tools/journal/achievements.json (3 langues).
export type AchievementCondition =
  | { type: "messier"; target: number }
  | { type: "messierPhotographed"; target: number }
  | { type: "messierSketched"; target: number }
  | { type: "category"; category: string; target: number }
  | { type: "notes"; target: number }
  | { type: "magnitude"; target: number }
  | { type: "observed"; id: string };

export type AchievementCategory = "messier" | "exploration" | "solarSystem" | "challenges";

export type Achievement = {
  id: string;
  category: AchievementCategory;
  titleKey: string;
  descriptionKey?: string;
  condition: AchievementCondition;
};

export const ACHIEVEMENTS: Achievement[] = [
  { id: "firstMessier", category: "messier", titleKey: "list.firstMessier.title", descriptionKey: "list.firstMessier.description", condition: { type: "messier", target: 1 } },
  { id: "tenMessier", category: "messier", titleKey: "list.tenMessier.title", descriptionKey: "list.tenMessier.description", condition: { type: "messier", target: 10 } },
  { id: "quarterCatalog", category: "messier", titleKey: "list.quarterCatalog.title", descriptionKey: "list.quarterCatalog.description", condition: { type: "messier", target: 28 } },
  { id: "marathoner", category: "messier", titleKey: "list.marathoner.title", descriptionKey: "list.marathoner.description", condition: { type: "messier", target: 110 } },
  { id: "firstPhoto", category: "messier", titleKey: "list.firstPhoto.title", descriptionKey: "list.firstPhoto.description", condition: { type: "messierPhotographed", target: 1 } },
  { id: "tenPhotos", category: "messier", titleKey: "list.tenPhotos.title", descriptionKey: "list.tenPhotos.description", condition: { type: "messierPhotographed", target: 10 } },
  { id: "sketchbook", category: "messier", titleKey: "list.sketchbook.title", descriptionKey: "list.sketchbook.description", condition: { type: "messierSketched", target: 1 } },

  { id: "galaxyHunter", category: "exploration", titleKey: "list.galaxyHunter.title", descriptionKey: "list.galaxyHunter.description", condition: { type: "category", category: "galaxy", target: 5 } },
  { id: "tenGalaxies", category: "exploration", titleKey: "list.tenGalaxies.title", descriptionKey: "list.tenGalaxies.description", condition: { type: "category", category: "galaxy", target: 10 } },
  { id: "nebulaDive", category: "exploration", titleKey: "list.nebulaDive.title", descriptionKey: "list.nebulaDive.description", condition: { type: "category", category: "nebula", target: 10 } },
  { id: "faithfulPen", category: "exploration", titleKey: "list.faithfulPen.title", descriptionKey: "list.faithfulPen.description", condition: { type: "notes", target: 10 } },

  { id: "sharpEye", category: "challenges", titleKey: "list.sharpEye.title", descriptionKey: "list.sharpEye.description", condition: { type: "magnitude", target: 10 } },
  { id: "skyLimit", category: "challenges", titleKey: "list.skyLimit.title", descriptionKey: "list.skyLimit.description", condition: { type: "magnitude", target: 12 } },
  { id: "rarePhoton", category: "challenges", titleKey: "list.rarePhoton.title", descriptionKey: "list.rarePhoton.description", condition: { type: "magnitude", target: 14 } },

  { id: "sun", category: "solarSystem", titleKey: "list.sun", condition: { type: "observed", id: "SS-SUN" } },
  { id: "moon", category: "solarSystem", titleKey: "list.moon", condition: { type: "observed", id: "SS-MOON" } },
  { id: "mercury", category: "solarSystem", titleKey: "list.mercury", condition: { type: "observed", id: "SS-MERCURY" } },
  { id: "venus", category: "solarSystem", titleKey: "list.venus", condition: { type: "observed", id: "SS-VENUS" } },
  { id: "mars", category: "solarSystem", titleKey: "list.mars", condition: { type: "observed", id: "SS-MARS" } },
  { id: "jupiter", category: "solarSystem", titleKey: "list.jupiter", condition: { type: "observed", id: "SS-JUPITER" } },
  { id: "saturn", category: "solarSystem", titleKey: "list.saturn", condition: { type: "observed", id: "SS-SATURN" } },
  { id: "uranus", category: "solarSystem", titleKey: "list.uranus", condition: { type: "observed", id: "SS-URANUS" } },
  { id: "neptune", category: "solarSystem", titleKey: "list.neptune", condition: { type: "observed", id: "SS-NEPTUNE" } },
];
