import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react-native";
import * as Notifications from "expo-notifications";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors } from "../../../helpers/variables";
import { useUserDataStore } from "../../../store/userData.store";
import { usePushNotifications } from "../../../hooks/usePushNotifications";
import { getPushChannels } from "../../../helpers/api/push/pushDevices";
import { PushChannel } from "../../../types/notifications/PushChannel";
import SwitchInfoCard from "../../../components/cards/SwitchInfoCard/SwitchInfoCard";

const NotificationsScreen = () => {
  const { t } = useTranslation("settings");
  const { requestAndRegister } = usePushNotifications();
  const subscribedChannels = useUserDataStore((state) => state.subscribedChannels);

  // La permission OS est la seule source de vérité : elle peut être révoquée depuis les réglages du
  // système sans que l'app le sache, d'où une revérification à chaque focus plutôt qu'un simple
  // miroir d'état local.
  const [permissionStatus, setPermissionStatus] = useState<Notifications.PermissionStatus | null>(null);
  const [channels, setChannels] = useState<PushChannel[]>([]);
  const [channelsLoading, setChannelsLoading] = useState(true);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      Notifications.getPermissionsAsync().then(({ status }) => setPermissionStatus(status));
    }, [])
  );

  // Liste construite côté Cosmos : chargée une seule fois, pas à chaque focus (elle ne change pas
  // pendant que l'utilisateur est sur cet écran).
  useEffect(() => {
    getPushChannels()
      .then(setChannels)
      .catch((error) => console.error("[NotificationsScreen] Unable to load channels:", error))
      .finally(() => setChannelsLoading(false));
  }, []);

  const handleToggleChannel = async (slug: string) => {
    // L'OS ne reproposera jamais la popup de permission une fois refusée (iOS et Android) : seul
    // un aller dans les réglages système peut encore l'accorder.
    if (permissionStatus === "denied") {
      Alert.alert(t("notifications.permissionDenied.title"), t("notifications.permissionDenied.message"), [
        { text: t("notifications.permissionDenied.cancel"), style: "cancel" },
        { text: t("notifications.permissionDenied.openSettings"), onPress: () => Linking.openSettings() },
      ]);
      return;
    }

    const nextChannels = subscribedChannels.includes(slug)
      ? subscribedChannels.filter((channel) => channel !== slug)
      : [...subscribedChannels, slug];

    setTogglingSlug(slug);
    try {
      const granted = await requestAndRegister(nextChannels);
      const { status } = await Notifications.getPermissionsAsync();
      setPermissionStatus(status);
      if (!granted && status !== "denied") {
        Alert.alert(t("notifications.error.title"), t("notifications.error.message"));
      }
    } catch (error) {
      console.error("[NotificationsScreen] Error updating channel subscription:", error);
      Alert.alert(t("notifications.error.title"), t("notifications.error.message"));
    } finally {
      setTogglingSlug(null);
    }
  };

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("notifications.title")} main={false} />
      <View style={globalStyles.content}>
        <Text style={globalStyles.categoryTitle}>{t("notifications.channels.subtitle")}</Text>

        {channelsLoading ? (
          <ActivityIndicator color={app_colors.accent.main} style={{ marginTop: 20 }} />
        ) : channels.length === 0 ? (
          <Text>{t("notifications.channels.empty")}</Text>
        ) : (
          channels.map((channel) => (
            <SwitchInfoCard
              key={channel.slug}
              title={channel.label}
              variant="light"
              icon={Bell}
              isEnabled={subscribedChannels.includes(channel.slug)}
              onToggle={togglingSlug ? () => {} : () => handleToggleChannel(channel.slug)}
            />
          ))
        )}
      </View>
    </View>
  );
};

export default NotificationsScreen;
