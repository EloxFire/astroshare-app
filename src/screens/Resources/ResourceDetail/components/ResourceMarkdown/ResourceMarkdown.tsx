import React, { Fragment, ReactNode } from "react";
import { Linking, Pressable, Text, TextStyle, View } from "react-native";
import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { router, type Href } from "expo-router";
import type Token from "markdown-it/lib/token";
import { MarkdownNode } from "../../../../../helpers/resources/markdown/markdownTree";
import { parseImageLayout } from "../../../../../helpers/resources/markdown/imageLayout";
import { isEmptyTableHead } from "../../../../../helpers/resources/markdown/isEmptyTableHead";
import {
  getSuggestionIcon,
  getSuggestionText,
  isAppRoute,
  parseSuggestionSettings,
} from "../../../../../helpers/resources/markdown/suggestionBlock";
import SuggestionCard from "../../../../../components/cards/SuggestionCard/SuggestionCard";
import { ResourceAsset } from "../../../../../types/resources/Resource";
import { getResourceAssetSource } from "../../../../../helpers/resources/offlineStorage";
import { resourceMarkdownStyles as styles } from "./ResourceMarkdown.styles";

interface ResourceMarkdownProps {
  nodes: MarkdownNode[];
  resourceId: string;
  assets: ResourceAsset[];
}

interface RenderContext {
  resourceId: string;
  assets: ResourceAsset[];
  t: (key: string) => string;
}

// `asset:<id>` : seule forme de source d'image que l'API autorise dans le contenu (voir la spec
// Ressources) — tout le reste est une erreur de contenu, jamais affiché.
const ASSET_SRC_PATTERN = /^asset:([0-9a-f]{24})$/;

const CONTAINER_DEFAULT_LABEL_KEYS: Record<string, string> = {
  bref: "containers.bref",
  essai: "containers.essai",
};

// Un paragraphe est le seul endroit où markdown-it place une image (parmi ses enfants inline) :
// elle ne peut pas vivre dans le <Text> du paragraphe, donc ce dernier est découpé en blocs
// texte/image/texte plutôt que rendu comme un seul <Text> (piège documenté dans la spec Ressources).
type ParagraphSegment = { kind: "text"; nodes: MarkdownNode[] } | { kind: "image"; node: MarkdownNode };

const splitParagraphSegments = (inline: MarkdownNode[]): ParagraphSegment[] => {
  const segments: ParagraphSegment[] = [];
  let current: MarkdownNode[] = [];

  for (const child of inline) {
    if (child.type === "image") {
      if (current.length > 0) {
        segments.push({ kind: "text", nodes: current });
        current = [];
      }
      segments.push({ kind: "image", node: child });
    } else {
      current.push(child);
    }
  }
  if (current.length > 0) segments.push({ kind: "text", nodes: current });

  return segments;
};

// `node.children[0]` est toujours le jeton `inline` unique d'un paragraphe/titre/cellule — ses
// propres enfants sont les jetons inline réels (text, strong, em, image...), voir markdownTree.ts.
const getInlineChildren = (node: MarkdownNode): MarkdownNode[] => node.children[0]?.children ?? [];

const renderInline = (nodes: MarkdownNode[], ctx: RenderContext): ReactNode[] =>
  nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return node.token.content;
      case "softbreak":
        return "\n";
      case "strong":
        return (
          <Text key={index} style={styles.strong}>
            {renderInline(node.children, ctx)}
          </Text>
        );
      case "em":
        return (
          <Text key={index} style={styles.em}>
            {renderInline(node.children, ctx)}
          </Text>
        );
      case "s":
        return (
          <Text key={index} style={styles.strikethrough}>
            {renderInline(node.children, ctx)}
          </Text>
        );
      case "code_inline":
        return (
          <Text key={index} style={styles.codeInline}>
            {node.token.content}
          </Text>
        );
      case "link": {
        const href = node.token.attrGet("href");
        return (
          <Text key={index} style={styles.link} onPress={() => href && Linking.openURL(href)}>
            {renderInline(node.children, ctx)}
          </Text>
        );
      }
      default:
        if (__DEV__) console.warn(`[ResourceMarkdown] Type de jeton inline inconnu : ${node.type}`);
        return <Fragment key={index}>{renderInline(node.children, ctx)}</Fragment>;
    }
  });

// markdown-it garde le texte alternatif dans les enfants inline du jeton (comme pour tout contenu
// inline), pas dans l'attribut `alt` : celui-ci reste vide tant que le rendu par défaut de
// markdown-it ne l'a pas recalculé en aplatissant ces enfants — ce qu'on fait nous-mêmes ici,
// puisqu'on ne passe jamais par ce rendu par défaut.
const flattenTokenText = (tokens: Token[] | null): string =>
  (tokens ?? []).map((token) => (token.children ? flattenTokenText(token.children) : token.content)).join("");

const renderImage = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => {
  const src = node.token.attrGet("src") ?? "";
  const match = src.match(ASSET_SRC_PATTERN);
  if (!match) {
    if (__DEV__) console.warn(`[ResourceMarkdown] Source d'image inattendue (pas "asset:<id>") : ${src}`);
    return null;
  }

  const asset = ctx.assets.find((candidate) => candidate.id === match[1]);
  if (!asset) {
    if (__DEV__) console.warn(`[ResourceMarkdown] Aucun asset ne correspond à l'image ${match[1]}`);
    return null;
  }

  const caption = node.token.attrGet("title");
  const alt = flattenTokenText(node.token.children) || undefined;
  const uri = getResourceAssetSource(ctx.resourceId, asset.id, asset.contentType);

  return (
    <View key={key} style={styles.imageCard}>
      <Image
        source={{ uri }}
        style={[styles.image, { aspectRatio: asset.width / asset.height }]}
        contentFit="cover"
        accessibilityLabel={alt}
      />
      {caption ? <Text style={styles.imageCaption}>{caption}</Text> : null}
    </View>
  );
};

const renderParagraph = (node: MarkdownNode, key: React.Key, ctx: RenderContext, textStyle?: TextStyle): ReactNode => {
  const segments = splitParagraphSegments(getInlineChildren(node));
  const content = segments.map((segment, index) =>
    segment.kind === "image" ? (
      renderImage(segment.node, index, ctx)
    ) : (
      <Text key={index} style={[styles.paragraph, textStyle]}>
        {renderInline(segment.nodes, ctx)}
      </Text>
    )
  );

  // Paragraphe "hidden" (liste serrée) : pas de bloc ni de marge propres, son contenu s'insère
  // directement dans le bloc appelant (voir renderList).
  if (node.token.hidden) return <Fragment key={key}>{content}</Fragment>;
  return (
    <View key={key} style={styles.paragraphBlock}>
      {content}
    </View>
  );
};

const renderHeading = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => (
  <Text key={key} style={node.token.tag === "h3" ? styles.h3 : styles.h2}>
    {renderInline(getInlineChildren(node), ctx)}
  </Text>
);

const renderList = (node: MarkdownNode, key: React.Key, ctx: RenderContext, ordered: boolean): ReactNode => {
  const start = ordered ? Number(node.token.attrGet("start")) || 1 : 1;

  return (
    <View key={key} style={styles.list}>
      {node.children.map((item, index) => (
        <View key={index} style={styles.listItem}>
          {ordered ? (
            <View style={styles.listItemNumberPill}>
              <Text style={styles.listItemNumberText}>{start + index}</Text>
            </View>
          ) : (
            <View style={styles.listItemBullet} />
          )}
          <View style={styles.listItemContent}>
            {item.children.map((child, childIndex) => renderBlock(child, childIndex, ctx))}
          </View>
        </View>
      ))}
    </View>
  );
};

const renderContainer = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => {
  const name = node.type.replace("container_", "");
  const customLabel = (node.token.info ?? "").slice(name.length).trim();
  const label = customLabel || ctx.t(CONTAINER_DEFAULT_LABEL_KEYS[name] ?? CONTAINER_DEFAULT_LABEL_KEYS.bref);
  const isBref = name === "bref";

  return (
    <View key={key} style={isBref ? styles.containerBref : styles.containerEssai}>
      <Text style={styles.containerLabel}>{label}</Text>
      {node.children.map((child, index) =>
        child.type === "paragraph"
          ? renderParagraph(child, index, ctx, isBref ? styles.containerBrefText : undefined)
          : renderBlock(child, index, ctx)
      )}
    </View>
  );
};

// `::: image 50% droite` n'est pas un encadré coloré : juste une image mise en forme, sans label ni
// fond, placée dans son paragraphe comme une image normale (voir parseImageLayout).
const renderImageContainer = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => {
  const layout = parseImageLayout(node.token.info ?? "");
  const alignSelf = layout.align === "left" ? "flex-start" : layout.align === "right" ? "flex-end" : "center";

  const images = node.children
    .filter((child) => child.type === "paragraph")
    .flatMap((paragraph, paragraphIndex) =>
      splitParagraphSegments(getInlineChildren(paragraph))
        .filter((segment) => segment.kind === "image")
        .map((segment, segmentIndex) => renderImage(segment.node, `${paragraphIndex}-${segmentIndex}`, ctx))
    );

  return (
    <View
      key={key}
      style={[styles.imageContainerLayout, { width: `${layout.widthPercent}%` as `${number}%`, alignSelf }]}
    >
      {images}
    </View>
  );
};

// `::: espace` : un écart vertical nu, de la hauteur d'une ligne de paragraphe ; plusieurs à la suite s'additionnent
// (chacun ajoute son propre `marginBottom`). `minHeight` plutôt que `height` : un encadré non vide (cas rare) doit
// pouvoir grandir au lieu d'être rogné.
const renderSpacer = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => (
  <View key={key} style={styles.spacer}>
    {node.children.map((child, index) => renderBlock(child, index, ctx))}
  </View>
);

// `::: suggestion <icône> <route>` : premier paragraphe = titre (obligatoire, sinon rien à
// afficher), suivants = description facultative. Route absente/invalide (pas un chemin interne
// commençant par un seul "/") → carte non cliquable, sans chevron (voir SuggestionCard).
const renderSuggestion = (node: MarkdownNode, key: React.Key): ReactNode => {
  const { icon: iconName, link } = parseSuggestionSettings(node.token.info ?? "");
  const { title, description } = getSuggestionText(node.children);

  if (title === null) {
    if (__DEV__) console.warn("[ResourceMarkdown] Encadré suggestion sans titre, ignoré");
    return null;
  }

  const icon = getSuggestionIcon(iconName);
  const card = <SuggestionCard title={title} description={description} icon={icon} link={isAppRoute(link) ? link : null} />;

  if (!isAppRoute(link)) {
    return (
      <View key={key} style={styles.suggestionWrapper}>
        {card}
      </View>
    );
  }

  return (
    <Pressable
      key={key}
      onPress={() => router.push(link as Href)}
      style={({ pressed }) => [styles.suggestionWrapper, pressed && styles.suggestionPressed]}
      accessibilityRole="link"
      accessibilityLabel={title}
    >
      {card}
    </Pressable>
  );
};

const renderTableRow = (row: MarkdownNode, index: number, isHeader: boolean, ctx: RenderContext): ReactNode => (
  <View key={index} style={styles.tableRow}>
    {row.children.map((cell, cellIndex) => (
      <Text key={cellIndex} style={[styles.tableCell, isHeader && styles.tableHeaderCell]}>
        {renderInline(getInlineChildren(cell), ctx)}
      </Text>
    ))}
  </View>
);

const renderTable = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => {
  const thead = node.children.find((child) => child.type === "thead");
  const tbody = node.children.find((child) => child.type === "tbody");
  const showHead = thead && !isEmptyTableHead(thead);

  return (
    <View key={key} style={styles.table}>
      {showHead && thead.children.map((row, index) => renderTableRow(row, index, true, ctx))}
      {tbody?.children.map((row, index) => renderTableRow(row, index, false, ctx))}
    </View>
  );
};

const renderBlock = (node: MarkdownNode, key: React.Key, ctx: RenderContext): ReactNode => {
  switch (node.type) {
    case "heading":
      return renderHeading(node, key, ctx);
    case "paragraph":
      return renderParagraph(node, key, ctx);
    case "bullet_list":
      return renderList(node, key, ctx, false);
    case "ordered_list":
      return renderList(node, key, ctx, true);
    case "blockquote":
      return (
        <View key={key} style={styles.blockquote}>
          {node.children.map((child, index) => renderBlock(child, index, ctx))}
        </View>
      );
    case "container_bref":
    case "container_essai":
      return renderContainer(node, key, ctx);
    case "container_image":
      return renderImageContainer(node, key, ctx);
    case "container_espace":
      return renderSpacer(node, key, ctx);
    case "container_suggestion":
      return renderSuggestion(node, key);
    case "code_block":
    case "fence":
      return (
        <View key={key} style={styles.codeBlock}>
          <Text style={styles.codeBlockText}>{node.token.content.replace(/\n$/, "")}</Text>
        </View>
      );
    case "hr":
      return <View key={key} style={styles.hr} />;
    case "table":
      return renderTable(node, key, ctx);
    default:
      if (__DEV__) console.warn(`[ResourceMarkdown] Type de bloc inconnu : ${node.type}`);
      return <Fragment key={key}>{node.children.map((child, index) => renderBlock(child, index, ctx))}</Fragment>;
  }
};

// Rendu maison du markdown Cosmos (voir docs/agents-reference.md § Ressources) : un composant par
// type de jeton plutôt que markdown-it-render + react-native-markdown-display (abandonné, pensé
// pour React 16-17, aurait de toute façon fallu réécrire ses règles pour les encadrés et les
// images `asset:`).
export const ResourceMarkdown: React.FC<ResourceMarkdownProps> = ({ nodes, resourceId, assets }) => {
  const { t } = useTranslation("tools/resources/markdown");
  const ctx: RenderContext = { resourceId, assets, t };

  return <View>{nodes.map((node, index) => renderBlock(node, index, ctx))}</View>;
};
