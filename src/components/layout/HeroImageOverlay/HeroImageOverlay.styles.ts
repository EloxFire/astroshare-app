export const heroImageOverlayStyles = {
  container: {
    position: "relative" as const,
    overflow: "hidden" as const,
  },

  fill: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  // En flux normal (pas en position absolue) : voir le commentaire de `children` dans
  // HeroImageOverlay.tsx — c'est ce qui permet au hero de grandir avec son contenu.
  content: {},
};
