import { HomeWidgetSize } from "../../types/widgets/HomeWidget";

export type GridPlacement = { x: number; y: number; w: number; h: number };

const GRID_COLUMNS = 2;

const SIZE_FOOTPRINT: Record<HomeWidgetSize, { w: number; h: number }> = {
  "1x1": { w: 1, h: 1 },
  "2x1": { w: 2, h: 1 },
  "1x2": { w: 1, h: 2 },
  "2x2": { w: 2, h: 2 },
};

// Empile les widgets dans l'ordre donné (celui choisi par l'utilisateur, voir
// CustomizeWidgetsScreen) sur une grille à GRID_COLUMNS colonnes, façon widgets iOS : chaque
// widget prend la première case libre en balayant ligne par ligne, gauche à droite, où son
// empreinte (SIZE_FOOTPRINT) tient entièrement. Pas de recherche d'arrangement "optimal" qui
// changerait l'ordre visuel : l'utilisateur doit reconnaître l'ordre qu'il a réglé.
export function packWidgets<T extends { size: HomeWidgetSize }>(widgets: T[]): { item: T; placement: GridPlacement }[] {
  const occupied: boolean[][] = []; // occupied[y][x]

  const isFree = (x: number, y: number, w: number, h: number): boolean => {
    for (let row = y; row < y + h; row++) {
      for (let col = x; col < x + w; col++) {
        if (occupied[row]?.[col]) return false;
      }
    }
    return true;
  };

  const occupy = (x: number, y: number, w: number, h: number): void => {
    for (let row = y; row < y + h; row++) {
      if (!occupied[row]) occupied[row] = [];
      for (let col = x; col < x + w; col++) occupied[row][col] = true;
    }
  };

  return widgets.map((item) => {
    const { w, h } = SIZE_FOOTPRINT[item.size];

    for (let y = 0; ; y++) {
      for (let x = 0; x <= GRID_COLUMNS - w; x++) {
        if (isFree(x, y, w, h)) {
          occupy(x, y, w, h);
          return { item, placement: { x, y, w, h } };
        }
      }
    }
  });
}

export const getGridRowCount = (placements: { placement: GridPlacement }[]): number =>
  placements.reduce((max, { placement }) => Math.max(max, placement.y + placement.h), 0);
