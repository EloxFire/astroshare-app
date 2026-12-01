import * as THREE from "three";
import { loadBundledTextureAsync } from "./loadBundledTextureAsync";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";

// Porté depuis `main` (src/helpers/planetarium/utils/BitmapText.ts), inchangé : c'est tout le point
// de ce fichier — sur `main`, le texte du planétarium (grilles, constellations, boussole) est rendu
// comme de vrais THREE.Mesh dans la scène (texture d'atlas de police pré-générée), PAS comme des
// <Text> React Native superposés. Un <Text> RN qui suit la caméra exige un `setState` (donc un
// rendu React) à chaque frame où sa position change ; des dizaines de ces <Text> en même temps
// (grilles + constellations) saturent le thread JS pendant un pan/pinch et saccadent — alors qu'un
// THREE.Mesh billboardé ne coûte qu'une écriture de quaternion/position par frame, sur le même
// thread JS mais SANS passer par la réconciliation React (voir retour utilisateur : le rendu de
// `main` était fluide, celui à base de <Text> ne l'était pas).
// Échelle à appliquer à un mesh de texte bitmap pour qu'il garde une taille APPARENTE (à l'écran)
// constante quel que soit le zoom caméra (= le FOV courant, la caméra ne se déplace jamais ici, voir
// CameraController) — sans ça, un nom d'objet grossit énormément en zoomant (retour utilisateur,
// repéré sur les étiquettes de DSO qui n'appliquaient pas encore cette échelle). Dérivation : la
// taille à l'écran d'un billboard de demi-hauteur monde `h` à distance `d` vaut (h/d)/tan(fov/2) × une
// constante d'écran — en posant `h ∝ tan(fov/2)` (ce que fait cette fonction), le `tan(fov/2)` au
// dénominateur s'annule avec celui du scale, et la taille à l'écran ne dépend plus du FOV du tout.
// `refFov` par défaut = `PLANETARIUM_CONFIG.referenceFovDeg`, LE MÊME partout (c'est ce qui fixe le
// point "taille 1:1" de chaque étiquette) — ne le change pas au cas par cas, voir planetariumConfig.ts.
export function fovLabelScale(camera: THREE.PerspectiveCamera, refFov: number = PLANETARIUM_CONFIG.referenceFovDeg): number {
  return Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) / Math.tan(THREE.MathUtils.degToRad(refFov * 0.5));
}

// Comme `fovLabelScale`, mais borné par `minScale`/`maxScale` (voir `LabelTypeConfig` dans
// planetariumConfig.ts — "taille min/max de police", retour utilisateur) : sans borne, un texte peut
// devenir illisible très dézoomé ou disproportionné très zoomé, même avec la compensation de zoom.
export function configuredLabelScale(camera: THREE.PerspectiveCamera, config: { minScale: number; maxScale: number }): number {
  const raw = fovLabelScale(camera);
  return Math.min(config.maxScale, Math.max(config.minScale, raw));
}

type CharMetrics = {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  width: number;
  height: number;
  advance: number;
  // Décalage du HAUT du glyphe par rapport à la ligne de base, haut = positif (ex: ~45 pour une
  // majuscule, ~33 pour une minuscule sans hampe ni jambage) — généré par
  // scripts/generate-planetarium-font-atlas.py à partir de la vraie bbox de chaque glyphe (PIL,
  // ancre "ls" = left-baseline). Remplace l'ancienne détection de jambage par liste de lettres
  // codées en dur (un 'g'/'y'/'Q' a simplement un `top` plus petit que sa `height`, ce qui place
  // naturellement le bas de son tracé sous la ligne de base, pour N'IMPORTE QUEL glyphe/police).
  top: number;
};
export type FontMetrics = {
  atlas: { width: number; height: number; fontSize: number };
  chars: Record<string, CharMetrics>;
};
export type BitmapFont = { texture: THREE.Texture; metrics: FontMetrics };

let _atlasPromise: Promise<BitmapFont> | null = null;

// Atlas ASCII uniquement (pas d'accents, pas de °, voir font-metrics.json) : ne sert donc qu'aux
// textes qui n'en ont pas besoin (abréviations de constellation IAU, points cardinaux, coordonnées
// de grille en degrés/heures signés) — les noms Soleil/Lune/planètes, traduits et potentiellement
// accentués (ex: "Vénus"), restent sur l'overlay React Native (voir ExploreScreen).
export function loadBitmapFont(): Promise<BitmapFont> {
  if (_atlasPromise) return _atlasPromise;
  _atlasPromise = (async () => {
    const metrics: FontMetrics = require("../../../../assets/data/font-metrics.json");

    const texture = await loadBundledTextureAsync(require("../../../../assets/images/textures/font-atlas.png"));
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    return { texture, metrics };
  })();
  return _atlasPromise;
}

export type BitmapTextOptions = {
  color?: THREE.ColorRepresentation;
  opacity?: number;
  pixelScale?: number;
  // Largeur maximale du texte entier, en unités monde à l'échelle 1 (avant fovLabelScale) — si le
  // texte mesuré à `pixelScale` dépasserait cette largeur (ex: un long nom de DSO comme "Nébuleuse
  // Amérique du Nord"), `pixelScale` est réduit UNIFORMÉMENT pour tenir dans ce plafond, plutôt que
  // de laisser le mesh grossir proportionnellement au nombre de caractères (retour utilisateur :
  // gérer la taille MAX des noms affichés). Un nom court garde son `pixelScale` d'origine tel quel.
  maxWorldWidth?: number;
};

// Repli diacritique CASSE PRÉSERVÉE (contrairement à `foldDiacritics` de `data/worldCities.ts`, qui
// baisse la casse pour la recherche) : l'atlas n'a que des lettres ASCII (voir font-metrics.json),
// donc un nom traduit accentué ("Vénus") perdrait silencieusement son accent (caractère non reconnu,
// juste sauté — voir `getMetrics` plus bas) — mieux vaut l'approcher ("Venus") que l'amputer. Même
// principe que `worldCities.ts` (pas de `String.prototype.normalize`, support ICU incomplet sur
// Hermes), étendu aux majuscules et aux ligatures œ/æ.
const ASCII_FOLD_MAP: Record<string, string> = {
  à: "a", â: "a", ä: "a", á: "a", À: "A", Â: "A", Ä: "A", Á: "A",
  é: "e", è: "e", ê: "e", ë: "e", É: "E", È: "E", Ê: "E", Ë: "E",
  î: "i", ï: "i", í: "i", Î: "I", Ï: "I", Í: "I",
  ô: "o", ö: "o", ó: "o", Ô: "O", Ö: "O", Ó: "O",
  ù: "u", û: "u", ü: "u", ú: "u", Ù: "U", Û: "U", Ü: "U", Ú: "U",
  ç: "c", Ç: "C", ñ: "n", Ñ: "N",
  œ: "oe", Œ: "OE", æ: "ae", Æ: "AE",
};
const ASCII_FOLD_PATTERN = new RegExp(`[${Object.keys(ASCII_FOLD_MAP).join("")}]`, "g");

// Tout texte traduit/catalogue (noms du système solaire, désignations de DSO) doit passer par ici
// avant `buildTextMesh` — jamais le texte ASCII déjà sûr (abréviations de constellation, lettres de
// boussole, coordonnées), qui n'en a pas besoin.
export const foldToAsciiForBitmapFont = (text: string): string => text.replace(ASCII_FOLD_PATTERN, (char) => ASCII_FOLD_MAP[char] ?? char);

/**
 * Build a THREE.Mesh that renders `text` using the pre-generated bitmap font atlas.
 *
 * The mesh origin is the horizontal center / vertical center of the text.
 * Scale it like a sprite: set .scale and call .lookAt(camera.position) each frame.
 *
 * pixelScale maps atlas pixels → Three.js world units. Default: 0.002
 * (so a 48-px-tall font renders as 0.096 world units tall at scale 1).
 */
// ── Typographic constants for this atlas ─────────────────────────────────────
// Hauteur de capitale (glyphe "H") de la police ZTNature au `fontSize` utilisé par le script de
// génération — sert uniquement à centrer verticalement le bloc de texte (voir plus bas), pas au
// positionnement de chaque glyphe (celui-ci vient de son propre `top`, voir CharMetrics).
const CAP_HEIGHT = 45;

// Largeur totale (unités monde) que `text` occuperait à `pixelScale`, SANS construire de géométrie —
// exposée pour décider AVANT de construire un mesh (ex: un nom de DSO trop long bascule sur sa
// désignation courte, voir layers/DsoOutlineLayer.ts) plutôt qu'après coup. `buildTextMesh` l'utilise
// aussi en interne pour sa passe 1 (mesure avant de centrer/plafonner, voir plus bas).
export function measureTextWidth(text: string, metrics: FontMetrics, pixelScale: number): number {
  const chars = metrics.chars;
  const spaceAdvance = chars[" "]?.advance ?? 35;
  let totalAdvance = 0;
  for (const ch of text) {
    const m = chars[ch];
    const validAdvance = m && isFinite(m.advance) ? m.advance : spaceAdvance;
    totalAdvance += validAdvance;
  }
  return totalAdvance * pixelScale;
}

export function buildTextMesh(text: string, texture: THREE.Texture, metrics: FontMetrics, options: BitmapTextOptions = {}): THREE.Mesh {
  const { color = 0xffffff, opacity = 0.85, pixelScale: requestedPixelScale = 0.002, maxWorldWidth } = options;

  // Shared material (created before early-return so both paths share the same mat)
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Guard: empty / invalid text → invisible mesh with valid bounding sphere.
  // This prevents "Computed radius is NaN" from an empty positions array.
  if (!text) {
    const g = new THREE.BufferGeometry();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
    return new THREE.Mesh(g, mat);
  }

  const chars = metrics.chars;
  // Fallback advance for characters not in the atlas (no visible quad, just spacing).
  const spaceAdvance = chars[" "]?.advance ?? 35;

  /**
   * Return the CharMetrics for `ch` only if it is explicitly in the atlas
   * and has fully finite dimensions. Unknown / malformed chars return null so
   * callers can skip them without emitting a quad.
   */
  const getMetrics = (ch: string) => {
    const m = chars[ch];
    if (!m) return null;
    if (!isFinite(m.width) || !isFinite(m.height) || !isFinite(m.advance)) return null;
    return m;
  };

  // ── Pass 1: measure total advance width for horizontal centering ──────────────
  // Only count chars that are actually in the atlas with valid metrics; unknown
  // chars use spaceAdvance so the centering still reflects the rendered width.
  let totalAdvance = 0;
  for (const ch of text) {
    const m = getMetrics(ch);
    totalAdvance += m ? m.advance : spaceAdvance;
  }

  // Plafond de largeur (voir BitmapTextOptions.maxWorldWidth) : réduit `pixelScale` UNIFORMÉMENT
  // pour tout le texte si besoin, plutôt que de laisser un nom long (ex: "Nébuleuse Amérique du
  // Nord") grossir linéairement avec son nombre de caractères. Un texte déjà sous le plafond garde
  // le `pixelScale` demandé tel quel (ce `min` ne RÉDUIT jamais en dessous de ce qui est demandé).
  const measuredWidth = totalAdvance * requestedPixelScale;
  const pixelScale = maxWorldWidth && measuredWidth > maxWorldWidth ? requestedPixelScale * (maxWorldWidth / measuredWidth) : requestedPixelScale;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let cursor = -totalAdvance * 0.5 * pixelScale;
  let vi = 0;

  // ── Pass 2: build baseline-aligned quads ─────────────────────────────────────
  // Chaque glyphe se positionne depuis son propre `top` (décalage haut↔ligne de base, voir
  // CharMetrics) : un 'g'/'y'/'Q' a un `top` plus petit que sa `height`, ce qui place naturellement
  // le bas de son tracé sous la ligne de base — aucun cas particulier par lettre nécessaire ici.
  const centerOffset = CAP_HEIGHT / 2; // centre verticalement le bloc sur la hauteur de capitale
  for (const ch of text) {
    const m = getMetrics(ch);

    // Unknown / bad-metric char: advance pen without emitting geometry.
    if (!m) {
      cursor += spaceAdvance * pixelScale;
      continue;
    }

    // Whitespace: advance pen without emitting geometry.
    // (Space sits at atlas origin u0=0,v0=0 and can bleed into adjacent data.)
    if (ch.trim() === "") {
      cursor += m.advance * pixelScale;
      continue;
    }

    const w = m.width * pixelScale;

    const x0 = cursor;
    const x1 = cursor + w;
    const y1 = (m.top - centerOffset) * pixelScale;
    const y0 = (m.top - m.height - centerOffset) * pixelScale;

    // Two triangles per character quad (mesh faces +Z)
    // eslint-disable-next-line prettier/prettier
    positions.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);

    // Atlas UVs: Three.js UV origin is bottom-left; atlas origin is top-left
    const { u0, v0, u1, v1 } = m;
    uvs.push(u0, 1 - v1, u1, 1 - v1, u1, 1 - v0, u0, 1 - v0);

    indices.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
    vi += 4;

    cursor += m.advance * pixelScale;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);

  // Guard: empty buffer OR any NaN/Infinity leaked in → set a safe zero sphere.
  // The isFinite scan is O(n) on a tiny array — negligible cost for correctness.
  const isSafe = positions.length > 0 && positions.every(isFinite);
  if (isSafe) {
    geom.computeBoundingSphere();
  } else {
    geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
  }

  return new THREE.Mesh(geom, mat);
}
