import type Token from 'markdown-it/lib/token';

export type MarkdownNode = {
  /** Type du jeton sans `_open` : `paragraph`, `heading`, `container_bref`, `text`, `image`… */
  type: string;
  token: Token;
  children: MarkdownNode[];
};

/** Arbre des jetons markdown-it, plus simple à rendre en React que leur liste à plat. */
export function buildMarkdownTree(tokens: Token[]): MarkdownNode[] {
  const root: MarkdownNode[] = [];
  const stack: MarkdownNode[][] = [root];

  for (const token of tokens) {
    const siblings = stack[stack.length - 1];

    if (token.nesting === 1) {
      const node: MarkdownNode = { type: token.type.replace(/_open$/, ''), token, children: [] };
      siblings.push(node);
      stack.push(node.children);
    } else if (token.nesting === -1) {
      if (stack.length > 1) stack.pop();
    } else {
      siblings.push({
        type: token.type,
        token,
        children: token.children && token.type !== 'image' ? buildMarkdownTree(token.children) : [],
      });
    }
  }

  return root;
}
