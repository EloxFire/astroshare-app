import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { toolsList } from "../../../../../helpers/tools/tools";
import { PRO_COMPARISON_TOOL_IDS } from "../../../../../helpers/tools/proComparisonTable";
import { proComparisonTableStyles as styles } from "./ProComparisonTable.styles";

// Tableau "Gratuit ou PRO" : une ligne par id de PRO_COMPARISON_TOOL_IDS (ordre + sélection des
// outils affichés), avec un texte libre par outil et par colonne (tools/pro:comparison.access.<id>)
// — chaque outil peut avoir sa propre nuance ("ISS/CSS" → "Illimité", "10 modèles" → "30 modèles"...),
// pas seulement "Oui/Non" selon son `access`. Modifier la liste des outils se fait dans
// proComparisonTable.ts, modifier un texte affiché dans les fichiers de traduction tools/pro.
const ProComparisonTable = () => {
  const { t } = useTranslation(["tools", "tools/pro"]);

  const rows = PRO_COMPARISON_TOOL_IDS.map((toolId) => toolsList.find((tool) => tool.id === toolId))
    .filter((tool): tool is NonNullable<typeof tool> => tool !== undefined);

  return (
    <View style={styles.table}>
      <View style={styles.headerRow}>
        <View style={styles.headerRow.label} />
        <Text style={styles.headerRow.free}>{t("comparison.columns.free", { ns: "tools/pro" })}</Text>
        <Text style={styles.headerRow.pro}>{t("comparison.columns.pro", { ns: "tools/pro" })}</Text>
      </View>

      {rows.map((tool) => (
        <View key={tool.id} style={styles.row}>
          <Text style={styles.row.label} numberOfLines={1}>{t(`names.${tool.id}`, { ns: "tools" })}</Text>
          <Text style={styles.row.value}>{t(`comparison.access.${tool.id}.free`, { ns: "tools/pro" })}</Text>
          <Text style={styles.row.proValue}>{t(`comparison.access.${tool.id}.pro`, { ns: "tools/pro" })}</Text>
        </View>
      ))}
    </View>
  );
};

export default ProComparisonTable;
