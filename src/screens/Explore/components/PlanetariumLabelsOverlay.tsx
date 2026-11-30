import { memo } from "react";
import { Text, View } from "react-native";
import { app_colors, withOpacity } from "../../../helpers/variables";

// Seules les étiquettes Soleil/Lune/planètes restent ici (voir ExploreScreen) : leurs noms sont
// traduits et potentiellement accentués ("Vénus"), ce que l'atlas de police bitmap 3D (ASCII
// uniquement, voir helpers/planetarium/utils/BitmapText.ts) ne couvre pas. Les grilles, constellations
// et la boussole sont maintenant du texte bitmap dans la scène 3D elle-même (voir
// layers/GridLabelsLayer.ts, ConstellationsLayer.ts, CompassLayer.ts) — ça évite le `setState` React à
// chaque frame de pan/pinch qui saccadait ce texte (retour utilisateur), exactement comme sur `main`.
export type PlanetariumLabelVariant = "solarSystem";

export type PlanetariumOverlayLabel = {
  key: string;
  x: number;
  y: number;
  text: string;
  variant: PlanetariumLabelVariant;
};

const VARIANT_STYLES: Record<PlanetariumLabelVariant, { fontSize: number; color: string; fontFamily: string; width: number }> = {
  solarSystem: { fontSize: 10.5, color: withOpacity(app_colors.white, 0.85), fontFamily: "DMMonoRegular", width: 60 },
};

/**
 * Recouvrement 2D (par-dessus la GLView) pour les noms Soleil/Lune/planètes — voir le commentaire de
 * `PlanetariumLabelVariant` pour pourquoi ce sont les seules étiquettes encore rendues ainsi plutôt
 * qu'en texte bitmap 3D.
 */
const PlanetariumLabelsOverlay = ({ labels }: { labels: PlanetariumOverlayLabel[] }) => (
  <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
    {labels.map((label) => {
      const variantStyle = VARIANT_STYLES[label.variant];
      return (
        <Text
          key={label.key}
          style={[
            { position: "absolute", left: label.x - variantStyle.width / 2, top: label.y - 7, width: variantStyle.width, textAlign: "center" as const },
            variantStyle,
          ]}
          numberOfLines={1}
        >
          {label.text}
        </Text>
      );
    })}
  </View>
);

export default memo(PlanetariumLabelsOverlay);
