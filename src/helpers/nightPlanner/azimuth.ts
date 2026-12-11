const CARDINAL_DIRECTIONS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;

// 8 directions cardinales/intercardinales (45° chacune), suffisant pour une indication de pointage
// rapide dans la timeline — pas besoin des 16 directions plus fines utilisées en navigation.
export const getCardinalDirectionLabel = (azimuthDeg: number): string => {
  const normalized = ((azimuthDeg % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % CARDINAL_DIRECTIONS.length;
  return CARDINAL_DIRECTIONS[index];
};
