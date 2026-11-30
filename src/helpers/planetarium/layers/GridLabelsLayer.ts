import * as THREE from "three";
import { convertEquatorialToHorizontal, type GeographicCoordinate } from "@observerly/astrometry";
import { type BitmapFont, buildTextMesh } from "../utils/BitmapText";
import { vec3ToRaDec } from "../utils/coordinates";
import { LAYER_NAMES, RENDER_ORDER } from "../utils/renderOrders";

// Porté depuis `main` (layers/GridLabelsLayer.ts), adapté à l'API de données V3 (GeographicCoordinate
// au lieu du LocationObject de main — mêmes champs latitude/longitude, aucun autre changement) :
// chaque coordonnée de grille est un vrai THREE.Mesh de texte bitmap (voir utils/BitmapText.ts),
// positionné directement là où sa ligne croise le bord de l'écran, mis à jour par simple écriture de
// position/quaternion à CHAQUE frame — pas de <Text> React Native, donc pas de `setState` ni de
// rendu React dans la boucle de rendu (voir ExploreScreen : c'est ce qui causait les saccades).

// Doit correspondre à GridLayer.ts
const GRID_RADIUS = 1.4;
// Les étiquettes flottent légèrement À L'INTÉRIEUR de la sphère de la grille pour ne pas z-fighter
// avec ses lignes (le matériau du texte a `depthTest: false` de toute façon, mais garder un rayon
// propre évite toute ambiguïté si ça change un jour).
const LABEL_RADIUS = 1.35;
const PIXEL_SCALE = 0.00056;
// Points par cercle (64 = 5.6°/pas) — largement assez fin pour une grille à 10°.
const SAMPLE_N = 64;
const TWO_PI = Math.PI * 2;
const REF_FOV = 75;
// Marge depuis le bord de l'écran, en fraction du demi-cadre NDC (indépendante de la résolution,
// contrairement à une marge en pixels) : assez grande pour que même l'étiquette la plus large
// ("0h40m") reste entièrement visible.
const EDGE_MARGIN_NDC = 0.08;

// Ambre (grille azimutale) / bleu clair (grille équatoriale) — mêmes teintes que l'ancien overlay
// React Native qu'elles remplacent (voir PlanetariumLabelsOverlay), pour ne pas changer le rendu visuel
// en migrant le MÉCANISME de rendu.
const EQ_COLOR = 0x8fc1f0;
const AZ_COLOR = 0xe3a868;

function fovLabelScale(camera: THREE.PerspectiveCamera): number {
  return Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) / Math.tan(THREE.MathUtils.degToRad(REF_FOV * 0.5));
}

// L'atlas de police est ASCII uniquement (pas de °) — déclinaison/altitude en entier signé, ascension
// droite en heures sidérales (h/m), pas en degrés, cohérent avec le reste de l'app.
function formatRA(degrees: number): string {
  const totalMin = Math.round((((degrees % 360) + 360) % 360 / 360) * 24 * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

function formatSigned(value: number): string {
  return value === 0 ? "0" : `${value > 0 ? "+" : ""}${value}`;
}

function makeLabelMesh(text: string, font: BitmapFont, color: number): THREE.Mesh {
  const mesh = buildTextMesh(text, font.texture, font.metrics, { color, opacity: 0.9, pixelScale: PIXEL_SCALE });
  mesh.renderOrder = RENDER_ORDER.labels;
  mesh.visible = false;
  return mesh;
}

function showMesh(mesh: THREE.Mesh, pos: THREE.Vector3, q: THREE.Quaternion, scale: number): void {
  mesh.visible = true;
  mesh.position.copy(pos);
  mesh.quaternion.copy(q);
  mesh.scale.setScalar(scale);
}

export class GridLabelsLayer {
  readonly eqLabelsGroup: THREE.Group;
  readonly azLabelsGroup: THREE.Group;

  // Parallèles de déclinaison : 17 valeurs (-80..+80 pas 10), chacune peut croiser 2 bords d'écran.
  private readonly decMeshes = new Map<number, [THREE.Mesh, THREE.Mesh]>();
  // Méridiens d'ascension droite : 36 valeurs uniques (0..350 pas 10), 1 emplacement chacun.
  private readonly raMeshes = new Map<number, THREE.Mesh>();
  // Parallèles d'altitude : même principe que les parallèles de déclinaison.
  private readonly altMeshes = new Map<number, [THREE.Mesh, THREE.Mesh]>();
  // Méridiens d'azimut : même principe que les méridiens d'ascension droite.
  private readonly azMeshes = new Map<number, THREE.Mesh>();

  // ── Buffers de travail pré-alloués — zéro allocation dans le chemin chaud ─────
  private readonly _pts = Array.from({ length: SAMPLE_N }, () => new THREE.Vector3());
  private readonly _ndcPrev = new THREE.Vector3();
  private readonly _ndcCurr = new THREE.Vector3();
  private readonly _unprojectBuf = new THREE.Vector3();
  private readonly _crossBuf = [new THREE.Vector3(), new THREE.Vector3()] as const;

  constructor(font: BitmapFont) {
    this.eqLabelsGroup = new THREE.Group();
    this.eqLabelsGroup.name = LAYER_NAMES.eqGridLabels;
    this.eqLabelsGroup.visible = false;

    this.azLabelsGroup = new THREE.Group();
    this.azLabelsGroup.name = LAYER_NAMES.azGridLabels;
    this.azLabelsGroup.visible = false;

    for (let dec = -80; dec <= 80; dec += 10) {
      const label = formatSigned(dec);
      const a = makeLabelMesh(label, font, EQ_COLOR);
      const b = makeLabelMesh(label, font, EQ_COLOR);
      this.decMeshes.set(dec, [a, b]);
      this.eqLabelsGroup.add(a, b);
    }

    for (let ra = 0; ra < 360; ra += 10) {
      const m = makeLabelMesh(formatRA(ra), font, EQ_COLOR);
      this.raMeshes.set(ra, m);
      this.eqLabelsGroup.add(m);
    }

    for (let alt = -80; alt <= 80; alt += 10) {
      const label = formatSigned(alt);
      const a = makeLabelMesh(label, font, AZ_COLOR);
      const b = makeLabelMesh(label, font, AZ_COLOR);
      this.altMeshes.set(alt, [a, b]);
      this.azLabelsGroup.add(a, b);
    }

    for (let az = 0; az < 360; az += 10) {
      const m = makeLabelMesh(`${az}`, font, AZ_COLOR);
      this.azMeshes.set(az, m);
      this.azLabelsGroup.add(m);
    }
  }

  // ─── Mise à jour par frame ────────────────────────────────────────────────

  update(
    camera: THREE.PerspectiveCamera,
    eqVisible: boolean,
    azVisible: boolean,
    azGrid: THREE.Group,
    observer: GeographicCoordinate | null,
    date: Date,
    zenithVec: THREE.Vector3 | null,
    groundVisible: boolean
  ): void {
    this.eqLabelsGroup.visible = eqVisible;
    this.azLabelsGroup.visible = azVisible;

    this.decMeshes.forEach(([a, b]) => {
      a.visible = false;
      b.visible = false;
    });
    this.raMeshes.forEach((m) => {
      m.visible = false;
    });
    this.altMeshes.forEach(([a, b]) => {
      a.visible = false;
      b.visible = false;
    });
    this.azMeshes.forEach((m) => {
      m.visible = false;
    });

    if (!eqVisible && !azVisible) return;

    const scale = fovLabelScale(camera);
    const q = camera.quaternion;
    const step = Math.PI / 18; // pas de grille 10°, en radians
    const marginX = EDGE_MARGIN_NDC;
    const marginY = EDGE_MARGIN_NDC;

    if (eqVisible) {
      for (let dec = -80; dec <= 80; dec += 10) {
        this._fillDecCircle(dec);
        const n = this._findEdgeCrossings(camera, marginX, marginY);
        const [a, b] = this.decMeshes.get(dec)!;
        if (n > 0 && this._aboveHorizon(0, zenithVec, groundVisible)) showMesh(a, this._crossBuf[0], q, scale);
        if (n > 1 && this._aboveHorizon(1, zenithVec, groundVisible)) showMesh(b, this._crossBuf[1], q, scale);
      }

      for (let lon = -Math.PI / 2; lon < Math.PI / 2; lon += step) {
        this._fillRaMeridian(lon);
        const n = this._findEdgeCrossings(camera, marginX, marginY);
        for (let k = 0; k < n; k++) {
          if (!this._aboveHorizon(k, zenithVec, groundVisible)) continue;
          const { ra } = vec3ToRaDec(this._crossBuf[k]);
          const raKey = (Math.round((((ra % 360) + 360) % 360) / 10) * 10) % 360;
          const m = this.raMeshes.get(raKey);
          if (m && !m.visible) showMesh(m, this._crossBuf[k], q, scale);
        }
      }
    }

    if (azVisible && observer) {
      azGrid.updateWorldMatrix(true, false);

      for (let alt = -80; alt <= 80; alt += 10) {
        this._fillAltCircle(alt, azGrid);
        const n = this._findEdgeCrossings(camera, marginX, marginY);
        const [a, b] = this.altMeshes.get(alt)!;
        if (n > 0 && this._aboveHorizon(0, zenithVec, groundVisible)) showMesh(a, this._crossBuf[0], q, scale);
        if (n > 1 && this._aboveHorizon(1, zenithVec, groundVisible)) showMesh(b, this._crossBuf[1], q, scale);
      }

      for (let lon = -Math.PI / 2; lon < Math.PI / 2; lon += step) {
        this._fillAzMeridian(lon, azGrid);
        const n = this._findEdgeCrossings(camera, marginX, marginY);
        for (let k = 0; k < n; k++) {
          if (!this._aboveHorizon(k, zenithVec, groundVisible)) continue;
          const { ra, dec } = vec3ToRaDec(this._crossBuf[k]);
          const horiz = convertEquatorialToHorizontal(date, observer, { ra, dec });
          if (!isFinite(horiz.az)) continue;
          const azKey = (Math.round((((horiz.az % 360) + 360) % 360) / 10) * 10) % 360;
          const m = this.azMeshes.get(azKey);
          if (m && !m.visible) showMesh(m, this._crossBuf[k], q, scale);
        }
      }
    }
  }

  // ─── Filtrage sous l'horizon ─────────────────────────────────────────────

  private _aboveHorizon(crossBufIdx: number, zenithVec: THREE.Vector3 | null, groundVisible: boolean): boolean {
    if (!groundVisible || !zenithVec) return true;
    return this._crossBuf[crossBufIdx].dot(zenithVec) >= 0;
  }

  // ─── Échantillonneurs de cercle (écrivent dans _pts, zéro allocation) ──────

  private _fillDecCircle(dec: number): void {
    const decRad = (dec * Math.PI) / 180;
    const cosDec = Math.cos(decRad);
    const sinDec = Math.sin(decRad);
    for (let i = 0; i < SAMPLE_N; i++) {
      const raRad = (i / SAMPLE_N) * TWO_PI;
      this._pts[i].set(GRID_RADIUS * Math.cos(raRad) * cosDec, GRID_RADIUS * Math.sin(raRad) * cosDec, GRID_RADIUS * sinDec);
    }
  }

  // Rotation de Rodrigues de (0, 0, GRID_RADIUS) autour de (cos(lon), sin(lon), 0).
  private _fillRaMeridian(lonRad: number): void {
    const kx = Math.cos(lonRad);
    const ky = Math.sin(lonRad);
    for (let i = 0; i < SAMPLE_N; i++) {
      const t = (i / SAMPLE_N) * TWO_PI;
      const s = Math.sin(t);
      const c = Math.cos(t);
      this._pts[i].set(ky * s * GRID_RADIUS, -kx * s * GRID_RADIUS, c * GRID_RADIUS);
    }
  }

  private _fillAltCircle(alt: number, azGrid: THREE.Group): void {
    const altRad = (alt * Math.PI) / 180;
    const cosA = Math.cos(altRad);
    const sinA = Math.sin(altRad);
    for (let i = 0; i < SAMPLE_N; i++) {
      const theta = (i / SAMPLE_N) * TWO_PI;
      this._pts[i].set(GRID_RADIUS * cosA * Math.cos(theta), GRID_RADIUS * cosA * Math.sin(theta), GRID_RADIUS * sinA);
      azGrid.localToWorld(this._pts[i]);
    }
  }

  private _fillAzMeridian(lonRad: number, azGrid: THREE.Group): void {
    const kx = Math.cos(lonRad);
    const ky = Math.sin(lonRad);
    for (let i = 0; i < SAMPLE_N; i++) {
      const t = (i / SAMPLE_N) * TWO_PI;
      const s = Math.sin(t);
      const c = Math.cos(t);
      this._pts[i].set(ky * s * GRID_RADIUS, -kx * s * GRID_RADIUS, c * GRID_RADIUS);
      azGrid.localToWorld(this._pts[i]);
    }
  }

  // ─── Détecteur de traversée de bord ─────────────────────────────────────────

  /**
   * Détecte où _pts[] passe de l'intérieur à l'extérieur du frustum caméra. Pour chaque traversée,
   * interpole en espace NDC jusqu'au bord exact, décale vers l'intérieur de EDGE_MARGIN_NDC, puis
   * reprojette en position monde (dans _crossBuf). Retourne le nombre de traversées (0, 1 ou 2).
   */
  private _findEdgeCrossings(camera: THREE.PerspectiveCamera, marginNdcX: number, marginNdcY: number): number {
    const N = SAMPLE_N;
    let count = 0;

    this._ndcPrev.copy(this._pts[N - 1]).project(camera);
    let prevBehind = this._ndcPrev.z >= 1;
    let prevIn = !prevBehind && Math.abs(this._ndcPrev.x) <= 1 && Math.abs(this._ndcPrev.y) <= 1;

    for (let i = 0; i < N && count < 2; i++) {
      this._ndcCurr.copy(this._pts[i]).project(camera);
      const currBehind = this._ndcCurr.z >= 1;
      const currIn = !currBehind && Math.abs(this._ndcCurr.x) <= 1 && Math.abs(this._ndcCurr.y) <= 1;

      if (!prevBehind && !currBehind && prevIn !== currIn) {
        const ndcAx = prevIn ? this._ndcPrev.x : this._ndcCurr.x;
        const ndcAy = prevIn ? this._ndcPrev.y : this._ndcCurr.y;
        const ndcBx = prevIn ? this._ndcCurr.x : this._ndcPrev.x;
        const ndcBy = prevIn ? this._ndcCurr.y : this._ndcPrev.y;

        const dx = ndcBx - ndcAx;
        const dy = ndcBy - ndcAy;
        let t: number;
        if (Math.abs(dx) >= Math.abs(dy)) {
          const edge = ndcBx > ndcAx ? 1.0 : -1.0;
          t = dx !== 0 ? (edge - ndcAx) / dx : 0.5;
        } else {
          const edge = ndcBy > ndcAy ? 1.0 : -1.0;
          t = dy !== 0 ? (edge - ndcAy) / dy : 0.5;
        }
        t = Math.max(0, Math.min(1, t));

        const cx = ndcAx + t * dx;
        const cy = ndcAy + t * dy;

        let finalX: number;
        let finalY: number;
        if (Math.abs(dx) >= Math.abs(dy)) {
          finalX = Math.sign(cx) * (1 - marginNdcX);
          finalY = Math.max(-(1 - marginNdcY), Math.min(1 - marginNdcY, cy));
        } else {
          finalX = Math.max(-(1 - marginNdcX), Math.min(1 - marginNdcX, cx));
          finalY = Math.sign(cy) * (1 - marginNdcY);
        }

        this._unprojectBuf.set(finalX, finalY, 0.5).unproject(camera);
        this._crossBuf[count].copy(this._unprojectBuf).normalize().multiplyScalar(LABEL_RADIUS);
        count++;
      }

      prevBehind = currBehind;
      prevIn = currIn;
      this._ndcPrev.copy(this._ndcCurr);
    }

    return count;
  }
}
