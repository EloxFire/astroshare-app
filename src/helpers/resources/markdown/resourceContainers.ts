import type MarkdownIt from 'markdown-it';
import type StateBlock from 'markdown-it/lib/rules_block/state_block';

/** Encadrés colorés, avec un libellé. */
export const boxContainerNames = ['bref', 'essai'] as const;
export type BoxContainerName = (typeof boxContainerNames)[number];

export const SPACER_CONTAINER_NAME = 'espace';
export const SUGGESTION_CONTAINER_NAME = 'suggestion';

/**
 * `image` règle la largeur et l'alignement de l'image qu'il entoure (`::: image 50% centre`). `espace`, vide, crée
 * un écart d'une ligne : markdown-it fusionne les lignes vides consécutives en un seul écart. `suggestion` affiche
 * une SuggestionCard (icône, route expo-router facultative) à partir du premier paragraphe (titre) et des suivants
 * (description facultative).
 */
export const resourceContainerNames = [...boxContainerNames, 'image', SPACER_CONTAINER_NAME, SUGGESTION_CONTAINER_NAME] as const;
export type ResourceContainerName = (typeof resourceContainerNames)[number];

const COLON = 0x3a;
const MIN_MARKERS = 3;

/**
 * Encadrés `::: bref`, `::: essai`, `::: image` et `::: espace` (docs/api-cosmos.md § 2.6). Même syntaxe et mêmes
 * jetons (`container_<nom>_open` / `_close`, réglages dans `info`) que markdown-it-container : l'app peut copier ce
 * fichier ou installer le plugin, le contenu reste valable dans les deux cas.
 */
export function resourceContainers(md: MarkdownIt): void {
  for (const name of resourceContainerNames) {
    md.block.ruler.before('fence', `container_${name}`, (state, startLine, endLine, silent) =>
      parseContainer(state, startLine, endLine, silent, name),
    {
      alt: ['paragraph', 'reference', 'blockquote', 'list'],
    });
  }
}

function countColons(src: string, from: number, max: number): number {
  let pos = from;
  while (pos < max && src.charCodeAt(pos) === COLON) pos += 1;
  return pos - from;
}

function parseContainer(state: StateBlock, startLine: number, endLine: number, silent: boolean, name: string): boolean {
  const start = state.bMarks[startLine] + state.tShift[startLine];
  const max = state.eMarks[startLine];
  const markerCount = countColons(state.src, start, max);
  if (markerCount < MIN_MARKERS) return false;

  const params = state.src.slice(start + markerCount, max).trim();
  if (params.split(/\s+/, 1)[0] !== name) return false;
  if (silent) return true;

  // Sans ligne de fermeture, l'encadré court jusqu'à la fin du document, comme avec markdown-it-container.
  let nextLine = startLine;
  let closed = false;
  while (!closed) {
    nextLine += 1;
    if (nextLine >= endLine) break;

    const lineStart = state.bMarks[nextLine] + state.tShift[nextLine];
    const lineMax = state.eMarks[nextLine];
    if (lineStart < lineMax && state.sCount[nextLine] < state.blkIndent) break;
    if (state.sCount[nextLine] - state.blkIndent >= 4) continue;

    const closingCount = countColons(state.src, lineStart, lineMax);
    closed = closingCount >= markerCount && state.src.slice(lineStart + closingCount, lineMax).trim() === '';
  }

  const previousParentType = state.parentType;
  const previousLineMax = state.lineMax;
  // markdown-it-container pose 'container', absent des types de markdown-it 10 : la valeur n'est lue par aucune
  // règle native, seule compte la différence avec 'list' ou 'blockquote'.
  state.parentType = 'container' as StateBlock.ParentType;
  state.lineMax = nextLine;

  const open = state.push(`container_${name}_open`, 'div', 1);
  open.markup = ':'.repeat(markerCount);
  open.block = true;
  open.info = params;
  open.map = [startLine, nextLine];

  state.md.block.tokenize(state, startLine + 1, nextLine);

  const close = state.push(`container_${name}_close`, 'div', -1);
  close.markup = ':'.repeat(markerCount);
  close.block = true;

  state.parentType = previousParentType;
  state.lineMax = previousLineMax;
  state.line = nextLine + (closed ? 1 : 0);
  return true;
}
