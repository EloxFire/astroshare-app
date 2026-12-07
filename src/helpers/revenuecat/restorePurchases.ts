import Purchases from "react-native-purchases";
import { REVENUECAT_ENTITLEMENT_ID } from "./constants";

export const restorePurchases = async (): Promise<boolean> => {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return typeof customerInfo.entitlements.active[REVENUECAT_ENTITLEMENT_ID] !== "undefined";
  } catch (error) {
    console.error("[RevenueCat] Erreur lors de la restauration des achats :", error);
    return false;
  }
};
