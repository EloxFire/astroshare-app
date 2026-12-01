import type { CatalogObjectCategory } from "../../types/catalog/CatalogObject";

// Un seul endroit pour tout ce qui est VISUEL dans le planétarium (tailles de police min/max par
// type d'objet, couleurs, épaisseurs de trait des constellations...) — retour utilisateur, pouvoir
// régler ça sans aller fouiller dans chaque fichier de calque. Chaque `layers/*.ts` lit ses valeurs
// ICI plutôt que de les redéfinir en constante locale.
//
// Épaisseur de trait (`lineWidth`) : exposée pour être complète, mais three.js documente que
// `LineBasicMaterial.linewidth` est IGNORÉ sur la plupart des plateformes (OpenGL ES/ANGLE, donc la
// quasi-totalité des mobiles) — la valeur est posée sur le matériau quand même (gratuit), elle peut
// simplement rester sans effet visible selon l'appareil. Pour une épaisseur garantie partout il
// faudrait des lignes en mesh (ruban de triangles), pas fait ici (change le type de géométrie).

export type LabelTypeConfig = {
  // Taille de base du texte (unités monde par pixel d'atlas) à REF_FOV — la "taille 1:1" avant tout
  // zoom. Plus grand = texte plus gros.
  pixelScale: number;
  // Bornes MIN/MAX de l'échelle appliquée par-dessus `pixelScale` pour compenser le zoom
  // (`fovLabelScale`, voir utils/BitmapText.ts) : sans elles, un texte devient illisible très dézoomé
  // (< minScale) ou peut dépasser une taille raisonnable très zoomé (> maxScale). 1 = ni agrandi ni
  // réduit par rapport à `pixelScale`.
  minScale: number;
  maxScale: number;
  // Largeur maximale du texte ENTIER (unités monde, à l'échelle 1) — un nom long (ex. "Nébuleuse
  // Amérique du Nord") voit son `pixelScale` réduit uniformément pour tenir dedans plutôt que de
  // grossir avec son nombre de caractères. `undefined` = pas de plafond.
  maxWorldWidth?: number;
  opacity: number;
  // Couleur fixe (hex 0xRRGGBB) — absente pour les DSO (couleur dynamique par catégorie, voir
  // `dso.categoryColors` ci-dessous) et la grille (une couleur par grille, voir `lines.eqGrid`/`azGrid`).
  color?: number;
};

export type LineTypeConfig = {
  color: number;
  opacity: number;
  lineWidth: number;
  // Présent seulement pour un tracé en tirets (voir THREE.LineDashedMaterial) — absent = trait plein.
  dash?: { dashSize: number; gapSize: number };
};

export const PLANETARIUM_CONFIG = {
  // FOV de référence partagé par TOUTES les étiquettes (voir fovLabelScale) : la taille "1:1" de
  // chaque `pixelScale` ci-dessous est définie À CE FOV. Ne change que si on realigne tout le système
  // d'échelle en même temps — pas une valeur à régler au cas par cas.
  referenceFovDeg: 75,

  labels: {
    constellationName: {
      pixelScale: 0.01,
      minScale: 0.5,
      maxScale: 1.5,
      maxWorldWidth: 0.4,
      opacity: 0.55,
      color: 0xaacbe8, // bleu pâle — se distingue des noms de DSO/système solaire
    } satisfies LabelTypeConfig,

    // Pas de `color` fixe : chaque nom de DSO reprend la couleur de sa catégorie (voir
    // `dso.categoryColors`), pour s'identifier visuellement au point qu'il annote.
    dsoName: {
      pixelScale: 0.01,
      minScale: 0.5,
      maxScale: 1.5,
      maxWorldWidth: 0.6,
      opacity: 0.85,
    } satisfies Omit<LabelTypeConfig, "color">,

    solarSystemName: {
      pixelScale: 0.004,
      minScale: 0.5,
      maxScale: 1.5,
      maxWorldWidth: 0.35,
      opacity: 0.9,
      color: 0xffe9b3, // blanc chaud — se distingue des constellations/DSO
    } satisfies LabelTypeConfig,

    gridCoordinate: {
      pixelScale: 0.00056,
      minScale: 0.5,
      maxScale: 1.5,
      opacity: 0.9,
      equatorialColor: 0x8fc1f0, // bleu clair — grille équatoriale
      azimuthalColor: 0xe3a868, // ambre — grille azimutale, comme Stellarium
    },

    // Pas d'échelle invariante au zoom (contrairement aux autres étiquettes) : la boussole garde une
    // taille monde fixe, comme sur `main` — pas de minScale/maxScale/maxWorldWidth ici.
    compass: {
      pixelScale: 0.0005,
      color: 0xff0000,
      opacity: 1,
    },
  },

  lines: {
    constellation: {
      color: 0xffffff,
      opacity: 0.3,
      lineWidth: 1,
    } satisfies LineTypeConfig,

    constellationBoundary: {
      color: 0xaa6644, // rouille, tireté — distinct du tracé plein blanc des constellations
      opacity: 0.45,
      lineWidth: 1,
      dash: { dashSize: 0.05, gapSize: 0.05 },
    } satisfies LineTypeConfig,

    equatorialGrid: {
      color: 0x4a90d9,
      opacity: 0.35,
      lineWidth: 1,
    } satisfies LineTypeConfig,

    azimuthalGrid: {
      color: 0xc8853f, // ambre, comme Stellarium
      opacity: 0.38,
      lineWidth: 1,
    } satisfies LineTypeConfig,

    // Pas de `color` fixe : chaque ellipse de DSO reprend la couleur de sa catégorie (voir
    // `dso.categoryColors`).
    dsoOutline: {
      opacity: 0.5,
      lineWidth: 1,
    } satisfies Omit<LineTypeConfig, "color">,
  },

  dso: {
    // Couleur ET taille de base du point, par catégorie (voir layers/DsoLayer.ts) — réutilisée par
    // l'ellipse/le nom des DSO brillants (voir layers/DsoOutlineLayer.ts) pour rester cohérent.
    categoryColors: {
      galaxy: { color: [0.92, 0.82, 0.55], baseSize: 7 }, // jaune-brun chaud
      nebula: { color: [0.88, 0.35, 0.5], baseSize: 7 }, // rose-rouge (émission)
      cluster: { color: [0.55, 0.85, 0.92], baseSize: 6 }, // cyan pâle
      star: { color: [0.85, 0.85, 0.85], baseSize: 4 },
      solar_system: { color: [0.85, 0.85, 0.85], baseSize: 4 },
      other: { color: [0.78, 0.78, 0.78], baseSize: 4 },
    } satisfies Record<CatalogObjectCategory | "other", { color: [number, number, number]; baseSize: number }>,

    // Seuils pour l'ellipse + nom (voir layers/DsoOutlineLayer.ts) : brillant (magnitude en dessous)
    // OU grand champ apparent (diamètre en degrés au-dessus), indépendamment l'un de l'autre.
    magnitudeThreshold: 4,
    fieldThresholdDeg: 1,
  },

  background: {
    // Luminosité maximale ("nuit noire") de la voie lactée — voir layers/BackgroundLayer.ts.
    nightBrightness: 0.05,
    // Le Soleil doit être sous `fadeStartSunAltDeg` pour que la voie lactée commence à apparaître,
    // pleinement visible une fois sous `fadeEndSunAltDeg` (plus négatif = ciel plus sombre).
    fadeStartSunAltDeg: -6,
    fadeEndSunAltDeg: -14,
  },
} as const;
