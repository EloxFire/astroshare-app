import { useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Info, X } from "lucide-react-native";
import { app_colors } from "../../../helpers/variables";
import { infoTooltipStyles } from "./InfoTooltip.styles";

interface InfoTooltipProps {
  title: string;
  description: string;
  iconSize?: number;
  iconColor?: string;
  // Id d'une entrée du glossaire (voir src/data/glossary/entries.ts) : si fourni, ajoute un lien
  // "Voir dans le glossaire" sous la description, qui ouvre GlossaryScreen directement sur ce
  // terme (voir le useEffect dédié dans GlossaryScreen.tsx qui lit ce param de route).
  glossaryTermId?: string;
}

// Icône "i" qui ouvre une modale flottante centrée (titre + description), pour expliquer une
// carte sans occuper de place dedans en permanence. Généralise les icônes Info déjà posées sans
// action dans SpaceWeatherScreen.tsx.
const InfoTooltip = ({ title, description, iconSize = 20, iconColor = app_colors.primary.medium, glossaryTermId }: InfoTooltipProps) => {
  const { t } = useTranslation("common");
  const [visible, setVisible] = useState(false);

  const handlePressGlossaryLink = () => {
    setVisible(false);
    router.push(`/tools/astro-glossary?term=${glossaryTermId}`);
  };

  return (
    <>
      <TouchableOpacity onPress={() => setVisible(true)} hitSlop={10}>
        <Info color={iconColor} size={iconSize} />
      </TouchableOpacity>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={infoTooltipStyles.backdrop} onPress={() => setVisible(false)}>
          <Pressable style={infoTooltipStyles.card} onPress={(event) => event.stopPropagation()}>
            <View style={infoTooltipStyles.card.header}>
              <Text style={infoTooltipStyles.card.header.title}>{title}</Text>
              <TouchableOpacity onPress={() => setVisible(false)} hitSlop={10}>
                <X size={18} color={app_colors.primary.medium} />
              </TouchableOpacity>
            </View>
            <Text style={infoTooltipStyles.card.description}>{description}</Text>
            {glossaryTermId && (
              <TouchableOpacity style={infoTooltipStyles.card.glossaryLink} onPress={handlePressGlossaryLink}>
                <Text style={infoTooltipStyles.card.glossaryLink.text}>{t("infoTooltip.glossaryLink")}</Text>
                <ArrowRight size={14} color={app_colors.accent.main} />
              </TouchableOpacity>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default InfoTooltip;
