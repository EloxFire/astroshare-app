import { app_colors, radius, spacing } from "../../../helpers/variables";

// Plancher : l'image reste bien visible même quand le contenu posé dessus (voir heroContent) est
// court. Pas un plafond — HeroImageOverlay grandit au-delà si les pastilles passent sur deux
// lignes (voir son commentaire sur `children`).
const HERO_MIN_HEIGHT = 230;

export const resourceDetailScreenStyles = {
  hero: {
    width: "100%" as const,
    minHeight: HERO_MIN_HEIGHT,
  },

  heroContent: {
    padding: spacing.screen.horizontal,
    paddingTop: 24,
    gap: 8,
  },

  backButton: {
    margin: spacing.screen.horizontal,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: app_colors.white,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },

  overline: {
    fontFamily: "DMMonoMedium",
    fontSize: 9.5,
    letterSpacing: 9.5 * 0.1,
    textTransform: "uppercase" as const,
    color: app_colors.ambre.main,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 22,
    color: app_colors.white,
  },

  badgesRow: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
    marginTop: 4,
  },

  // Bouton hors ligne : sous le hero (jamais par-dessus l'image, voir la maquette), sur le fond
  // normal de l'écran.
  downloadSection: {
    padding: spacing.screen.horizontal,
    gap: 6,
  },

  downloadProgressText: {
    fontFamily: "DMMonoRegular",
    fontSize: 11,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
  },

  // Englobe banniere + contenu markdown (jamais le hero/téléchargement, déjà à pleine largeur) :
  // mêmes marges/gap que `globalStyles.content` ailleurs dans l'app.
  body: {
    paddingHorizontal: spacing.screenMargin,
    paddingBottom: 100,
    gap: 10,
  },

  unavailable: {
    alignItems: "center" as const,
    paddingVertical: 60,
    gap: 10,
  },

  unavailableText: {
    fontFamily: "DMMonoRegular",
    fontSize: 13,
    color: app_colors.primary.medium,
    textAlign: "center" as const,
  },

  removedBanner: {
    backgroundColor: app_colors.red.light,
    borderRadius: radius.mediumCard,
    padding: spacing.banner.vertical,
  },

  removedBannerText: {
    fontFamily: "DMMonoRegular",
    fontSize: 12.5,
    color: app_colors.red.main,
  },

  // Discret (spec Ressources § 3) : fond doux, pas d'alerte comme `removedBanner`.
  languageBanner: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 8,
    backgroundColor: app_colors.primary.light,
    borderRadius: radius.mediumCard,
    padding: spacing.banner.vertical,
  },

  languageBannerText: {
    flex: 1,
    fontFamily: "DMMonoRegular",
    fontSize: 12.5,
    color: app_colors.primary.medium,
  },
};
