import { ScrollView, Text, TouchableOpacity, View } from "react-native"
import { useEffect, useRef, useState } from "react";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { observatoriesScreenStyles } from "./ObservatoriesScreen.styles";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import ChipsContainer from "../../../components/ChipsContainer/ChipsContainer";
import { LocateFixed, MapPinPlusIcon } from "lucide-react-native";
import { app_colors } from "../../../helpers/variables";
import SwitchButton from "../../../components/inputs/SwitchButton/SwitchButton";
import { useUserDataStore } from "../../../store/userData.store";
import ObservatoryCard from "./ObservatoryCard/ObservatoryCard";
import { globalStyles } from "../../../helpers/globalStyles";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useLocation } from "../../../context/LocationContext";
import SectionHeader from "../../../components/layout/SectionHeader/SectionHeader";

const ObservatoriesScreen = () => {
  const { t } = useTranslation("settings");
  // Lecture GPS brute (pas la position effective) : cet écran centre la carte sur le GPS tant que
  // l'utilisateur n'a aucun observatoire enregistré, indépendamment de activeObservatoryId.
  const { gpsLocation } = useLocation();

  const userObservatories = useUserDataStore((state) => state.observatories);
  const activeObservatoryId = useUserDataStore((state) => state.activeObservatoryId);
  const setActiveObservatoryId = useUserDataStore((state) => state.setActiveObservatoryId);
  const resetUserData = useUserDataStore((state) => state.resetUserData);

  console.log("[ObservatoriesScreen] User Observatories : \n", JSON.stringify(userObservatories, null, 2));
  


  const mapRef = useRef<MapView>(null);
  // Nécessaire depuis que la position GPS est préchargée au démarrage (app/_layout.tsx) :
  // elle peut être déjà en cache quand cet écran se monte, avant même que la vue native de
  // la carte soit prête (mapRef.current encore null) — sans ça, le centrage échoue
  // silencieusement une fois et ne se redéclenche jamais (position.deps ne change plus).
  const [isMapReady, setIsMapReady] = useState(false);

  const [isEnabled, setIsEnabled] = useState(activeObservatoryId === null);
  const toggleGpsUsage = () => {
    if(userObservatories.length === 0){
      console.log("[ObservatoriesScreen] No observatory available, cannot disable GPS usage");
      return;
    }

    setIsEnabled(prev => !prev);
    setActiveObservatoryId(!isEnabled ? null : userObservatories.length > 0 ? userObservatories[0].id : null);
    console.log("[ObservatoriesScreen] "+ (!isEnabled ? "GPS usage enabled" : "GPS usage disabled, using first observatory as active : " + (userObservatories.length > 0 ? userObservatories[0].name : "No observatory available")));
  }

  const handleAddObservatory = () => {
    console.log("Add new observatory button pressed");
    router.push("/settings/observatories/addNewObservatory");
  }

  useEffect(() => {
    if (!isMapReady) return;

    if (userObservatories.length === 1) {
      // fitToCoordinates avec un seul point n'a pas de "spread" à calculer et zoome au maximum
      // (niveau rue) — on préfère ici un delta fixe équivalent à un zoom "niveau ville", cohérent
      // avec celui utilisé ailleurs dans l'app (ex: StepOne.tsx lors d'une recherche/GPS).
      console.log("[ObservatoriesScreen] Centering map on the single observatory: ", userObservatories[0].name);

      mapRef.current?.animateToRegion({
        latitude: userObservatories[0].latitude,
        longitude: userObservatories[0].longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      }, 1000);
    } else if (userObservatories.length > 1) {
      // fitToCoordinates recalcule lui-même le centre et le niveau de zoom nécessaires pour que
      // tous les points donnés soient visibles à l'écran — pas besoin de calculer une région
      // manuellement. Se redéclenche à chaque ajout/suppression d'observatoire.
      console.log("[ObservatoriesScreen] Fitting map to all observatories: ", userObservatories.length);

      mapRef.current?.fitToCoordinates(
        userObservatories.map((observatory) => ({
          latitude: observatory.latitude,
          longitude: observatory.longitude,
        })),
        {
          edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
          animated: true,
        }
      );
    } else if (gpsLocation) {
      console.log("[ObservatoriesScreen] Centering map on GPS location: ", gpsLocation);

      mapRef.current?.animateToRegion({
        latitude: gpsLocation.latitude,
        longitude: gpsLocation.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      }, 1000);
    }
  }, [isMapReady, gpsLocation, userObservatories]);

  return (
    <View style={observatoriesScreenStyles.screen}>
      <ScreenHeader title={t("observatories.screenTitle")} main={false} />
      <ScrollView>
        <View style={observatoriesScreenStyles.content}>
          <View style={observatoriesScreenStyles.mapContainer}>
            <MapView
              ref={mapRef}
              style={observatoriesScreenStyles.mapContainer.map}
              provider={PROVIDER_GOOGLE}
              onMapReady={() => setIsMapReady(true)}

              initialRegion={{
                latitude: 0,
                longitude: 0,
                latitudeDelta: 0.0922,
                longitudeDelta: 0.0421,
              }}

              mapType="standard"
              showsCompass
              showsUserLocation={isEnabled}
              // Sans ça, react-native-maps (New Architecture/Fabric) émet l'event natif
              // "topUserLocationChange" dès que showsUserLocation est actif, mais Fabric ne
              // l'enregistre côté JS que si onUserLocationChange est explicitement fourni — sinon
              // ça plante avec "Unsupported top level event type".
              onUserLocationChange={() => {}}
            >
              {
                userObservatories.length > 0 && userObservatories.map((observatory) => {
                  return (
                    <Marker
                      key={observatory.id}
                      coordinate={{
                        latitude: observatory.latitude,
                        longitude: observatory.longitude,
                      }}
                      title={observatory.name}
                      description={observatory.display_name || ""}
                    />
                  )
                })
              }
            </MapView>

          </View>

          <ChipsContainer
            chips={[
              {
                title: t("observatories.registeredCount"),
                value: userObservatories.length.toString(),
              },
            ]}
          />

          {/* TEMPORARY RESET USER DATA */}
          <TouchableOpacity style={observatoriesScreenStyles.resetUserDataButton} onPress={resetUserData}>
            <Text style={observatoriesScreenStyles.resetUserDataButton.text}>{t("observatories.resetUserDataButton")}</Text>
          </TouchableOpacity>

          <View style={observatoriesScreenStyles.useGpsContainer}>
            <View style={observatoriesScreenStyles.useGpsContainer.content}>
              <LocateFixed color={app_colors.yellow.light} size={24} />
              <View>
                <Text style={observatoriesScreenStyles.useGpsContainer.content.title}>{t("observatories.useCurrentLocation.title")}</Text>
                <Text style={observatoriesScreenStyles.useGpsContainer.content.subtitle}>{t("observatories.useCurrentLocation.subtitle")}</Text>
              </View>
            </View>
            {/* Make a custom switch button component to enable/disable GPS usage */}
            <SwitchButton
              isEnabled={isEnabled}
              onToggle={toggleGpsUsage}
            />
          </View>

          <View style={observatoriesScreenStyles.observatoriesList}>
            <SectionHeader title={t("observatories.listTitle")} subtitle={t("observatories.listSubtitle", {count: userObservatories.length})} />
            {
              userObservatories.length === 0 && (
                <Text style={observatoriesScreenStyles.observatoriesList.emptyListText}>{t("observatories.emptyList")}</Text>
              )
            }
            {
              userObservatories.map((observatory) => (
                <ObservatoryCard key={observatory.id} observatory={observatory} active={observatory.id === activeObservatoryId}/>
              ))
            }

            <TouchableOpacity style={observatoriesScreenStyles.observatoriesList.addObservatoryButton} onPress={handleAddObservatory}>
              <MapPinPlusIcon color={app_colors.accent.main} size={16} />
              <Text style={observatoriesScreenStyles.observatoriesList.addObservatoryButton.text}>{t("observatories.addButton")}</Text>
            </TouchableOpacity>
          </View>

        </View>
      </ScrollView>
    </View>
  )
}

export default ObservatoriesScreen;