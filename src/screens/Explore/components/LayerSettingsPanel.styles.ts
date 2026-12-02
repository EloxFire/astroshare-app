import { radius } from "../../../helpers/variables";
import { DARK_GLASS_BG, DARK_GLASS_BORDER, DARK_GLASS_TEXT } from "../../../helpers/planetarium/utils/darkGlass";

// 3 colonnes (comme le panneau de calques de Stellarium, retour utilisateur) : largeur de la carte
// dérivée de la taille d'item plutôt que fixée en dur, pour que grille et carte restent cohérentes
// si ITEM_SIZE change.
const ITEM_SIZE = 70;
const ITEM_GAP = 6;

export const layerSettingsPanelStyles = {
  backdrop: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  card: {
    position: "absolute" as const,
    right: 16,
    width: ITEM_SIZE * 4 + ITEM_GAP * 2 + 16,
    backgroundColor: DARK_GLASS_BG,
    borderRadius: radius.heroCard,
    borderWidth: 1,
    borderColor: DARK_GLASS_BORDER,
    padding: 8,
    display: "flex" as const,
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    justifyContent: "space-between" as const,
    gap: ITEM_GAP,
  },

  // Toggle = opacité du bloc entier (icône + libellé), pas une recoloration séparée des deux : même
  // mécanique visuelle que le panneau de calques de Stellarium (référence utilisateur).
  item: {
    width: ITEM_SIZE,
    paddingVertical: 10,
    display: "flex" as const,
    flexDirection: "column" as const,
    alignItems: "center" as const,
    gap: 6,

    inactive: {
      opacity: 0.4,
    },

    // ZTNatureRegular (pas DMMonoRegular) : une police mono pour 7 courts libellés de catégorie
    // côte à côte est répétitif/pas adaptée (retour utilisateur) — DM Mono reste pour les lectures
    // techniques/numériques (dates, coordonnées, voir TimeControlPanel/ObjectSelectionSheet).
    title: {
      fontFamily: "ZTNatureRegular",
      fontSize: 10,
      lineHeight: 10 * 1.3,
      color: DARK_GLASS_TEXT,
      textAlign: "center" as const,
    },
  },
};
