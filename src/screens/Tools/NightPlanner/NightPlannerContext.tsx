import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useUserDataStore } from "../../../store/userData.store";
import { useLocation } from "../../../context/LocationContext";
import { useAppUnits } from "../../../hooks/useAppUnits";
import { useNightPlan, type NightPlanError } from "../../../hooks/useNightPlan";
import { getAstronomicalNightWindow, type AstronomicalNightWindow } from "../../../helpers/astrometry/night/nightWindow";
import { getMidEveningShortcut } from "../../../helpers/nightPlanner/nightRange";
import { resolveObserver } from "../../../helpers/nightPlanner/resolveObserver";
import { buildPlanLabel, serializePlanForStorage, deserializeSavedPlan } from "../../../helpers/nightPlanner/persistPlan";
import { formatLocationLabel } from "../../../helpers/format";
import type { PlannerSettings } from "../../../types/nightPlanner/PlannerSettings";
import type { VisualPlan } from "../../../types/nightPlanner/VisualPlan";
import type { AstrophotoPlan } from "../../../types/nightPlanner/AstrophotoPlan";
import type { SavedNightPlan } from "../../../types/nightPlanner/SavedNightPlan";

export type NightPlannerStep = "library" | "form" | "visual" | "astrophoto";

const createDefaultDraft = (): PlannerSettings => {
  const now = new Date();
  return {
    location: null,
    date: now,
    // Repli temporaire avant que la fenêtre de nuit astronomique du lieu soit connue (voir l'effet
    // d'initialisation ci-dessous, qui la remplace par un créneau "cœur de soirée" dès que possible.
    nightRange: { start: now, end: new Date(now.getTime() + 3 * 60 * 60 * 1000) },
    adaptToWeather: true,
    gearComboId: null,
    minutesPerObject: 15,
    maxObjects: 8,
    minAltitudeDeg: 20,
    maxMagnitude: 10,
    objectTypes: ["galaxies", "nebulae", "openClusters", "globularClusters", "planets"],
    mode: "visual",
    subExposureSeconds: 60,
  };
};

interface NightPlannerContextValue {
  step: NightPlannerStep;
  goToForm: () => void;
  goToLibrary: () => void;

  draft: PlannerSettings;
  updateDraft: (patch: Partial<PlannerSettings>) => void;
  // Libellé du lieu choisi (nom d'observatoire, ou coordonnées) — affiché en surtitre des écrans
  // résultat, et déjà utilisé en interne pour le libellé auto-généré des plans enregistrés.
  locationLabel: string;
  // Fenêtre de nuit astronomique du lieu/jour choisis dans le brouillon, recalculée en direct —
  // `null` tant que le lieu n'est pas résolu, ou si le Soleil ne descend jamais sous -18° ce jour-là.
  nightWindow: AstronomicalNightWindow | null;

  plan: VisualPlan | AstrophotoPlan | null;
  isGenerating: boolean;
  generationError: NightPlanError | null;
  generatePlan: () => Promise<void>;

  isCurrentPlanSaved: boolean;
  savePlan: () => string | null;
  savedPlans: SavedNightPlan[];
  loadSavedPlan: (saved: SavedNightPlan) => void;
  deleteSavedPlan: (id: string) => void;
}

const NightPlannerContext = createContext<NightPlannerContextValue | null>(null);

export const useNightPlanner = (): NightPlannerContextValue => {
  const context = useContext(NightPlannerContext);
  if (!context) throw new Error("useNightPlanner doit être utilisé à l'intérieur d'un NightPlannerProvider");
  return context;
};

// État du wizard (bibliothèque / formulaire / résultat) + brouillon de réglages + plan calculé ou
// chargé — même esprit qu'AddObservatoryFormContext. Le moteur de calcul reste entièrement pur
// (src/helpers/nightPlanner/, src/hooks/useNightPlan.ts) : ce contexte ne fait qu'orchestrer son
// appel et la persistance (store), jamais de logique de calcul ici.
export const NightPlannerProvider = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation("tools/nightPlanner/library");
  const { formatDate } = useAppUnits();
  const observatories = useUserDataStore((state) => state.observatories);
  const savedPlans = useUserDataStore((state) => state.nightPlans);
  const addNightPlan = useUserDataStore((state) => state.addNightPlan);
  const removeNightPlan = useUserDataStore((state) => state.removeNightPlan);
  const { isUsingObservatory, activeObservatory, gpsLocation } = useLocation();
  const { generatePlan: runGeneratePlan, isLoading: isGenerating, error: generationError } = useNightPlan();

  const [step, setStep] = useState<NightPlannerStep>(() => (savedPlans.length > 0 ? "library" : "form"));
  const [draft, setDraft] = useState<PlannerSettings>(createDefaultDraft);
  const [plan, setPlan] = useState<VisualPlan | AstrophotoPlan | null>(null);
  const [currentSavedPlanId, setCurrentSavedPlanId] = useState<string | null>(null);

  // Lieu par défaut : celui déjà effectif pour le reste de l'app (observatoire actif, sinon GPS),
  // posé une seule fois dès qu'il devient disponible — jamais si l'utilisateur a déjà choisi un
  // lieu dans le formulaire (location !== null).
  useEffect(() => {
    if (draft.location !== null) return;
    if (isUsingObservatory && activeObservatory) {
      setDraft((previous) => ({ ...previous, location: { kind: "observatory", observatoryId: activeObservatory.id } }));
    } else if (gpsLocation) {
      setDraft((previous) => ({ ...previous, location: { kind: "coordinates", location: gpsLocation } }));
    }
  }, [isUsingObservatory, activeObservatory, gpsLocation]);

  const observer = useMemo(() => resolveObserver(draft.location, observatories), [draft.location, observatories]);
  const nightWindow = useMemo(() => (observer ? getAstronomicalNightWindow(draft.date, observer) : null), [observer, draft.date]);

  // Plage par défaut ("cœur de soirée") posée une seule fois dès que la fenêtre de nuit devient
  // connue — un `ref` plutôt qu'une comparaison de valeur : sans garde, chaque recalcul de
  // `nightWindow` (lieu encore en train de se résoudre) écraserait un réglage déjà ajusté par
  // l'utilisateur.
  const hasInitializedRangeRef = useRef(false);
  useEffect(() => {
    if (hasInitializedRangeRef.current || !nightWindow) return;
    hasInitializedRangeRef.current = true;
    setDraft((previous) => ({ ...previous, date: nightWindow.start, nightRange: getMidEveningShortcut(nightWindow) }));
  }, [nightWindow]);

  const updateDraft = useCallback((patch: Partial<PlannerSettings>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
  }, []);

  const generatePlanAction = useCallback(async () => {
    const result = await runGeneratePlan(draft);
    if (!result) return;
    setPlan(result);
    setCurrentSavedPlanId(null);
    setStep(draft.mode);
  }, [draft, runGeneratePlan]);

  const locationLabel = useMemo(() => {
    const fallback = t("unknownLocation");
    if (!draft.location) return fallback;
    const location = draft.location;
    if (location.kind === "observatory") {
      const observatory = observatories.find((candidate) => candidate.id === location.observatoryId);
      return observatory ? formatLocationLabel(observatory, fallback) : fallback;
    }
    return formatLocationLabel(location.location, fallback);
  }, [draft.location, observatories, t]);

  // Retourne l'id du plan sauvegardé (nouveau, ou déjà existant si appelé une seconde fois sans
  // changement entre-temps — idempotent) : "Démarrer la session" (PlanActionButtons) en a besoin
  // tout de suite pour naviguer vers AddSession, avant que l'état React (currentSavedPlanId) n'ait
  // pu se propager par un nouveau rendu.
  const savePlanAction = useCallback((): string | null => {
    if (currentSavedPlanId) return currentSavedPlanId;
    if (!plan) return null;
    const label = buildPlanLabel(t("nightOf"), draft.nightRange.start, locationLabel, formatDate);
    const saved = serializePlanForStorage(draft.mode, draft, plan, label);
    addNightPlan(saved);
    setCurrentSavedPlanId(saved.id);
    return saved.id;
  }, [currentSavedPlanId, plan, draft, locationLabel, formatDate, addNightPlan, t]);

  const loadSavedPlanAction = useCallback((saved: SavedNightPlan) => {
    const { settings, plan: loadedPlan } = deserializeSavedPlan(saved);
    setDraft(settings);
    setPlan(loadedPlan);
    setCurrentSavedPlanId(saved.id);
    setStep(saved.mode);
  }, []);

  const deleteSavedPlanAction = useCallback((id: string) => {
    removeNightPlan(id);
    setCurrentSavedPlanId((previous) => (previous === id ? null : previous));
  }, [removeNightPlan]);

  return (
    <NightPlannerContext.Provider
      value={{
        step,
        goToForm: () => setStep("form"),
        goToLibrary: () => setStep("library"),
        draft,
        updateDraft,
        locationLabel,
        nightWindow,
        plan,
        isGenerating,
        generationError,
        generatePlan: generatePlanAction,
        isCurrentPlanSaved: currentSavedPlanId !== null,
        savePlan: savePlanAction,
        savedPlans,
        loadSavedPlan: loadSavedPlanAction,
        deleteSavedPlan: deleteSavedPlanAction,
      }}
    >
      {children}
    </NightPlannerContext.Provider>
  );
};
