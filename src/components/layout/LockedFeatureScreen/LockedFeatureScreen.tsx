import { View } from "react-native";
import { router } from "expo-router";
import { LucideIcon } from "lucide-react-native";
import { globalStyles } from "../../../helpers/globalStyles";
import { ScreenHeader } from "../ScreenHeader/ScreenHeader";
import LockedFeatureCard from "../../cards/LockedFeatureCard/LockedFeatureCard";

interface LockedFeatureScreenProps {
  screenTitle: string;
  icon?: LucideIcon;
  title: string;
  description: string;
  ctaLabel: string;
}

/**
 * Écran entier "fonctionnalité PRO verrouillée" (ScreenHeader + LockedFeatureCard, CTA vers
 * Astroshare PRO) : normalise le bloc "if (!userIsPro) return (...)" dupliqué dans les écrans qui
 * gatent la totalité de leur contenu derrière l'abonnement (ex: carte de pollution lumineuse,
 * éclipses, conjonctions). Pour gater une seule carte au sein d'un écran qui reste par ailleurs
 * accessible (ex: "Mes satellites"), utiliser LockedFeatureCard directement, pas ce composant.
 */
const LockedFeatureScreen = ({ screenTitle, icon, title, description, ctaLabel }: LockedFeatureScreenProps) => {
  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={screenTitle} main={false} />
      <View style={globalStyles.content}>
        <LockedFeatureCard
          icon={icon}
          title={title}
          description={description}
          ctaLabel={ctaLabel}
          onPressCta={() => router.push("/tools/pro", { withAnchor: true })}
        />
      </View>
    </View>
  );
};

export default LockedFeatureScreen;
