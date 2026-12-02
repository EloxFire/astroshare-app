import * as THREE from "three";
import { TextureLoader } from "expo-three";
import { raDecToVec3 } from "../utils/coordinates";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";
import { computeLimitingMagnitude } from "../utils/lod";
import { PLANETARIUM_CONFIG } from "../planetariumConfig";
import type { CatalogObjectImageSky, CatalogObjectSummary } from "../../../types/catalog/CatalogObject";

// Même rayon que le nuage de points DSO (DsoLayer.ts) et ses ellipses (DsoOutlineLayer.ts) : une
// image calée doit remplacer le MÊME point, pas flotter à une autre distance.
const RADIUS = 10;

// Champ (le plus grand des deux côtés) au-delà duquel on subdivise le quad plutôt que de le laisser
// plat : un DSO calé dépasse rarement quelques degrés, mais un quad plat tranche visiblement la
// courbure de la sphère céleste passé ce seuil (voir le commentaire de CatalogObjectImageSky.corners
// dans CatalogObject.ts — spec API "ne pas interpoler en RA/Dec, subdiviser au-delà de 2°").
const SUBDIVISION_THRESHOLD_DEG = 2;
const SUBDIVISIONS = 8; // segments par côté au-delà du seuil → grille de 9×9 sommets

// Cache par URL (pas par module id comme loadBundledTextureAsync.ts, ces images sont distantes) :
// un remount de l'écran (retour de focus, voir ExploreScreen) réutilise directement la texture déjà
// décodée plutôt que de retélécharger. Comme pour l'atlas de police (voir le commentaire de
// disposeLabelGroup dans SceneShutdown.ts), ces textures ne sont JAMAIS disposées : elles restent en
// cache pour toute la durée de vie de l'app, seules les géométries/matériaux par montage le sont
// (voir disposeDsoImageLayer).
const textureCache = new Map<string, Promise<THREE.Texture>>();

const loadRemoteTextureAsync = (url: string): Promise<THREE.Texture> => {
  const cached = textureCache.get(url);
  if (cached) return cached;

  const promise = new Promise<THREE.Texture>((resolve, reject) => {
    new TextureLoader().load(url, resolve, undefined, reject);
  });
  textureCache.set(url, promise);
  return promise;
};

// Point intérieur au quad (u,v ∈ [0,1]), interpolé en espace CARTÉSIEN entre les 4 coins déjà
// convertis en vecteurs unitaires — jamais en RA/Dec brut : certaines images chevauchent RA 0°/360°
// (ex. NGC 7789) ou sont proches d'un pôle céleste, une interpolation RA/Dec y serait fausse (voir
// le commentaire de CatalogObjectImageSky.corners). (0,0) = coin haut-gauche (corners[0]), (1,0) =
// haut-droit (corners[1]), (1,1) = bas-droit (corners[2]), (0,1) = bas-gauche (corners[3]) — ce
// (u,v) place le SOMMET, il ne sert pas tel quel pour échantillonner la texture (voir uvs plus bas,
// v y est inversé pour corriger un flip vertical confirmé en direct).
const bilerpOnSphere = (corners: THREE.Vector3[], u: number, v: number): THREE.Vector3 => {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  return new THREE.Vector3()
    .addScaledVector(topLeft, (1 - u) * (1 - v))
    .addScaledVector(topRight, u * (1 - v))
    .addScaledVector(bottomRight, u * v)
    .addScaledVector(bottomLeft, (1 - u) * v)
    .normalize()
    .multiplyScalar(RADIUS);
};

// Quad (ou grille subdivisée au-delà de SUBDIVISION_THRESHOLD_DEG) calé sur le ciel via les 4 coins
// de `sky.corners`, dans cet ordre fixe (voir le commentaire de CatalogObjectImageSky dans
// CatalogObject.ts).
const buildImageGeometry = (sky: CatalogObjectImageSky): THREE.BufferGeometry => {
  const cornerVecs = sky.corners.map((corner) => raDecToVec3(corner.ra, corner.dec, 1).normalize());
  const needsSubdivision = Math.max(sky.fov.width_deg, sky.fov.height_deg) > SUBDIVISION_THRESHOLD_DEG;
  const segments = needsSubdivision ? SUBDIVISIONS : 1;
  const verticesPerSide = segments + 1;

  const positions = new Float32Array(verticesPerSide * verticesPerSide * 3);
  const uvs = new Float32Array(verticesPerSide * verticesPerSide * 2);

  for (let row = 0; row <= segments; row++) {
    const v = row / segments;
    for (let col = 0; col <= segments; col++) {
      const u = col / segments;
      const i = row * verticesPerSide + col;
      const point = bilerpOnSphere(cornerVecs, u, v);
      positions[i * 3] = point.x;
      positions[i * 3 + 1] = point.y;
      positions[i * 3 + 2] = point.z;
      uvs[i * 2] = u;
      // 1 - v, pas v : confirmé en direct sur un appareil, l'image sortait inversée de haut en bas
      // (le placement des sommets, lui, était déjà correct). expo-three charge la texture "verbatim"
      // (voir isDataTexture dans TextureLoader.ts) sans le flipY habituel de three.js pour un chemin
      // d'image classique — v=0 y correspond donc au BAS de l'image telle que décodée, pas au haut.
      // Seul l'échantillonnage de la texture est inversé ici (la position du sommet, elle, reste
      // celle du coin haut pour row=0) : on soigne le symptôme (image inversée) sans toucher au
      // placement (déjà correct, confirmé par le même retour).
      uvs[i * 2 + 1] = 1 - v;
    }
  }

  const indices: number[] = [];
  for (let row = 0; row < segments; row++) {
    for (let col = 0; col < segments; col++) {
      const topLeft = row * verticesPerSide + col;
      const topRight = topLeft + 1;
      const bottomLeft = topLeft + verticesPerSide;
      const bottomRight = bottomLeft + 1;
      indices.push(topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
};

// DSO réellement photographiés et calés sur le ciel (image.sky, voir CatalogObjectImage) : affiche
// la vraie photo à la place du point coloré générique de DsoLayer, pour ce sous-ensemble (quelques
// objets pour l'instant, ex. M42 — la quasi-totalité des ~2000 DSO du nuage n'en ont pas et gardent
// leur point tel quel, c'est strictement additif).
//
// Chargement async (réseau), JAMAIS attendu par SceneBuilder : la scène doit rester utilisable tout
// de suite avec les points, les photos "apparaissent" une à une par-dessus au fur et à mesure
// qu'elles finissent de charger plutôt que de retarder tout l'écran pour quelques images potentiellement
// lourdes. Le point correspondant du nuage DsoLayer n'est masqué (aSize/aBrightness à 0) qu'au moment
// précis où sa photo est effectivement posée dans la scène — jamais "ni point ni image" pendant le
// chargement, et le point reste affiché pour de bon si le chargement échoue (repli silencieux).
//
// `onPendingChange`, optionnel : désignations courtes (`primary`, ex: "M 42") des photos encore en
// vol (réseau), pour un petit indicateur de chargement discret dans ExploreScreen (retour
// utilisateur, à la Stellarium) — appelé à chaque variation, jamais attendu ni bloquant pour le
// reste de cette fonction. Une Map indexée par position dans `dsoObjects` (pas juste un tableau
// qu'on pousserait/retirerait par valeur) : deux DSO peuvent partager la même désignation affichée
// dans de rares cas catalogue, un retrait par valeur risquerait d'effacer la mauvaise entrée.
export const createDsoImageLayer = (
  dsoObjects: CatalogObjectSummary[],
  dsoCloud: THREE.Points,
  onPendingChange?: (labels: readonly string[]) => void
): THREE.Group => {
  const group = new THREE.Group();
  group.name = LAYER_NAMES.dsoImages;
  group.renderOrder = RENDER_ORDER.dsoImages;
  // Vérifié par chaque callback de chargement avant de toucher au groupe ou au nuage de points :
  // l'écran a pu être démonté (retour de focus, voir ExploreScreen) pendant un téléchargement encore
  // en vol, auquel cas ce groupe ET dsoCloud appartiennent déjà à une scène détruite.
  group.userData.disposed = false;

  const sizeAttr = dsoCloud.geometry.getAttribute("aSize") as THREE.BufferAttribute;
  const brightnessAttr = dsoCloud.geometry.getAttribute("aBrightness") as THREE.BufferAttribute;

  const pendingLabels = new Map<number, string>();
  const notifyPending = () => onPendingChange?.(Array.from(pendingLabels.values()));

  dsoObjects.forEach((dso, index) => {
    const image = dso.image;
    if (!image?.sky) return;
    const sky = image.sky;

    // Même seuil de crépuscule que le point qu'elle remplace (voir DsoLayer.ts) : sans ça, l'image
    // resterait à pleine opacité en plein jour pendant que les étoiles/points DSO autour
    // s'estompent avec l'atmosphère — une image "flotterait" sans suivre le cycle jour/nuit du
    // reste du ciel. Calculé une fois ici (magnitude fixe par DSO), pas par vertex comme DsoLayer
    // (un seul mesh, pas un nuage de points).
    const mag = dso.magnitude ?? 10;
    const relMag = THREE.MathUtils.clamp((mag + 1.5) / 11.5, 0, 1);
    const threshold = -relMag * 8.5;

    pendingLabels.set(index, dso.primary);
    notifyPending();
    loadRemoteTextureAsync(image.url)
      .then((texture) => {
        if (group.userData.disposed) return; // scène déjà détruite entretemps, voir plus haut

        const material = new THREE.ShaderMaterial({
          uniforms: {
            uMap: { value: texture },
            uThreshold: { value: threshold },
            uSunAlt: { value: -100.0 },
            uAtmosphereOn: { value: 1.0 },
            // LOD (voir DsoLayer.ts/utils/lod.ts) : magnitude FIXE de ce DSO (un mesh = un DSO, pas
            // besoin d'une varying par sommet comme DsoLayer) comparée à la limite courante,
            // elle-même mise à jour à chaque frame (voir updateDsoImageLod).
            uMag: { value: mag },
            uLimitMag: { value: 99.0 },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            precision mediump float;
            varying vec2 vUv;
            uniform sampler2D uMap;
            uniform float uThreshold;
            uniform float uSunAlt;
            uniform float uAtmosphereOn;
            uniform float uMag;
            uniform float uLimitMag;

            void main() {
              vec4 texel = texture2D(uMap, vUv);

              // Fondu doux sur les 12% du bord (dans les deux sens, u et v) plutôt qu'une découpe
              // nette : la photo se fond dans le fond de ciel au lieu d'apparaître comme un
              // rectangle plaqué (retour utilisateur) — le cadrage d'origine (sky.corners) n'a de
              // toute façon pas de bord "propre" à préserver, ce n'est qu'un recadrage photométrique.
              const float feather = 0.12;
              float edgeU = smoothstep(0.0, feather, vUv.x) * smoothstep(0.0, feather, 1.0 - vUv.x);
              float edgeV = smoothstep(0.0, feather, vUv.y) * smoothstep(0.0, feather, 1.0 - vUv.y);

              float appear = mix(1.0, smoothstep(uThreshold + 1.5, uThreshold - 1.5, uSunAlt), uAtmosphereOn);

              // LOD : même fondu ±0.5 mag que le point qu'elle remplace (voir DsoLayer.ts/utils/
              // lod.ts, LOD_FEATHER) — sans ça, l'image resterait visible dézoomée alors que son
              // point aurait disparu avec le reste des DSO faibles (incohérence visuelle).
              float appearLod = smoothstep(uLimitMag + 0.5, uLimitMag - 0.5, uMag);

              float alpha  = texel.a * edgeU * edgeV * appear * appearLod;
              if (alpha < 0.02) discard;
              gl_FragColor = vec4(texel.rgb, alpha);
            }
          `,
          // DoubleSide par prudence : la caméra regarde ces quads DEPUIS L'INTÉRIEUR de la sphère
          // céleste (comme tout le reste du planétarium), donc seule une face du quad devrait être
          // visible selon l'ordre des sommets ci-dessus — mais ce rendu n'a pas pu être vérifié
          // visuellement (pas d'appareil disponible ici), DoubleSide évite qu'une erreur de winding
          // rende la photo invisible plutôt que simplement visible "à l'envers".
          side: THREE.DoubleSide,
          transparent: true,
          // Comme DsoLayer/StarsLayer (mêmes points, même rayon=10) : SANS ça, ce mesh écrit sa
          // profondeur dans le depth buffer et les points d'étoiles au même rayon, juste à côté
          // (depthWrite:false chez eux, mais depthTest:true), perdent le test de profondeur de
          // façon quasi aléatoire selon l'arrondi flottant — un z-fighting qui les fait scintiller
          // "sous" l'image (bug de rendu signalé, visible en capture). depthTest reste à true pour
          // continuer à être occulté par le sol/les objets qui, eux, écrivent leur profondeur.
          depthWrite: false,
          depthTest: true,
        });
        const mesh = new THREE.Mesh(buildImageGeometry(sky), material);
        mesh.renderOrder = RENDER_ORDER.dsoImages;
        group.add(mesh);

        sizeAttr.setX(index, 0);
        brightnessAttr.setX(index, 0);
        sizeAttr.needsUpdate = true;
        brightnessAttr.needsUpdate = true;
      })
      .catch(() => {
        // Échec réseau/décodage : le point générique reste affiché, pas de raison de faire planter
        // le planétarium pour une photo manquante.
      })
      .finally(() => {
        pendingLabels.delete(index);
        notifyPending();
      });
  });

  return group;
};

// Même cadence que l'étoile/DSO de référence (voir ExploreScreen.tsx, bloc rythmé par l'éphéméride,
// pas à chaque frame) : un mesh par DSO chargé, donc une boucle sur le groupe plutôt qu'un seul
// uniform à écrire comme pour DsoLayer/StarsLayer.
export const updateDsoImageSkyFade = (group: THREE.Group, sunAltDeg: number, atmosphereOn: number): void => {
  group.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const material = child.material as THREE.ShaderMaterial;
    if (material.uniforms?.uSunAlt) material.uniforms.uSunAlt.value = sunAltDeg;
    if (material.uniforms?.uAtmosphereOn) material.uniforms.uAtmosphereOn.value = atmosphereOn;
  });
};

// À 60 fps, comme updateDsoFovScale (voir ExploreScreen.tsx) — contrairement à updateDsoImageSkyFade
// ci-dessus (rythmé par l'éphéméride) : le FOV, lui, change en continu pendant un pinch. Même config
// que DsoLayer (PLANETARIUM_CONFIG.lod.dso) : l'image remplace le point, elle doit s'estomper au
// même seuil que lui pour rester cohérente avec les DSO voisins encore en points.
export const updateDsoImageLod = (group: THREE.Group, currentFov: number): void => {
  const limitMag = computeLimitingMagnitude(currentFov, PLANETARIUM_CONFIG.lod.dso);
  group.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const material = child.material as THREE.ShaderMaterial;
    if (material.uniforms?.uLimitMag) material.uniforms.uLimitMag.value = limitMag;
  });
};

export const disposeDsoImageLayer = (group: THREE.Group): void => {
  group.userData.disposed = true;
  group.children.forEach((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    // PAS material.map.dispose() : la texture reste en cache (textureCache ci-dessus) pour être
    // réutilisée telle quelle au prochain montage, même principe que l'atlas de police bitmap (voir
    // disposeLabelGroup, SceneShutdown.ts).
    (child.material as THREE.Material).dispose();
  });
  group.clear();
};
