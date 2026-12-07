import { Platform } from "react-native";
import Purchases, { LOG_LEVEL } from "react-native-purchases";

// Configuration unique du SDK, appelée une fois au démarrage de l'app (voir app/_layout.tsx) —
// avant tout login/achat, mais indépendamment de l'état d'authentification Firebase : RevenueCat
// gère son propre utilisateur anonyme tant que loginRevenueCat n'a pas été appelé.
export const configureRevenueCat = (): void => {
  const apiKey = Platform.OS === "ios" ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

  if (!apiKey) {
    console.warn("[RevenueCat] Clé API manquante pour la plateforme", Platform.OS);
    return;
  }

  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  }

  Purchases.configure({ apiKey });
};

// À appeler à chaque connexion Firebase réussie (voir AuthContext) : associe l'utilisateur
// RevenueCat anonyme au compte Astroshare (uid Firebase), pour que ses achats/entitlements suivent
// le compte plutôt que l'appareil.
export const loginRevenueCat = async (uid: string): Promise<void> => {
  try {
    await Purchases.logIn(uid);
  } catch (error) {
    console.error("[RevenueCat] Erreur lors de la connexion de l'utilisateur :", error);
  }
};

// À appeler à chaque déconnexion : réassocie l'appareil à un utilisateur RevenueCat anonyme, pour
// qu'un autre compte connecté ensuite sur le même appareil ne voie jamais les achats du précédent.
export const logoutRevenueCat = async (): Promise<void> => {
  try {
    await Purchases.logOut();
  } catch (error) {
    console.error("[RevenueCat] Erreur lors de la déconnexion de l'utilisateur :", error);
  }
};
