import * as Notifications from "expo-notifications";
import { SchedulableTriggerInputTypes } from "expo-notifications";
import { Platform } from "react-native";

let handlerConfigured = false;

// Demande la permission OS si besoin et configure le channel Android par défaut — partagé par les
// rappels locaux (lancements, APOD) et par usePushNotifications (même permission OS pour les deux).
export const ensureNotificationPermission = async (): Promise<boolean> => {
  if (!handlerConfigured) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    handlerConfigured = true;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  const finalStatus = existingStatus === "granted" ? existingStatus : (await Notifications.requestPermissionsAsync()).status;

  if (finalStatus !== "granted") return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  return true;
};

interface LocalNotificationContent {
  title: string;
  body: string;
  date: Date;
  data?: Record<string, unknown>;
}

// Retourne l'id de la notification programmée (à garder, voir ScheduledNotification), ou null si
// la permission a été refusée ou si la programmation échoue — à l'appelant de décider du message
// d'erreur affiché (Alert.alert, pas de toast générique en V3).
export const scheduleLocalNotification = async ({ title, body, date, data }: LocalNotificationContent): Promise<string | null> => {
  const canSchedule = await ensureNotificationPermission();
  if (!canSchedule) return null;

  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, data: data ?? {} },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date },
    });
  } catch (error) {
    console.error("[localNotifications] Unable to schedule notification:", error);
    return null;
  }
};

export const cancelLocalNotification = async (notificationId: string): Promise<void> => {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
};
