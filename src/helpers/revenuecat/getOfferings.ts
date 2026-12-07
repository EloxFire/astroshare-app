import Purchases, { PurchasesPackage } from "react-native-purchases";
import { REVENUECAT_OFFERING_ID } from "./constants";

const fetchOfferingPackages = async (): Promise<PurchasesPackage[]> => {
  const offerings = await Purchases.getOfferings();
  const mainOffering = offerings.all[REVENUECAT_OFFERING_ID] ?? offerings.current;

  if (!mainOffering) {
    console.warn(`[RevenueCat] Aucune offering trouvée (ni "${REVENUECAT_OFFERING_ID}" ni une offering courante)`);
    return [];
  }

  return mainOffering.availablePackages;
};

// Un seul réessai en cas de résultat vide/échoué : juste après le cold start (Purchases.configure()
// dans app/_layout.tsx), le SDK peut ponctuellement renvoyer aucune offering le temps que sa
// synchro en arrière-plan se termine — un court retry évite de laisser la page PRO sans offre
// achetable (et donc un bouton "Continuer" mort).
export const getOfferings = async (): Promise<PurchasesPackage[]> => {
  try {
    const packages = await fetchOfferingPackages();
    if (packages.length > 0) return packages;
  } catch (error) {
    console.error("[RevenueCat] Erreur lors de la récupération des offerings :", error);
  }

  await new Promise((resolve) => setTimeout(resolve, 800));

  try {
    return await fetchOfferingPackages();
  } catch (error) {
    console.error("[RevenueCat] Erreur lors de la récupération des offerings (retry) :", error);
    return [];
  }
};
