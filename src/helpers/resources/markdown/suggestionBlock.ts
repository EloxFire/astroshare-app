import * as Lucide from "lucide-react-native";
import { Sparkles, type LucideIcon } from "lucide-react-native";
import type { MarkdownNode } from "./markdownTree";

/** Réglages de l'encadré `::: suggestion <icône lucide kebab-case> <route expo-router>`. */
export interface SuggestionSettings {
  icon: string | null;
  link: string | null;
}

export function parseSuggestionSettings(info: string): SuggestionSettings {
  const [, icon = null, link = null] = info.trim().split(/\s+/);
  return { icon, link };
}

/** Une route expo-router interne commence par un seul "/" (jamais "//", qui serait un lien externe). */
export function isAppRoute(link: string | null): link is string {
  return link !== null && /^\/(?!\/)\S*$/.test(link);
}

const getPlainText = (nodes: MarkdownNode[]): string =>
  nodes
    .map((node) => {
      switch (node.type) {
        case "text":
        case "code_inline":
          return node.token.content;
        case "softbreak":
        case "hardbreak":
          return "\n";
        case "image":
          return "";
        default:
          return getPlainText(node.children);
      }
    })
    .join("");

export interface SuggestionText {
  title: string | null;
  description: string;
}

/**
 * Premier enfant du bloc = titre (s'il s'agit bien d'un paragraphe), enfants suivants = description
 * facultative, chacun mis à plat puis joint par un double saut de ligne.
 */
export function getSuggestionText(children: MarkdownNode[]): SuggestionText {
  const [first, ...rest] = children;
  const title = first?.type === "paragraph" ? getPlainText([first]) : null;
  const description = rest.map((node) => getPlainText([node])).join("\n\n");
  return { title, description };
}

// `lucide-react-native/icons` ne se résoudrait pas : metro.config.js a `unstable_enablePackageExports
// = false`, ce sous-chemin dépend des "exports" du package. L'import complet du module reste résolu
// normalement (point d'entrée principal).
const toPascalCase = (name: string): string => name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());

export function getSuggestionIcon(name: string | null): LucideIcon {
  const pascal = toPascalCase(name ?? "");
  const icon = (Lucide as unknown as Record<string, LucideIcon | undefined>)[pascal];
  if (icon) return icon;

  if (__DEV__) console.warn(`[suggestionBlock] Icône Lucide inconnue : ${name}`);
  return Sparkles;
}
