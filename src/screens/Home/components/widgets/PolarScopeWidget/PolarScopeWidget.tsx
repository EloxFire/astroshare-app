import { useEffect, useState } from "react";
import { LayoutChangeEvent, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Compass } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import MiniPolarScopeReticle from "../../../../../components/rendering/PolarScopeReticle/MiniPolarScopeReticle";
import { useLocation } from "../../../../../context/LocationContext";
import { detectHemisphere, getReferenceStarAngleDegrees } from "../../../../../helpers/astrometry/polarAlignment";
import { polarScopeWidgetStyles as styles } from "./PolarScopeWidget.styles";

// Un aperçu n'a pas besoin de la précision seconde par seconde de l'écran complet (réticule
// minuscule, l'œil ne verrait pas la différence) : rafraîchi toutes les 5s plutôt que chaque
// seconde, pour ne pas faire tourner un minuteur par widget affiché à l'accueil.
const REFRESH_INTERVAL_MS = 5000;

// Même calcul que PolarScopeScreen (angle horaire de Polaris/σ Octantis selon l'hémisphère), juste
// le réticule en miniature — pas de latitude/LST affichées ici.
const PolarScopeWidget = () => {
  const { t } = useTranslation("home/widgets");
  const { location } = useLocation();
  const [referenceStarAngleDegrees, setReferenceStarAngleDegrees] = useState(0);
  // Le réticule est un SVG à taille fixe (pas de redimensionnement par %, voir le piège documenté
  // dans agents-reference.md) : on mesure le conteneur pour lui donner une taille en pixels qui
  // remplit réellement la tuile, quelle que soit sa taille (écran, ratio de grille...).
  const [reticleSize, setReticleSize] = useState(0);

  const hemisphere = detectHemisphere(location?.latitude ?? 0);

  useEffect(() => {
    if (!location) return;

    const update = () => setReferenceStarAngleDegrees(getReferenceStarAngleDegrees(new Date(), location.longitude, hemisphere));
    update();
    const intervalId = setInterval(update, REFRESH_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [location, hemisphere]);

  const handleBodyLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setReticleSize(Math.min(width, height));
  };

  return (
    <WidgetCard title={t("polarScope.title")} icon={Compass} onPress={() => router.push("/tools/polar-scope", { withAnchor: true })}>
      <View style={styles.body} onLayout={handleBodyLayout}>
        {reticleSize > 0 && (
          <MiniPolarScopeReticle size={reticleSize} hemisphere={hemisphere} referenceStarAngleDegrees={referenceStarAngleDegrees} />
        )}
      </View>
    </WidgetCard>
  );
};

export default PolarScopeWidget;
