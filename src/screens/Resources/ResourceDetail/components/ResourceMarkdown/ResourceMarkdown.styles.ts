import { app_colors, radius, spacing } from "../../../../../helpers/variables";

// Tailles de lecture d'article (pas dans variables.ts : typography n'y propose que des tailles de
// texture d'interface, 7,5 à 27px pour des libellés/cartes compacts — aucune pensée pour un
// paragraphe de contenu long). Familles de police et couleurs en revanche sont bien les tokens de
// la spec Ressources.
export const resourceMarkdownStyles = {
  h2: {
    fontFamily: "ZTNatureBold",
    fontSize: 19,
    color: app_colors.primary.main,
    marginTop: 22,
    marginBottom: 10,
  },

  h3: {
    fontFamily: "ZTNatureBold",
    fontSize: 16,
    color: app_colors.primary.main,
    marginTop: 18,
    marginBottom: 8,
  },

  paragraphBlock: {
    marginBottom: 14,
  },

  paragraph: {
    fontFamily: "ZTNatureRegular",
    fontSize: 14.5,
    lineHeight: 14.5 * 1.5,
    color: app_colors.primary.main,
  },

  strong: {
    fontFamily: "DMMonoMedium",
  },

  em: {
    fontStyle: "italic" as const,
  },

  strikethrough: {
    textDecorationLine: "line-through" as const,
  },

  codeInline: {
    fontFamily: "DMMonoRegular",
    backgroundColor: app_colors.primary.light,
    borderRadius: 4,
  },

  link: {
    fontFamily: "DMMonoMedium",
    color: app_colors.accent.main,
    textDecorationLine: "underline" as const,
  },

  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: app_colors.accent.main,
    paddingLeft: 14,
    marginBottom: 14,
  },

  list: {
    marginBottom: 14,
    gap: 8,
  },

  listItem: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 10,
  },

  listItemContent: {
    flex: 1,
  },

  listItemBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: app_colors.accent.main,
    marginTop: 8,
  },

  listItemNumberPill: {
    minWidth: 20,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: app_colors.primary.main,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingHorizontal: 5,
  },

  listItemNumberText: {
    fontFamily: "DMMonoMedium",
    fontSize: 11,
    color: app_colors.white,
  },

  imageCard: {
    backgroundColor: app_colors.white,
    borderRadius: radius.mediumCard,
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    marginBottom: 14,
    overflow: "hidden" as const,
  },

  image: {
    width: "100%" as const,
    borderTopRightRadius: radius.mediumCard - 4,
    borderTopLeftRadius: radius.mediumCard - 4,
  },

  imageCaption: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontFamily: "DMMonoRegular",
    fontSize: 11.5,
    color: app_colors.primary.medium,
    textAlign: "left" as const,
    marginTop: 6,
  },

  // `::: image` : juste un conteneur pour positionner/dimensionner l'image (pas de fond, pas de
  // label, contrairement à `containerBref`/`containerEssai`) ; largeur/alignement viennent de
  // parseImageLayout à l'usage.
  imageContainerLayout: {},

  // `::: espace` : la hauteur d'une ligne de paragraphe vide (garder en phase avec `paragraph.lineHeight`
  // ci-dessus) + la marge habituelle sous un paragraphe (`paragraphBlock.marginBottom`).
  spacer: {
    minHeight: 14.5 * 1.5,
    marginBottom: 14,
  },

  containerBref: {
    backgroundColor: app_colors.yellow.light,
    borderRadius: radius.mediumCard,
    padding: spacing.toolCard,
    marginBottom: 14,
    gap: 6,
  },

  containerEssai: {
    backgroundColor: app_colors.accent.light,
    borderRadius: radius.mediumCard,
    padding: spacing.toolCard,
    marginBottom: 14,
    gap: 6,
  },

  containerLabel: {
    fontFamily: "DMMonoMedium",
    fontSize: 12,
    letterSpacing: 12 * 0.1,
    textTransform: "uppercase" as const,
    color: app_colors.primary.main,
  },

  // Appliqué en plus de `paragraph` uniquement dans l'encadré "bref" (voir le tableau de la spec).
  containerBrefText: {
    fontFamily: "ZTNatureBold",
  },

  // `::: suggestion` : même marge verticale que les encadrés bref/essai, SuggestionCard gère déjà
  // son propre fond/padding.
  suggestionWrapper: {
    marginBottom: 14,
  },

  suggestionPressed: {
    opacity: 0.7,
  },

  codeBlock: {
    backgroundColor: app_colors.primary.light,
    borderRadius: radius.mediumCard,
    padding: spacing.toolCard,
    marginBottom: 14,
  },

  codeBlockText: {
    fontFamily: "DMMonoRegular",
    fontSize: 12.5,
    color: app_colors.primary.main,
  },

  hr: {
    height: 1,
    backgroundColor: app_colors.primary.light,
    marginVertical: 18,
  },

  table: {
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    borderRadius: radius.mediumCard,
    overflow: "hidden" as const,
    marginBottom: 14,
  },

  tableRow: {
    flexDirection: "row" as const,
    borderTopWidth: 1,
    borderTopColor: app_colors.primary.light,
  },

  tableCell: {
    flex: 1,
    fontFamily: "DMMonoRegular",
    fontSize: 12.5,
    color: app_colors.primary.main,
    padding: 8,
  },

  tableHeaderCell: {
    fontFamily: "DMMonoMedium",
  },
};
