import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { ArrowRight, BringToFront, Camera, Eclipse, Rotate3d, Satellite, Sun } from "lucide-react-native";
import type { PurchasesPackage } from "react-native-purchases";
import { ScrollHeader } from "../../../components/layout/ScrollHeader/ScrollHeader";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors } from "../../../helpers/variables";
import { useAuth } from "../../../context/AuthContext";
import { isProUser } from "../../../helpers/auth/subscription";
import Badge from "../../../components/Badges/Badge/Badge";
import Button from "../../../components/buttons/Button/Button";
import IconButtonCard from "../../../components/cards/IconButtonCard/IconButtonCard";
import SectionHeader from "../../../components/layout/SectionHeader/SectionHeader";
import PricingPlanCard from "./components/PricingPlanCard/PricingPlanCard";
import ProComparisonTable from "./components/ProComparisonTable/ProComparisonTable";
import ProFaqItem from "./components/ProFaqItem/ProFaqItem";
import { getOfferings } from "../../../helpers/revenuecat/getOfferings";
import { purchasePackage } from "../../../helpers/revenuecat/purchasePackage";
import { restorePurchases } from "../../../helpers/revenuecat/restorePurchases";
import { proScreenStyles as styles } from "./ProScreen.styles";

const PACKAGE_TYPE_ORDER: Record<string, number> = { MONTHLY: 0, ANNUAL: 1, LIFETIME: 2 };

// Clés de traduction (plans.<key>) par type de package RevenueCat — seuls les trois types vendus
// par l'app ont une carte/un libellé dédié ; un type non listé ici (ex: SIX_MONTH) reste achetable
// via le bouton principal mais sans carte de sélection spécifique.
const PLAN_KEY_BY_PACKAGE_TYPE: Record<string, "monthly" | "annual" | "lifetime"> = {
  MONTHLY: "monthly",
  ANNUAL: "annual",
  LIFETIME: "lifetime",
};

const FAQ_KEYS = ["cancel", "deviceChange", "familySharing"] as const;

const ProScreen = () => {
  const { t } = useTranslation("tools/pro");
  const { authUser, refreshAuthUser } = useAuth();
  const userIsPro = isProUser(authUser);

  const [offeringsLoading, setOfferingsLoading] = useState(true);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  const loadOfferings = useCallback(async () => {
    setOfferingsLoading(true);

    const offeringPackages = await getOfferings();
    const sortedPackages = [...offeringPackages].sort((a, b) => (PACKAGE_TYPE_ORDER[a.packageType] ?? 99) - (PACKAGE_TYPE_ORDER[b.packageType] ?? 99));
    const annualPackage = sortedPackages.find((pack) => pack.packageType === "ANNUAL");

    setPackages(sortedPackages);
    setSelectedPackage(annualPackage ?? sortedPackages[0] ?? null);
    setOfferingsLoading(false);
  }, []);

  useEffect(() => {
    // Inutile d'interroger RevenueCat si le compte est déjà PRO : la section offres n'est pas
    // affichée dans ce cas (voir le rendu ci-dessous).
    if (userIsPro) {
      setOfferingsLoading(false);
      return;
    }
    loadOfferings();
  }, [loadOfferings, userIsPro]);

  // Réduction affichée sur la carte annuelle, comparée au prix mensuel multiplié par 12 — null si
  // l'une des deux offres manque, ou si le calcul ne donne pas une vraie réduction (≤ 0 %).
  const getDiscountPercent = (pack: PurchasesPackage): number | null => {
    if (pack.packageType !== "ANNUAL") return null;
    const monthlyPackage = packages.find((candidate) => candidate.packageType === "MONTHLY");
    if (!monthlyPackage) return null;

    const yearlyPriceIfMonthly = monthlyPackage.product.price * 12;
    const percent = Math.round((1 - pack.product.price / yearlyPriceIfMonthly) * 100);
    return percent > 0 ? percent : null;
  };

  const handlePurchase = async () => {
    if (!selectedPackage) {
      setErrorMessage(t("errors.noOffer"));
      return;
    }

    if (!authUser) {
      router.push("/auth/login");
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setPurchaseLoading(true);

    const result = await purchasePackage(selectedPackage);

    setPurchaseLoading(false);

    if (result.success) {
      // Récupère le rôle à jour (le backend recalcule "pro" à partir de l'entitlement RevenueCat) :
      // sans ça, authUser.role resterait périmé jusqu'au prochain cycle onAuthStateChanged.
      await refreshAuthUser();
      setSuccessMessage(t("success.purchased"));
      return;
    }

    if ("userCancelled" in result && result.userCancelled) return;

    setErrorMessage(t("errors.purchaseFailed"));
  };

  const handleRestore = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setRestoreLoading(true);

    const isPro = await restorePurchases();

    setRestoreLoading(false);

    if (isPro) {
      await refreshAuthUser();
      setSuccessMessage(t("success.restored"));
      return;
    }

    setErrorMessage(t("errors.restoreFailed"));
  };

  const restoreLink = (
    <TouchableOpacity style={styles.restoreLink} onPress={handleRestore} disabled={restoreLoading}>
      <Text style={styles.restoreLink.text}>{t("header.restore")}</Text>
    </TouchableOpacity>
  );

  const selectedPlanKey = selectedPackage ? PLAN_KEY_BY_PACKAGE_TYPE[selectedPackage.packageType] : undefined;

  return (
    <View style={globalStyles.screen}>
      <ScrollHeader
        title={t("header.compactTitle")}
        image={require("../../../../assets/images/pro/subscription-header.jpg")}
        roundedBottom
        roundedFadeColor={app_colors.primary.main}
      >
        <View style={styles.heroPanel}>
          <Badge text={t("header.badge")} backgroundColor={app_colors.yellow.main} foregroundColor={app_colors.primary.main} />

          <View>
            <Text style={styles.heroPanel.title}>{t("header.title")}</Text>
            <Text style={styles.heroPanel.subtitle}>{t("header.subtitle")}</Text>
          </View>

          {userIsPro ? (
            <View style={styles.emptyOffers}>
              <Text style={styles.emptyOffers.text}>{t("alreadySubscribed.description")}</Text>
              <Button label={t("alreadySubscribed.cta")} variant="info" onPress={() => router.push("/profile")} />
            </View>
          ) : (
            <>
              {offeringsLoading && packages.length === 0 && (
                <ActivityIndicator size="large" color={app_colors.yellow.main} />
              )}

              {!offeringsLoading && packages.length === 0 && (
                <View style={styles.emptyOffers}>
                  <Text style={styles.emptyOffers.text}>{t("offers.loadError")}</Text>
                  <Button label={t("offers.retry")} variant="info" onPress={() => loadOfferings()} />
                </View>
              )}

              {packages.length > 0 && (
                <View style={styles.plansRow}>
                  {packages.map((pack) => {
                    const planKey = PLAN_KEY_BY_PACKAGE_TYPE[pack.packageType];
                    const discountPercent = getDiscountPercent(pack);

                    return (
                      <PricingPlanCard
                        key={pack.identifier}
                        name={planKey ? t(`plans.${planKey}.name`) : pack.product.title}
                        price={pack.product.priceString}
                        note={
                          pack.packageType === "ANNUAL" && pack.product.pricePerMonthString
                            ? t("plans.annual.perMonth", { price: pack.product.pricePerMonthString })
                            : pack.packageType === "MONTHLY"
                              ? t("plans.monthly.noCommitment")
                              : undefined
                        }
                        discountLabel={discountPercent ? t("discount", { percent: discountPercent }) : undefined}
                        selected={selectedPackage?.identifier === pack.identifier}
                        onPress={() => setSelectedPackage(pack)}
                      />
                    );
                  })}
                </View>
              )}

              {selectedPackage && (
                <>
                  <Button
                    label={authUser ? t("cta.subscribe", { plan: selectedPlanKey ? t(`plans.${selectedPlanKey}.name`).toLowerCase() : "" }) : t("cta.register")}
                    icon={ArrowRight}
                    iconPosition="right"
                    onPress={handlePurchase}
                    loading={purchaseLoading}
                  />
                  {authUser && selectedPlanKey && (
                    <Text style={styles.ctaFootnote}>
                      {t("cta.footnote", { price: selectedPackage.product.priceString, period: t(`plans.${selectedPlanKey}.period`) })}
                    </Text>
                  )}
                </>
              )}

              <View style={styles.restoreLinkContainer}>
                {restoreLink}
              </View>

              {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
              {successMessage && <Text style={[styles.errorText, { color: app_colors.white }]}>{successMessage}</Text>}
            </>
          )}
        </View>

        <View style={globalStyles.content}>
          <View style={styles.section}>
            <SectionHeader title={t("included.title")} />
            <View style={styles.includedList}>
              <IconButtonCard icon={Satellite} title={t("included.satellites.title")} subtitle={t("included.satellites.description")} badgeBackgroundColor={app_colors.accent.light} />
              <IconButtonCard icon={Rotate3d} title={t("included.models3d.title")} subtitle={t("included.models3d.description")} badgeBackgroundColor={app_colors.accent.light} />
              {/* <IconButtonCard icon={Camera} title={t("included.photoTools.title")} subtitle={t("included.photoTools.description")} badgeBackgroundColor={app_colors.yellow.light} /> */}
              <IconButtonCard icon={Sun} title={t("included.sunTools.title")} subtitle={t("included.sunTools.description")} badgeBackgroundColor={app_colors.yellow.light} />
              <IconButtonCard icon={BringToFront} title={t("included.transits.title")} subtitle={t("included.transits.description")} badgeBackgroundColor={app_colors.yellow.light} />
              <IconButtonCard icon={Eclipse} title={t("included.eclipse.title")} subtitle={t("included.eclipse.description")} badgeBackgroundColor={app_colors.yellow.light} />
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader title={t("comparison.title")} />
            <ProComparisonTable />
          </View>

          <View style={styles.section}>
            <SectionHeader title={t("faq.title")} />
            <View style={styles.faqList}>
              {FAQ_KEYS.map((key) => (
                <ProFaqItem
                  key={key}
                  question={t(`faq.${key}.question`)}
                  answer={t(`faq.${key}.answer`)}
                  expanded={expandedFaq === key}
                  onToggle={() => setExpandedFaq((current) => (current === key ? null : key))}
                />
              ))}
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity onPress={handleRestore} disabled={restoreLoading}>
              <Text style={styles.footer.link}>{t("restorePurchases")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollHeader>
    </View>
  );
};

export default ProScreen;
