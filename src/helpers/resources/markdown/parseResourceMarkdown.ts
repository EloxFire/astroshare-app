import MarkdownIt from "markdown-it";
import { buildMarkdownTree, MarkdownNode } from "./markdownTree";
import { resourceContainers } from "./resourceContainers";

// Même parseur que l'API et Cosmos (voir le contrat du contenu dans docs/agents-reference.md) :
// typographer activé, HTML et linkify désactivés — linkify est inutile ici (les liens markdown
// `[texte](url)` suffisent) et sa dépendance linkify-it a une faille connue de npm audit, qui ne
// joue donc pas.
const md = new MarkdownIt({ html: false, linkify: false, typographer: true }).use(resourceContainers);

export const parseResourceMarkdown = (content: string): MarkdownNode[] => buildMarkdownTree(md.parse(content, {}));
