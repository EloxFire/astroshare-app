import type { MarkdownNode } from './markdownTree';

/**
 * Markdown impose une ligne d'en-tête à tout tableau : laissée vide, elle veut dire « tableau sans en-tête » et ne
 * s'affiche pas (docs/api-cosmos.md § 2.6).
 */
export function isEmptyTableHead(thead: MarkdownNode): boolean {
  return thead.children.every((row) =>
    row.children.every((cell) => cell.children.every((inline) => inline.token.content.trim() === '')),
  );
}
