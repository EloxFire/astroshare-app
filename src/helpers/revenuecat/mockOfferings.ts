import { PACKAGE_TYPE, PRODUCT_CATEGORY, PRODUCT_TYPE, PurchasesPackage, PurchasesStoreProduct } from "react-native-purchases";

// Offres fictives utilisées uniquement quand EXPO_PUBLIC_REVENUECAT_MOCK_OFFERINGS=true (voir
// getOfferings.ts) : permet de voir le rendu de l'écran PRO sans configuration Play Store/App Store
// active, par ex. depuis un APK de build preview installé hors Play Store (RevenueCat ne peut alors
// pas résoudre les ProductDetails réels). Jamais activé en build de prod (double verrou avec __DEV__
// dans getOfferings.ts/purchasePackage.ts). Identifiants préfixés "mock-" pour que purchasePackage.ts
// simule l'achat au lieu d'appeler le SDK natif avec un package qui n'existe pas côté store.
const buildMockProduct = (identifier: string, title: string, price: number, priceString: string, pricePerMonth: number | null, pricePerMonthString: string | null): PurchasesStoreProduct => ({
  identifier,
  description: "",
  title,
  price,
  priceString,
  pricePerWeek: null,
  pricePerMonth,
  pricePerYear: null,
  pricePerWeekString: null,
  pricePerMonthString,
  pricePerYearString: null,
  currencyCode: "EUR",
  introPrice: null,
  discounts: null,
  productCategory: PRODUCT_CATEGORY.SUBSCRIPTION,
  productType: PRODUCT_TYPE.AUTO_RENEWABLE_SUBSCRIPTION,
  subscriptionPeriod: null,
  defaultOption: null,
  subscriptionOptions: null,
  presentedOfferingIdentifier: null,
  presentedOfferingContext: null,
  installmentsInfo: null,
});

const buildMockPackage = (identifier: string, packageType: PACKAGE_TYPE, product: PurchasesStoreProduct): PurchasesPackage => ({
  identifier: `mock-${identifier}`,
  packageType,
  product,
  offeringIdentifier: "Main",
  presentedOfferingContext: { offeringIdentifier: "Main", placementIdentifier: null, targetingContext: null },
  webCheckoutUrl: null,
});

export const MOCK_OFFERING_PACKAGES: PurchasesPackage[] = [
  buildMockPackage("monthly", PACKAGE_TYPE.MONTHLY, buildMockProduct("fr.eavagliano.astroshare.monthly", "Astroshare PRO mensuel", 3.99, "3,99 €", 3.99, "3,99 €")),
  buildMockPackage("yearly", PACKAGE_TYPE.ANNUAL, buildMockProduct("fr.eavagliano.astroshare.yearly", "Astroshare PRO annuel", 29.99, "29,99 €", 2.49, "2,49 €")),
  // buildMockPackage("lifetime", PACKAGE_TYPE.LIFETIME, buildMockProduct("fr.eavagliano.astroshare.lifetime", "Astroshare PRO à vie", 180, "180,00 €", null, null)),
];
