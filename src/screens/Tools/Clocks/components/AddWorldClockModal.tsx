import { useMemo, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react-native";
import { InputWithIcon } from "../../../../components/inputs/InputWithIcon/InputWithIcon";
import { useLocation } from "../../../../context/LocationContext";
import { useUserDataStore } from "../../../../store/userData.store";
import { getWeather } from "../../../../helpers/api/weather/weather";
import { generateCustomId } from "../../../../helpers/ids";
import { app_colors } from "../../../../helpers/variables";
import { searchWorldCities } from "../../../../data/worldCities";
import { addWorldClockModalStyles as styles } from "./AddWorldClockModal.styles";

interface AddWorldClockModalProps {
  onClose: () => void;
}

/**
 * Recherche libre de ville (pas une liste d'observatoires, voir docs/agents-reference.md) : la
 * géolocalisation par nom (`fetchLocation`) ne renvoie aucun fuseau horaire exploitable, donc une
 * fois la ville trouvée, un second appel à `getWeather` (seule route de l'API qui résout un vrai
 * fuseau IANA, DST compris, pour des coordonnées quelconques) donne le fuseau à enregistrer.
 *
 * Monté par l'écran appelant UNIQUEMENT quand il doit s'afficher (`{visible && <AddWorldClockModal/>}`),
 * comme `AddSatelliteModal` — pas monté en permanence avec un prop `visible` qui bascule : `<Modal>`
 * mesure mal sa mise en page la première fois si on le fait basculer de `visible={false}` à `true`
 * sans le démonter/remonter (constaté en conditions réelles : la feuille se retrouvait coincée tout en
 * bas de l'écran, hors champ visible).
 */
const AddWorldClockModal = ({ onClose }: AddWorldClockModalProps) => {
  const { t } = useTranslation("tools/clocks");
  const { fetchLocation, searchLoading } = useLocation();
  const addWorldClock = useUserDataStore((state) => state.addWorldClock);

  const [query, setQuery] = useState("");
  const [resolvingTimezone, setResolvingTimezone] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Suggestions instantanées (pas d'appel réseau) depuis une liste de grandes villes embarquée dans
  // l'app — voir worldCities.ts. Ne couvre pas tout : la recherche libre (handleSearch, déclenchée
  // par la validation du champ) reste le filet de secours pour une ville absente de cette liste.
  const citySuggestions = useMemo(() => searchWorldCities(query), [query]);

  const addFromCoordinates = async (name: string, latitude: number, longitude: number, country?: string | null, state?: string | null) => {
    setNotFound(false);
    setResolvingTimezone(true);
    const weather = await getWeather(latitude, longitude);
    setResolvingTimezone(false);

    if (!weather?.timezone) {
      setNotFound(true);
      return;
    }

    addWorldClock({
      id: generateCustomId(),
      name,
      country: country ?? null,
      state: state ?? null,
      latitude,
      longitude,
      timezone: weather.timezone,
    });
    onClose();
  };

  const handleSuggestionPress = (suggestionName: string) => {
    const picked = citySuggestions[citySuggestions.map((city) => city.name).indexOf(suggestionName)];
    if (!picked) return;
    addFromCoordinates(picked.name, picked.latitude, picked.longitude);
  };

  const handleSearch = async () => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;
    setNotFound(false);

    const location = await fetchLocation(trimmedQuery);
    if (!location) {
      setNotFound(true);
      return;
    }

    addFromCoordinates(location.name ?? trimmedQuery, location.latitude, location.longitude, location.country, location.state);
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      {/* Une <Modal> RN s'ouvre dans sa propre fenêtre Android (un Dialog), qui n'hérite pas du
          windowSoftInputMode="adjustResize" de l'activité (AndroidManifest.xml) : le système ne
          redimensionne donc rien tout seul, contrairement à un écran normal de l'app. "height" (et
          non "padding", qui ne fait rien sur Android) redimensionne la vue à la main en écoutant la
          hauteur du clavier — ça marche quelle que soit la fenêtre. iOS : padding remonte le panneau. */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>{t("addModal.title")}</Text>

          <InputWithIcon
            icon={Search}
            placeholder={t("addModal.placeholder")}
            value={query}
            onChangeText={setQuery}
            action={handleSearch}
            suggestions={citySuggestions.map((city) => city.name)}
            onSuggestionPress={handleSuggestionPress}
            autoFocus
          />

          {(searchLoading || resolvingTimezone) && (
            <ActivityIndicator size="small" color={app_colors.accent.main} style={styles.loader} />
          )}
          {notFound && !searchLoading && !resolvingTimezone && <Text style={styles.notFound}>{t("addModal.notFound")}</Text>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AddWorldClockModal;
