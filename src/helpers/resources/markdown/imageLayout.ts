export type ImageAlign = 'left' | 'center' | 'right';

/** Réglages d'un encadré `::: image 50% centre` (docs/api-cosmos.md § 2.6). */
export type ImageLayout = {
  /** Pourcentage de la largeur du texte : les écrans de téléphone n'ont pas tous la même largeur. */
  widthPercent: number;
  align: ImageAlign;
};

export const IMAGE_CONTAINER_NAME = 'image';
export const imageWidthOptions = [25, 50, 75, 100] as const;
export const defaultImageLayout: ImageLayout = { widthPercent: 100, align: 'center' };

const MIN_WIDTH_PERCENT = 10;
const MAX_WIDTH_PERCENT = 100;

// Le contenu est rédigé en français, comme `bref` et `essai`.
const alignFromWord: Record<string, ImageAlign> = { gauche: 'left', centre: 'center', droite: 'right' };

/** `info` du jeton (`image 50% droite`) → réglages. Une valeur absente ou hors limites garde sa valeur par défaut. */
export function parseImageLayout(info: string): ImageLayout {
  const layout = { ...defaultImageLayout };
  for (const word of info.trim().split(/\s+/).slice(1)) {
    const width = /^(\d{1,3})%$/.exec(word);
    if (width) {
      const percent = Number(width[1]);
      if (percent >= MIN_WIDTH_PERCENT && percent <= MAX_WIDTH_PERCENT) layout.widthPercent = percent;
      continue;
    }
    const align = alignFromWord[word.toLowerCase()];
    if (align) layout.align = align;
  }
  return layout;
}
