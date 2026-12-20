import { useCallback } from "react";
import { useAuth } from "../../../context/AuthContext";
import { Image, ImageSourcePropType, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft, Heart, LayoutGrid, StarsIcon, UserCircle } from "lucide-react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { app_colors } from "../../../helpers/variables";
import { easedGradientStops } from "../../../helpers/gradients";
import { screenHeaderStyles } from "./ScreenHeader.styles";
import { SafeAreaView } from "react-native-safe-area-context";
import AstroshareFullLogo from "../../../../assets/logos/astroshare_full_no_slogan.svg";

// Dégradé sombre (primary.main) posé sur l'image de fond, sous la barre de statut, le bouton
// retour et le titre, qui passent en blanc (offsets en fractions de la hauteur du header) : plein
// jusqu'à SCRIM_HOLD, puis estompé en douceur jusqu'à SCRIM_END.
const IMAGE_SCRIM_OPACITY = 0.2;
const IMAGE_SCRIM_HOLD = 0.8;
const IMAGE_SCRIM_END = 1;

const IMAGE_SCRIM_STOPS = easedGradientStops(IMAGE_SCRIM_HOLD, IMAGE_SCRIM_END, IMAGE_SCRIM_OPACITY, 0);

interface ScreenHeaderProps {
  title?: string;
  main?: boolean;
  subtitle?: string;
  disableBackButton?: boolean;
  customElement?: React.ReactNode;
  // Image de fond, uniquement pour un header secondaire (ignorée si `main`) : le header passe
  // alors à une hauteur fixe, avec le texte et le bouton retour en blanc. Alternative à `heroColor`
  // ci-dessous — si les deux sont fournis, l'image est prioritaire.
  image?: ImageSourcePropType;
  // Alternative à `image` pour le même traitement "hero" (hauteur fixe, texte blanc) mais avec un
  // fond uni plutôt qu'une photo — ex: un écran sans image dédiée qui veut quand même ce bandeau.
  // Choisir une couleur assez sombre pour rester lisible en blanc (ex: primary.main).
  heroColor?: string;
  noBackground?: boolean;
  // Remplace le fond par défaut (primary.main en `main`, background clair sinon), sans toucher au
  // reste : `main` continue de piloter la couleur du texte/bouton retour et l'affichage du
  // sous-titre, indépendamment de cette couleur.
  backgroundColor?: string;
  // Titre à la taille de la variante secondaire (20px) mais en blanc, pour un header `main` fusionné
  // avec un bloc attenant qui porte déjà la mise en avant visuelle (voir SatelliteDetailsScreen).
  // Ignoré si `!main` (la variante secondaire a déjà sa propre petite taille).
  compact?: boolean;
  // Élément aligné à droite du titre (ex: bouton favori) — le bloc titre/sous-titre passe alors en
  // `flex: 1` pour le pousser contre le bord opposé au bouton retour, sans changer sa mise en page
  // par ailleurs (titre toujours aligné à gauche).
  trailingElement?: React.ReactNode;
}

export const ScreenHeader = ({ title, main = true, disableBackButton = false, subtitle, customElement, image, heroColor, noBackground = false, backgroundColor, compact = false, trailingElement }: ScreenHeaderProps) => {
  const canGoBack = router.canGoBack();
  const pathname = usePathname();

  const { authUser } = useAuth();

  const isHomeScreen = pathname === "/";
  const withHero = !main && (image !== undefined || heroColor !== undefined);

  // Icônes de la barre de statut en clair sur le dégradé sombre, tant que l'écran a le focus. Pas
  // de reset au blur : l'écran suivant fixe déjà sa propre couleur à son propre focus, et un reset
  // ici entrerait en course avec cet effet (sur stack navigator, notre blur peut se déclencher
  // après la fin de la transition, donc après coup — voir le même correctif dans les écrans).
  useFocusEffect(
    useCallback(() => {
      if (!withHero) return;
      StatusBar.setStyle("light");
    }, [withHero])
  );

  const handleProfilePress = () => {
    if (!authUser){
      router.push("/auth/login");
    }else {
      router.push("/profile");
    }
  }

  const handleFavoritesPress = () => {
    // withAnchor : on arrive ici depuis n'importe quel onglet, souvent sans jamais avoir visité
    // l'onglet Outils — sans ça, sa pile ne contiendrait que "favorites", sans son "index" en
    // dessous (retour/changement d'onglet cassés, voir unstable_settings dans app/tools/_layout.tsx).
    router.push("/tools/journal/favorites", { withAnchor: true });
  }

  const handleProLinkPress = () => {
    router.push("/tools/pro", { withAnchor: true });
  }

  const handleCustomizeWidgetsPress = () => {
    router.push("/customize-widgets");
  }

  return (
      <SafeAreaView style={[screenHeaderStyles.container, !main && screenHeaderStyles.container.light, withHero && screenHeaderStyles.container.withHero, noBackground && screenHeaderStyles.container.noBackground, backgroundColor !== undefined && { backgroundColor }]}>
        {
          withHero && (
            <>
              <View style={screenHeaderStyles.container.withHero.imageContainer}>
                {image ? (
                  <Image source={image} style={screenHeaderStyles.container.withHero.imageContainer.image} />
                ) : (
                  <View style={[screenHeaderStyles.container.withHero.imageContainer.image, { backgroundColor: heroColor }]} />
                )}
              </View>
              {/* Dégradé de contraste, uniquement sur une photo : un fond uni n'a pas besoin d'être
                  assombri pour que le texte blanc reste lisible. Une seule couleur dont seule
                  l'opacité varie, jamais "transparent" : transparent = noir à 0% d'opacité, ce qui
                  salirait la transition. */}
              {image && (
                <View style={screenHeaderStyles.container.withHero.overlay}>
                  <Svg width="100%" height="100%">
                    <Defs>
                      <LinearGradient id="screenHeaderImageScrim" x1="0" y1="0" x2="0" y2="1">
                        {IMAGE_SCRIM_STOPS.map(({ offset, opacity }) => (
                          <Stop key={offset} offset={offset} stopColor={app_colors.primary.main} stopOpacity={opacity} />
                        ))}
                      </LinearGradient>
                    </Defs>
                    <Rect width="100%" height="100%" fill="url(#screenHeaderImageScrim)" />
                  </Svg>
                </View>
              )}
            </>
          )
        }

        {
          isHomeScreen && (
            <View style={screenHeaderStyles.container.homeHeader}>
              <AstroshareFullLogo width={120} height={40} />
              
              <View style={screenHeaderStyles.container.homeHeader.icons}>
                {/* Personnaliser les widgets de l'accueil */}
                <TouchableOpacity onPress={() => handleCustomizeWidgetsPress()}>
                  <LayoutGrid color={app_colors.white} size={22} />
                </TouchableOpacity>

                <TouchableOpacity onPress={() => handleFavoritesPress()}>
                  <Heart color={app_colors.white} fill={app_colors.white} size={24} />
                </TouchableOpacity>

                <TouchableOpacity onPress={() => handleProfilePress()}>
                  <UserCircle color={app_colors.white} size={24} />
                </TouchableOpacity>

                {/* PRO LINK */}
                <TouchableOpacity onPress={() => handleProLinkPress()}>
                  <StarsIcon color={app_colors.yellow.main} size={24} />
                </TouchableOpacity>
              </View>
            </View>
          )
        }

        <View style={screenHeaderStyles.container.titleContainer}>
          {canGoBack && !disableBackButton && (
            <TouchableOpacity style={screenHeaderStyles.backButton} onPress={() => router.back()}>
              <ChevronLeft color={!main && !withHero ? noBackground ? app_colors.white : app_colors.primary.main : app_colors.white} size={24} />
            </TouchableOpacity>
          )}
          {
            title && (
              <View style={trailingElement ? screenHeaderStyles.container.titleContainer.titleBlock : undefined}>
                <Text style={[screenHeaderStyles.container.titleContainer.title, !main && screenHeaderStyles.container.titleContainer.title.light, withHero && screenHeaderStyles.container.titleContainer.title.onHero, noBackground && screenHeaderStyles.container.titleContainer.title.noBackground, main && compact && screenHeaderStyles.container.titleContainer.title.compact]}>{title}</Text>
                {subtitle && (
                  <Text style={[screenHeaderStyles.container.titleContainer.subtitle, withHero && screenHeaderStyles.container.titleContainer.subtitle.onHero, main && screenHeaderStyles.container.titleContainer.subtitle.onDark]}>{subtitle}</Text>
                )}
                {customElement}
              </View>
            )
          }
          {trailingElement}
        </View>
      </SafeAreaView>
    );
};
