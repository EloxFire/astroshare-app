import { Compass, Frame, LucideIcon, Moon, Sparkles, Sun, Target } from "lucide-react-native";

// Les catégories n'ont pas d'icône côté API (seulement coverAssetId, une photo — voir le contrat
// Ressources) : pour les puces compactes (grille de catégories, lignes "récemment ajoutées"), on
// choisit une icône par position plutôt que par slug — un slug codé en dur casserait (repli
// silencieux sur une icône générique) dès que Cosmos ajoute une catégorie imprévue.
const CATEGORY_ICONS: LucideIcon[] = [Sparkles, Target, Compass, Frame, Sun, Moon];

export const getCategoryIcon = (categoryIndex: number): LucideIcon =>
  CATEGORY_ICONS[categoryIndex % CATEGORY_ICONS.length];
