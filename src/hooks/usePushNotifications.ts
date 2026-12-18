import { useEffect, useRef } from "react";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { ensureNotificationPermission } from "../helpers/notifications/localNotifications";
import { registerPushDevice, unregisterPushDevice } from "../helpers/api/push/pushDevices";
import { useUserDataStore } from "../store/userData.store";

export interface PushNotificationsApi {
  // Demande la permission OS si besoin, résout le jeton Expo et l'enregistre côté API — appelé
  // explicitement par NotificationsScreen (jamais au premier montage sans action de l'utilisateur,
  // voir app/_layout.tsx) et silencieusement au démarrage si déjà enregistré (rafraîchit le jeton).
  // channels, si fourni, remplace entièrement l'abonnement côté API et est persisté dans le store ;
  // omis (réenregistrement silencieux), l'abonnement existant est envoyé tel quel (heartbeat, voir
  // registerPushDevice).
  requestAndRegister: (channels?: string[]) => Promise<boolean>;
  unregister: () => Promise<void>;
}

// Monté une seule fois dans app/_layout.tsx : écoute les notifications reçues/tapées pendant toute
// la durée de vie de l'app, indépendamment de l'état d'enregistrement (une notification locale,
// par ex. un rappel de lancement, doit s'afficher même sans jeton push distant).
export const usePushNotifications = (): PushNotificationsApi => {
  const expoPushToken = useUserDataStore((state) => state.expoPushToken);
  const setExpoPushToken = useUserDataStore((state) => state.setExpoPushToken);
  const setPushDeviceRegistered = useUserDataStore((state) => state.setPushDeviceRegistered);
  const setSubscribedChannels = useUserDataStore((state) => state.setSubscribedChannels);

  const notificationListener = useRef<Notifications.EventSubscription | undefined>(undefined);
  const responseListener = useRef<Notifications.EventSubscription | undefined>(undefined);

  useEffect(() => {
    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      console.log("[usePushNotifications] Notification received:", notification);
    });

    // Pas d'ouverture d'écran au tap pour cette v1 (hors périmètre, voir docs/agents-reference.md) :
    // juste un log, pour garder le point d'extension sans deviner une navigation pour l'instant.
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      console.log("[usePushNotifications] Notification tapped:", response);
    });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  const requestAndRegister = async (channels?: string[]): Promise<boolean> => {
    if (!Device.isDevice) {
      console.log("[usePushNotifications] Must use a physical device for push notifications");
      return false;
    }

    const granted = await ensureNotificationPermission();
    if (!granted) return false;

    const token = (await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    })).data;

    // Pas de channels fourni (ex: réenregistrement silencieux au démarrage) : on renvoie
    // l'abonnement déjà persisté tel quel, pour ne pas le réinitialiser à vide côté API.
    const channelsToSend = channels ?? useUserDataStore.getState().subscribedChannels;
    await registerPushDevice(token, Platform.OS === "ios" ? "ios" : "android", Constants.expoConfig?.version ?? "0.0.0", channelsToSend);

    setExpoPushToken(token);
    setPushDeviceRegistered(true);
    if (channels !== undefined) {
      setSubscribedChannels(channels);
    }
    return true;
  };

  const unregister = async (): Promise<void> => {
    if (expoPushToken) {
      await unregisterPushDevice(expoPushToken);
    }
    setExpoPushToken(null);
    setPushDeviceRegistered(false);
    setSubscribedChannels([]);
  };

  return { requestAndRegister, unregister };
};
