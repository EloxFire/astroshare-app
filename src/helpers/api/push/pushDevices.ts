import { PushChannel } from "../../../types/notifications/PushChannel";

// Routes publiques /v3/push (pas de header Authorization, voir usePushNotifications) :
// l'audience est faite d'appareils, pas de comptes Astroshare.
//
// channels absent : l'abonnement existant côté API n'est pas touché (upsert "heartbeat", ex: le
// réenregistrement silencieux au démarrage). channels présent (même []) : remplace entièrement la
// liste côté API — l'app doit toujours envoyer l'état complet des interrupteurs, jamais un diff.
export const registerPushDevice = async (
  token: string,
  platform: "ios" | "android",
  appVersion: string,
  channels?: string[]
): Promise<void> => {
  const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/push/devices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, platform, appVersion, ...(channels !== undefined ? { channels } : {}) }),
  });

  if (!response.ok) {
    throw new Error(`[pushDevices] Failed to register device: ${response.status}`);
  }
};

export const unregisterPushDevice = async (token: string): Promise<void> => {
  const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/push/devices/${encodeURIComponent(token)}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(`[pushDevices] Failed to unregister device: ${response.status}`);
  }
};

// Liste construite côté Cosmos (créée/supprimée par l'équipe produit) : jamais codée en dur ici,
// pour que l'écran "Gérer mes notifications" reflète les channels réellement disponibles.
export const getPushChannels = async (): Promise<PushChannel[]> => {
  const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/push/channels`);

  if (!response.ok) {
    throw new Error(`[pushDevices] Failed to fetch channels: ${response.status}`);
  }

  return response.json();
};
