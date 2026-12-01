import { Image, View } from "react-native";
import { getCatalogObjectIcon } from "../../helpers/catalog/categoryIcon";
import { getCatalogObjectIllustration } from "../../helpers/catalog/categoryIllustration";
import { app_colors } from "../../helpers/variables";
import { catalogObjectIconStyles as styles } from "./CatalogObjectIcon.styles";

interface CatalogObjectIconProps {
  // Sous-ensemble de CatalogObjectSummary/Detail — voir IllustrationTarget dans
  // categoryIllustration.ts (permet aussi un objet système solaire pas encore chargé en détail,
  // juste synthétisé à partir de son id "SS-*", voir ObjectSelectionSheet).
  object: { id: string; kind: string; category: string; type: string };
  // Diamètre du rond.
  size: number;
  // Taille du contenu (illustration ou pictogramme Lucide) à l'intérieur — toujours plus petit que
  // `size` pour laisser une marge, comme les pastilles existantes (ex: 36 sur 45, 18 sur 40).
  contentSize: number;
  backgroundColor?: string;
  style?: object;
}

/**
 * Pastille ronde de catégorie : illustration bitmap dédiée (galaxie/amas/nébuleuse/planète/comète...,
 * voir categoryIllustration.ts) si elle existe, sinon repli sur le pictogramme Lucide générique
 * (categoryIcon.ts) — jamais les deux vides, categoryIcon.ts a toujours un repli (Telescope).
 * Fond primary.main par défaut : les illustrations sont dessinées pour ce fond (voir
 * docs/agents-reference.md § illustrations de catégorie une fois documenté).
 */
const CatalogObjectIcon = ({ object, size, contentSize, backgroundColor = app_colors.primary.main, style }: CatalogObjectIconProps) => {
  const illustration = getCatalogObjectIllustration(object);
  const Icon = getCatalogObjectIcon(object.category);

  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor }, style]}>
      {illustration ? (
        <Image source={illustration} style={{ width: contentSize, height: contentSize }} resizeMode="contain" />
      ) : (
        <Icon size={contentSize} color={app_colors.yellow.light} />
      )}
    </View>
  );
};

export default CatalogObjectIcon;
