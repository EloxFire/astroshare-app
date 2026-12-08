import Purchases, { PurchasesPackage } from "react-native-purchases";
import { REVENUECAT_ENTITLEMENT_ID } from "./constants";

export type PurchasePackageResult = { success: true } | { success: false; userCancelled: true } | { success: false; error: string };

export const purchasePackage = async (pack: PurchasesPackage): Promise<PurchasePackageResult> => {
  // Achat simulé pour les offres mockées (voir mockOfferings.ts) : ces packages n'existent pas
  // côté store, appeler le SDK natif avec échouerait. __DEV__ en double verrou avec le flag de
  // getOfferings.ts, par sécurité.
  if (__DEV__ && pack.identifier.startsWith("mock-")) {
    return { success: true };
  }

  try {
    const { customerInfo } = await Purchases.purchasePackage(pack);

    if (typeof customerInfo.entitlements.active[REVENUECAT_ENTITLEMENT_ID] === "undefined") {
      // Achat accepté par le store mais entitlement pas (encore) actif côté RevenueCat — ne
      // devrait pas arriver en usage normal, traité comme un échec plutôt que de faire croire à
      // l'utilisateur que PRO est actif.
      return { success: false, error: "L'achat a été accepté mais l'abonnement PRO n'est pas encore actif." };
    }

    return { success: true };
  } catch (error: any) {
    if (error.userCancelled) {
      return { success: false, userCancelled: true };
    }

    console.error("[RevenueCat] Erreur lors de l'achat :", error);
    return { success: false, error: error.message || "Une erreur est survenue lors de l'achat" };
  }
};
