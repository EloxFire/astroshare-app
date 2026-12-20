import { ReactNode } from "react";
import { ImageBackground, ImageSourcePropType, Text, TouchableOpacity, View } from "react-native";
import { Lock, LucideIcon } from "lucide-react-native";
import { router } from "expo-router";
import { app_colors } from "../../../helpers/variables";
import { widgetCardStyles as styles } from "./WidgetCard.styles";

interface WidgetCardProps {
  title: string;
  icon: LucideIcon;
  onPress?: () => void;
  // Fonctionnalité PRO : contenu assombri + cadenas par-dessus (voir le commentaire de
  // `contentLocked`/`lockOverlay` dans WidgetCard.styles.ts), tape dessus ouvre l'écran PRO au
  // lieu de `onPress`. Aucun des 6 premiers widgets ne l'utilise encore (voir
  // docs/agents-reference.md § Widgets d'accueil) — prêt pour un futur widget entièrement PRO
  // (ex: Bortle du lieu actuel).
  locked?: boolean;
  // Photo en fond plein cadre (ex: ApodWidget, NextLaunchWidget, NextSatellitePassWidget pour
  // ISS/CSS) : la carte devient une ImageBackground avec un voile sombre pour garder l'en-tête et
  // le contenu lisibles par-dessus l'image. `ImageSourcePropType` plutôt qu'une simple URI : accepte
  // aussi bien une image distante ({ uri }) qu'un asset local (require(...), ex: satelliteIllustrations).
  backgroundImage?: ImageSourcePropType;
  children?: ReactNode;
}

// Chrome commun à tous les widgets de l'accueil (voir WidgetGrid) : en-tête icône + titre, zone de
// contenu libre dimensionnée par le parent (WidgetGrid positionne ce composant en absolu, voir sa
// taille 1x1/2x1/1x2/2x2).
const WidgetCard = ({ title, icon: Icon, onPress, locked = false, backgroundImage, children }: WidgetCardProps) => {
  const handlePress = locked ? () => router.push("/tools/pro", { withAnchor: true }) : onPress;
  // `ImageSourcePropType` inclut `number` (require(...) renvoie un id d'asset) : un `&&` direct sur
  // `backgroundImage` laisserait passer `0` comme valeur de style, que TS refuse à raison.
  const hasBackgroundImage = Boolean(backgroundImage);

  const inner = (
    <>
      {hasBackgroundImage && <View style={styles.backgroundScrim} />}

      <View style={styles.header}>
        <Icon size={13} color={hasBackgroundImage ? app_colors.white : app_colors.primary.medium} />
        <Text style={[styles.title, hasBackgroundImage && styles.titleOnImage]} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={[styles.content, locked && styles.contentLocked]} pointerEvents={locked ? "none" : "auto"}>
        {children}
      </View>

      {locked && (
        <View style={styles.lockOverlay}>
          <Lock size={18} color={app_colors.white} />
        </View>
      )}
    </>
  );

  return (
    <TouchableOpacity style={styles.touchable} activeOpacity={handlePress ? 0.7 : 1} onPress={handlePress} disabled={!handlePress}>
      {hasBackgroundImage ? (
        // Pas de prop `imageStyle` ici : le rayon de la carte (`style.card`, `overflow: hidden`)
        // suffit à découper les angles de l'image — même convention que LockedFeatureCard, qui
        // fonctionne déjà en production.
        <ImageBackground style={[styles.card, styles.cardWithBackground]} source={backgroundImage} resizeMode="cover">
          {inner}
        </ImageBackground>
      ) : (
        <View style={styles.card}>{inner}</View>
      )}
    </TouchableOpacity>
  );
};

export default WidgetCard;
