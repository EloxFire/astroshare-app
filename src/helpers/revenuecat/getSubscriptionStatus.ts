import Purchases from "react-native-purchases";
import { REVENUECAT_ENTITLEMENT_ID } from "./constants";

// Statut RevenueCat seul (sans passer par le backend) : utilisé comme repli quand l'API
// Astroshare est injoignable, voir checkProStatusFromBackend (helpers/auth/subscription.ts).
export const getSubscriptionStatus = async (): Promise<boolean> => {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return typeof customerInfo.entitlements.active[REVENUECAT_ENTITLEMENT_ID] !== "undefined";
  } catch (error) {
    console.error("[RevenueCat] Erreur lors de la récupération des infos client :", error);
    return false;
  }
};
