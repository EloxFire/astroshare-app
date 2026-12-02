import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { formatLocaleNumber } from "../../../../helpers/format";
import { getCatalogObjectSubtitle, getCatalogObjectTitle } from "../../../../helpers/journal/sessions";
import CatalogObjectIcon from "../../../../components/CatalogObjectIcon/CatalogObjectIcon";
import type { CatalogObjectSummary } from "../../../../types/catalog/CatalogObject";
import { searchResultRowStyles } from "./SearchResultRow.styles";

interface SearchResultRowProps {
  object: CatalogObjectSummary;
  onPress: () => void;
  withBorder?: boolean;
  variant?: "light" | "dark";
}

/**
 * Ligne d'un résultat de recherche : pictogramme de catégorie (getCatalogObjectIcon, aucune
 * couleur par catégorie — un seul traitement accent, comme le reste de l'app qui ne colore que ce
 * qui porte un sens réel, ex. Bortle/NOAA), titre/sous-titre (helpers déjà utilisés par le
 * Journal) et magnitude à droite si connue.
 */
const SearchResultRow = ({ object, onPress, withBorder = false, variant = "dark" }: SearchResultRowProps) => {
  const { t, i18n } = useTranslation("search");

  return (
    <TouchableOpacity style={[searchResultRowStyles.row, withBorder && searchResultRowStyles.row.withBorder, variant === "light" && withBorder && searchResultRowStyles.row.withBorderLight]} onPress={onPress}>
      <CatalogObjectIcon object={object} size={45} contentSize={36} />

      <View style={searchResultRowStyles.row.texts}>
        <Text style={[searchResultRowStyles.row.texts.title, variant === "light" && searchResultRowStyles.row.texts.titleLight]} numberOfLines={1}>{getCatalogObjectTitle(object)}</Text>
        <Text style={[searchResultRowStyles.row.texts.subtitle, variant === "light" && searchResultRowStyles.row.texts.subtitleLight]} numberOfLines={1}>{getCatalogObjectSubtitle(object, t)}</Text>
      </View>

      {
        object.magnitude != null && (
          <View style={searchResultRowStyles.row.magnitude}>
            <Text style={[searchResultRowStyles.row.magnitude.value, variant === "light" && searchResultRowStyles.row.magnitude.valueLight]}>{formatLocaleNumber(object.magnitude, i18n.language, 1)}</Text>
            <Text style={[searchResultRowStyles.row.magnitude.caption, variant === "light" && searchResultRowStyles.row.magnitude.captionLight]}>{t("results.magnitude")}</Text>
          </View>
        )
      }
    </TouchableOpacity>
  );
};

export default SearchResultRow;
