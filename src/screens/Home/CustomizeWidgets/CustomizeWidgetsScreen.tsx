import { useMemo, useRef } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import SwitchButton from "../../../components/inputs/SwitchButton/SwitchButton";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors } from "../../../helpers/variables";
import { useUserDataStore } from "../../../store/userData.store";
import { mergeHomeWidgetPreferences } from "../../../types/widgets/HomeWidget";
import type { HomeWidgetPreference, HomeWidgetSize, SatelliteWidgetChoice } from "../../../types/widgets/HomeWidget";
import { HOME_WIDGETS_REGISTRY } from "../../../helpers/widgets/widgetsRegistry";
import DraggableWidgetRow from "./components/DraggableWidgetRow/DraggableWidgetRow";
import { customizeWidgetsScreenStyles as styles } from "./CustomizeWidgetsScreen.styles";

// Espace entre les lignes dans la ScrollView : repris tel quel dans le calcul de l'index de dépose
// du glisser-déposer (doit rester cohérent avec le `gap` du contentContainerStyle plus bas).
const ROW_GAP = 8;

// Active/désactive et réordonne les widgets de l'accueil (voir WidgetGrid). Réordonnancement par
// glisser-déposer (poignée dédiée, voir DraggableWidgetRow) — react-native-gesture-handler et
// react-native-reanimated sont déjà installés (dépendances transitives d'expo-router), pas besoin
// de nouvelle dépendance native ni de reconstruire le dev client.
const CustomizeWidgetsScreen = () => {
  const { t } = useTranslation("home/widgets");
  const homeWidgets = useUserDataStore((state) => state.homeWidgets);
  const setHomeWidgets = useUserDataStore((state) => state.setHomeWidgets);

  // Comble les ids manquants (widget ajouté au registre depuis la dernière ouverture de cet
  // écran) : toujours la liste complète des widgets connus, jamais un sous-ensemble périmé.
  const preferences = useMemo(() => mergeHomeWidgetPreferences(homeWidgets), [homeWidgets]);

  const applyChange = (next: HomeWidgetPreference[]) => setHomeWidgets(next);

  const toggle = (index: number) => {
    const next = preferences.map((pref, i) => (i === index ? { ...pref, enabled: !pref.enabled } : pref));
    applyChange(next);
  };

  // Hauteur réelle de chaque ligne, dans l'ordre affiché actuel (pas uniforme : bloc satellite
  // ISS/CSS en plus pour certaines) — alimentée par l'onLayout de chaque DraggableWidgetRow,
  // utilisée uniquement au relâchement du glisser pour situer l'index de dépose.
  const rowHeightsRef = useRef<number[]>([]);
  const handleRowLayout = (index: number, height: number) => {
    rowHeightsRef.current[index] = height;
  };

  const reorder = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const next = [...preferences];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    applyChange(next);
  };

  // Les autres lignes ne bougent pas visuellement pendant le glisser (seule la ligne tenue est
  // translatée) : leurs positions d'origine restent donc valables pour calculer où la ligne
  // glissée a été lâchée. L'index cible est le nombre de lignes (hors celle glissée) dont le
  // centre se trouve au-dessus du centre de la ligne glissée après translation.
  const handleDragEnd = (fromIndex: number, translationY: number) => {
    const heights = rowHeightsRef.current;

    const offsets: number[] = [];
    let cumulative = 0;
    for (let i = 0; i < heights.length; i += 1) {
      offsets[i] = cumulative;
      cumulative += (heights[i] ?? 0) + ROW_GAP;
    }

    const draggedCenter = offsets[fromIndex] + (heights[fromIndex] ?? 0) / 2 + translationY;

    let targetIndex = 0;
    for (let i = 0; i < heights.length; i += 1) {
      if (i === fromIndex) continue;
      const rowCenter = offsets[i] + (heights[i] ?? 0) / 2;
      if (rowCenter < draggedCenter) targetIndex += 1;
    }

    reorder(fromIndex, targetIndex);
  };

  // Retappuyer sur la station déjà choisie revient au comportement par défaut du widget (ISS, ou
  // le satellite suivi en PRO) plutôt que de rester bloqué sur un choix explicite.
  const setSatelliteChoice = (index: number, choice: SatelliteWidgetChoice) => {
    const next = preferences.map((pref, i) =>
      i === index ? { ...pref, satelliteChoice: pref.satelliteChoice === choice ? undefined : choice } : pref
    );
    applyChange(next);
  };

  // Permet de combler les trous que packWidgets laisse parfois dans la grille (ex: un 1x1 seul en
  // fin de liste, à côté d'une case vide) en agrandissant ce widget-là plutôt que d'imposer un
  // réarrangement automatique qui changerait l'ordre choisi par l'utilisateur.
  const setWidgetSize = (index: number, size: HomeWidgetSize) => {
    const next = preferences.map((pref, i) => (i === index ? { ...pref, size } : pref));
    applyChange(next);
  };

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("customize.title")} main={false} />
      {/* `globalStyles.content` a `flex: 1` : sur un `contentContainerStyle`, ça fige la hauteur du
          conteneur sur celle du ScrollView et désactive le scroll dès que la liste dépasse l'écran
          (même piège déjà évité ailleurs via `globalStyles.screen.content`, qui n'a pas ce flex). */}
      <ScrollView contentContainerStyle={[globalStyles.screen.content, { gap: ROW_GAP }]}>
        <Text style={styles.subtitle}>{t("customize.subtitle")}</Text>

        {preferences.map((pref, index) => {
          const widget = HOME_WIDGETS_REGISTRY.find((entry) => entry.id === pref.id);
          if (!widget) return null;
          const Icon = widget.icon;
          const effectiveSize = pref.size ?? widget.size;

          return (
            <DraggableWidgetRow
              key={pref.id}
              index={index}
              onMeasure={handleRowLayout}
              onDragEnd={handleDragEnd}
              style={[styles.card, !pref.enabled && styles.rowDisabled]}
            >
              {(handle) => (
                <>
                  <View style={styles.row}>
                    <View style={styles.badge}>
                      <Icon size={18} color={app_colors.accent.main} />
                    </View>

                    <View style={styles.info}>
                      <Text style={styles.title}>{t(widget.titleKey)}</Text>
                      <Text style={styles.sizeLabel}>{t(`customize.sizeLabel.${effectiveSize}`)}</Text>
                    </View>

                    {handle}

                    <SwitchButton isEnabled={pref.enabled} onToggle={() => toggle(index)} />
                  </View>

                  <View style={styles.widgetConfig}>
                    <Text style={styles.widgetConfigLabel}>{t("customize.resizeLabel")}</Text>
                    <View style={styles.choiceRow}>
                      {(["1x1", "2x1", "1x2", "2x2"] as const).map((size) => (
                        <TouchableOpacity
                          key={size}
                          style={[styles.choiceChip, effectiveSize === size && styles.choiceChipActive]}
                          onPress={() => setWidgetSize(index, size)}
                        >
                          <Text style={[styles.choiceChipText, effectiveSize === size && styles.choiceChipTextActive]}>
                            {t(`customize.sizeLabel.${size}`)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {pref.id === "nextSatellitePass" && (
                    <View style={styles.widgetConfig}>
                      <Text style={styles.widgetConfigLabel}>{t("customize.satelliteChoice.label")}</Text>
                      <View style={styles.choiceRow}>
                        {(["iss", "css"] as const).map((choice) => (
                          <TouchableOpacity
                            key={choice}
                            style={[styles.choiceChip, pref.satelliteChoice === choice && styles.choiceChipActive]}
                            onPress={() => setSatelliteChoice(index, choice)}
                          >
                            <Text
                              style={[styles.choiceChipText, pref.satelliteChoice === choice && styles.choiceChipTextActive]}
                            >
                              {t(`customize.satelliteChoice.${choice}`)}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                </>
              )}
            </DraggableWidgetRow>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default CustomizeWidgetsScreen;
