export type ScheduledNotification = {
  notificationId: string;
  // Utilisé uniquement par LaunchDetailsScreen, pour savoir quel badge de délai est actif —
  // absent pour un rappel sans choix de délai (ex: FutureApodScreen, notifié à une heure fixe).
  offsetMinutes?: number;
};
