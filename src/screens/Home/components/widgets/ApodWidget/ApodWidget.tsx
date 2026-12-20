import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { CameraIcon, PlayCircle } from "lucide-react-native";
import WidgetCard from "../../../../../components/widgets/WidgetCard/WidgetCard";
import { getCurrentApod } from "../../../../../helpers/api/apod/apod";
import type { Apod } from "../../../../../types/apod/Apod";
import { app_colors } from "../../../../../helpers/variables";
import { apodWidgetStyles as styles } from "./ApodWidget.styles";

// `hdurl ?? url` (même ordre de repli que ApodScreen) : `url` seul est parfois vide/cassé pour
// certains posts alors que `hdurl` est fiable — vérifié en pratique (vignette qui ne s'affichait
// jamais avec `url` seul). La photo sert de fond plein cadre à la carte entière (voir
// `backgroundImage` sur WidgetCard). Une vidéo (media_type "video") n'a pas d'image fixe à
// afficher : pas de fond dans ce cas, juste une icône "lecture" sur le fond neutre du widget.
const ApodWidget = () => {
  const { t } = useTranslation("home/widgets");
  const [apod, setApod] = useState<Apod | null>(null);

  useFocusEffect(
    useCallback(() => {
      getCurrentApod().then(setApod);
    }, [])
  );

  const isImage = apod?.media_type === "image";

  return (
    <WidgetCard
      title={t("apod.title")}
      icon={CameraIcon}
      onPress={() => router.push("/tools/apod", { withAnchor: true })}
      backgroundImage={isImage ? { uri: apod.hdurl ?? apod.url } : undefined}
    >
      <View style={styles.body}>
        {apod?.media_type === "video" && (
          <View style={styles.videoPlaceholder}>
            <PlayCircle size={28} color={app_colors.primary.medium} />
          </View>
        )}
        {isImage && (
          <>
            <Text style={styles.title} numberOfLines={2}>
              {apod.title}
            </Text>
            <Text style={styles.credit} numberOfLines={2}>
              {apod.credit ? `© ${apod.credit}` : t("apod.unknownCredit")}
            </Text>
          </>
        )}
      </View>
    </WidgetCard>
  );
};

export default ApodWidget;
