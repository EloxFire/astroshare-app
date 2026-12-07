import { Linking, Platform } from "react-native";

const STORE_SUBSCRIPTION_URLS: Partial<Record<typeof Platform.OS, string>> = {
  ios: "https://apps.apple.com/account/subscriptions",
  android: "https://play.google.com/store/account/subscriptions",
};

// Ouvre la page de gestion d'abonnements du store natif (App Store / Play Store) : seul endroit
// où un abonnement RevenueCat (payé via le store) peut être résilié ou modifié, l'app elle-même
// n'a aucune API pour ça.
export const openStoreSubscriptionSettings = (): void => {
  const url = STORE_SUBSCRIPTION_URLS[Platform.OS];
  if (!url) return;

  Linking.openURL(url);
};
