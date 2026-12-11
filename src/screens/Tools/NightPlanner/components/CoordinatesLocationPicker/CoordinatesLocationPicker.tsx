import { useRef, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LocateFixed, Search, Check } from "lucide-react-native";
import MapView, { PROVIDER_GOOGLE } from "react-native-maps";
import MapTargetMarker from "../../../../../components/MapTargetMarker/MapTargetMarker";
import { InputWithIcon } from "../../../../../components/inputs/InputWithIcon/InputWithIcon";
import Badge from "../../../../../components/Badges/Badge/Badge";
import { coordinatesLocationPickerStyles } from "./CoordinatesLocationPicker.styles";
import { app_colors } from "../../../../../helpers/variables";
import { useLocation } from "../../../../../context/LocationContext";
import type { GpsLocation } from "../../../../../types/gpsLocation";

const DEFAULT_REGION_DELTA = { latitudeDelta: 0.0922, longitudeDelta: 0.0421 };
// Paris, même repli que AddNewObservatory/StepOne quand ni `value` ni la position GPS ne sont
// encore connus (premier rendu de la carte).
const FALLBACK_REGION = { latitude: 48.856724859667835, longitude: 2.349875271320343 };

type CoordinatesLocationPickerProps = {
  value: GpsLocation | null;
  onChange: (location: GpsLocation) => void;
};

// Choix d'un lieu par coordonnées : carte tactile + recherche de ville + saisie manuelle lat/lon,
// avec un raccourci "position GPS actuelle" — même esprit que StepOne (AddNewObservatory), réduit
// aux seuls champs de localisation (pas de nom/altitude/équipements, propres à un observatoire).
const CoordinatesLocationPicker = ({ value, onChange }: CoordinatesLocationPickerProps) => {
  const { t } = useTranslation("tools/nightPlanner/screen");
  const { fetchGpsLocation, fetchLocation, gpsLocation, gpsLoading, searchLoading } = useLocation();
  const mapRef = useRef<MapView>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [latitudeText, setLatitudeText] = useState(value ? value.latitude.toFixed(5) : "");
  const [longitudeText, setLongitudeText] = useState(value ? value.longitude.toFixed(5) : "");

  const animateTo = (latitude: number, longitude: number) => {
    mapRef.current?.animateToRegion({ latitude, longitude, ...DEFAULT_REGION_DELTA }, 1000);
  };

  const applyLocation = (location: GpsLocation) => {
    onChange(location);
    setLatitudeText(location.latitude.toFixed(5));
    setLongitudeText(location.longitude.toFixed(5));
    animateTo(location.latitude, location.longitude);
  };

  const handleMapPress = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    const location = await fetchLocation(`${latitude}::${longitude}`);
    if (location) applyLocation(location);
  };

  const handleUseGps = async () => {
    const location = await fetchGpsLocation();
    if (location) applyLocation(location);
  };

  const handleSearch = async () => {
    if (searchQuery.trim() === "") return;
    const location = await fetchLocation(searchQuery);
    if (location) applyLocation(location);
  };

  // Les champs lat/lon ne touchent `value` qu'ici, pas à chaque frappe (onChangeText se contente de
  // mettre à jour le texte local) : évite d'appeler l'API de géocodage à chaque caractère tapé.
  const handleConfirmManualCoordinates = async () => {
    const latitude = parseFloat(latitudeText.replace(",", "."));
    const longitude = parseFloat(longitudeText.replace(",", "."));
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return;

    const location = await fetchLocation(`${latitude}::${longitude}`);
    if (location) applyLocation(location);
  };

  return (
    <View style={coordinatesLocationPickerStyles.container}>
      <TouchableOpacity disabled={gpsLoading} style={coordinatesLocationPickerStyles.gpsButton} onPress={handleUseGps}>
        {gpsLoading ? (
          <ActivityIndicator size="small" color={app_colors.white} />
        ) : (
          <LocateFixed size={16} color={app_colors.white} />
        )}
        <Text style={coordinatesLocationPickerStyles.gpsButton.text}>{t("where.useCurrentPosition")}</Text>
      </TouchableOpacity>

      <View style={coordinatesLocationPickerStyles.mapContainer}>
        <MapView
          ref={mapRef}
          style={coordinatesLocationPickerStyles.mapContainer.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={{
            latitude: value?.latitude ?? gpsLocation?.latitude ?? FALLBACK_REGION.latitude,
            longitude: value?.longitude ?? gpsLocation?.longitude ?? FALLBACK_REGION.longitude,
            ...DEFAULT_REGION_DELTA,
          }}
          mapType="standard"
          onPress={handleMapPress}
          rotateEnabled={false}
        >
          {value && <MapTargetMarker coordinate={{ latitude: value.latitude, longitude: value.longitude }} title={value.name} />}
        </MapView>
      </View>

      <InputWithIcon
        fill
        icon={Search}
        placeholder={t("where.searchPlaceholder")}
        value={searchQuery}
        onChangeText={setSearchQuery}
        action={handleSearch}
      />

      <View style={coordinatesLocationPickerStyles.coordsRow}>
        <InputWithIcon
          fill
          label={t("where.latitude")}
          value={latitudeText}
          onChangeText={setLatitudeText}
          action={handleConfirmManualCoordinates}
          keyboardType="numeric"
        />
        <InputWithIcon
          fill
          label={t("where.longitude")}
          value={longitudeText}
          onChangeText={setLongitudeText}
          action={handleConfirmManualCoordinates}
          keyboardType="numeric"
        />
        <TouchableOpacity disabled={searchLoading} style={coordinatesLocationPickerStyles.coordsRow.confirmButton} onPress={handleConfirmManualCoordinates}>
          {searchLoading ? <ActivityIndicator size="small" color={app_colors.white} /> : <Check size={16} color={app_colors.white} />}
        </TouchableOpacity>
      </View>

      {value && (
        <View style={coordinatesLocationPickerStyles.selectedSummary}>
          <Text style={coordinatesLocationPickerStyles.selectedSummary.name} numberOfLines={1}>
            {value.name ?? t("where.unknownPlace")}
          </Text>
          {value.light_pollution && (
            <Badge
              text={`Bortle ${value.light_pollution.bortle}`}
              backgroundColor={app_colors.bortleScale[value.light_pollution.bortle as keyof typeof app_colors.bortleScale]}
              foregroundColor={app_colors.white}
            />
          )}
        </View>
      )}
    </View>
  );
};

export default CoordinatesLocationPicker;
