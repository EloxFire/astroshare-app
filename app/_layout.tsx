import '../src/i18n';
import { useEffect } from 'react';
import { Tabs, useSegments } from 'expo-router';
import { View } from 'react-native';
import { House, Settings, Search, Telescope, LayoutGrid } from 'lucide-react-native';
import { app_colors, flattenOpacity } from '../src/helpers/variables';
import { PlatformPressable } from 'expo-router/build/react-navigation';
import { useAppFonts } from '../src/hooks/useAppFonts';
import { useI18nReady } from '../src/i18n/useI18nReady';
import { useTranslation } from 'react-i18next';
import { LocationProvider } from '../src/context/LocationContext';
import { WeatherDataProvider } from '../src/context/WeatherDataContext';
import { AuthContextProvider } from '../src/context/AuthContext';
import { configureRevenueCat } from '../src/helpers/revenuecat';
import relativeTime from 'dayjs/plugin/relativeTime';
import dayjs from 'dayjs';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { usePushNotifications } from '../src/hooks/usePushNotifications';
import { useUserDataStore } from '../src/store/userData.store';
import { getPushChannels } from '../src/helpers/api/push/pushDevices';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../src/helpers/api/queryClient';

dayjs.extend(relativeTime);

export default function RootLayout() {
  const [fontsLoaded] = useAppFonts();
  const i18nReady = useI18nReady();
  const { t } = useTranslation();
  const segments = useSegments();
  const { requestAndRegister } = usePushNotifications();
  const pushDeviceRegistered = useUserDataStore((state) => state.pushDeviceRegistered);
  const pushOnboardingDone = useUserDataStore((state) => state.pushOnboardingDone);
  const setPushOnboardingDone = useUserDataStore((state) => state.setPushOnboardingDone);

  // Une seule fois par lancement de l'app, indépendamment de l'état d'authentification Firebase
  // (RevenueCat gère son propre utilisateur anonyme tant qu'AuthContext ne l'a pas associé à un
  // compte via loginRevenueCat) — voir src/context/AuthContext.tsx.
  useEffect(() => {
    configureRevenueCat();
  }, []);

  // Premier démarrage (pushOnboardingDone à false) : tous les channels disponibles sont activés
  // d'office, sans attendre que l'utilisateur ouvre le réglage Notifications — ce qui déclenche la
  // demande de permission OS dès ce premier lancement. pushOnboardingDone ne passe à true qu'après
  // une tentative effective (permission accordée ou refusée) : si l'appel échoue (ex: pas de
  // réseau), on réessaie au prochain démarrage plutôt que d'abandonner silencieusement.
  // Démarrages suivants (pushOnboardingDone déjà à true) : si l'appareil est déjà enregistré, on
  // rafraîchit juste le jeton Expo (rotation possible) avec l'abonnement existant, sans redemander
  // la permission ni toucher aux channels choisis depuis par l'utilisateur.
  useEffect(() => {
    const bootstrapPushNotifications = async () => {
      if (pushOnboardingDone) {
        if (pushDeviceRegistered) {
          await requestAndRegister();
        }
        return;
      }

      try {
        const channels = await getPushChannels();
        await requestAndRegister(channels.map((channel) => channel.slug));
        setPushOnboardingDone(true);
      } catch (error) {
        console.error('[RootLayout] Unable to complete push notifications onboarding:', error);
      }
    };

    bootstrapPushNotifications();
  }, []);

  if (!fontsLoaded || !i18nReady) {
    return null;
  }

  // Chaque onglet principal est son propre Stack imbriqué (voir ex: app/settings/_layout.tsx) :
  // segments ne contient que le nom de l'onglet (ex: ["settings"]) quand on est sur son écran
  // racine (index.tsx) ; toute navigation dans son Stack ajoute un segment de plus (ex:
  // ["settings", "observatories"]), peu importe la profondeur ensuite. useSegments() est
  // réactif : ce composant se re-rend à chaque changement de route, recalculant tabBarStyle.
  const isTabRootScreen = segments.length <= 1;

  return (
    // Requis par react-native-gesture-handler (ex: pinch-to-zoom de l'image plein écran dans
    // SpaceWeatherScreen) — doit englober tout arbre qui utilise ses gestes, placé ici une fois
    // pour toutes plutôt que dans chaque écran.
    <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
    <AuthContextProvider>
      <LocationProvider>
      <WeatherDataProvider>
        {/* <Toast /> */}
        {/* Pas de <StatusBar> déclaratif ici : il entrerait en conflit avec les appels impératifs
            StatusBar.setStyle(...) faits par les écrans (ScreenHeader, MoonCalendarScreen,
            ApodScreen...) — expo-status-bar ne supporte pas de mélanger les deux approches, le
            composant monté réaffirme son style à chaque render et écrase les appels impératifs. */}
        <Tabs
          screenOptions={{
            tabBarActiveTintColor: app_colors.accent.main,
            // Couleur solide (pas de canal alpha) plutôt que le gris par défaut de React
            // Navigation (une vraie transparence) — même raison que pour les icônes isolées :
            // une transparence réelle fait un effet "multiplicatif" là où les traits du SVG se
            // croisent. La tabBar est blanche par défaut (aucun backgroundColor custom ici).
            tabBarInactiveTintColor: flattenOpacity(app_colors.primary.main, 0.5, app_colors.white),
            headerShown: false,
            tabBarStyle: isTabRootScreen ? { height: 60 } : { display: 'none' },
          }}
          // "history" (pas "order", son défaut précédent) : un onglet masqué sans Stack interne à
          // dépiler (ex: objects/[id], profile) revient alors au dernier onglet réellement visité
          // au back, pas à celui juste avant lui dans la liste ci-dessous — "order" renvoyait tout
          // retour depuis la fiche d'un objet vers Connexion (onglet "auth", juste avant "objects"
          // dans la liste), quel que soit l'onglet de départ réel.
          backBehavior='history'
        >
          <Tabs.Screen name="(home)" options={{
            // Remove android ripple effect on tab press
            headerPressColor: 'transparent',
            title: t('tabs.home'),
            tabBarIcon: ({ color, size }) => (
              <House color={color} size={size} />
            ),
            popToTopOnBlur: true,
            tabBarButton: (props) => ( // this is what i added
              <PlatformPressable
                {...props}
                pressColor="transparent"
                pressOpacity={1}
              />
            ),
          }} />
          <Tabs.Screen name="explore" options={{
            title: t('tabs.explore'),
            tabBarIcon: ({ color, size }) => (
              <Telescope color={color} size={size} />
            ),
            popToTopOnBlur: true,
            // Planétarium plein écran immersif : la navbar masquerait une partie du ciel et de ses
            // contrôles tactiles (pan/pinch jusqu'au bord de l'écran).
            tabBarStyle: { display: "none" },
            tabBarButton: (props) => ( // this is what i added
              <PlatformPressable
                {...props}
                pressColor="transparent"
                pressOpacity={1}
              />
            )
          }} />
          <Tabs.Screen name="search" options={{
            title: ' ',
            tabBarIcon: ({ size, focused }) => (
              <View
                style={{
                  width: size + 35,
                  height: size + 35,
                  borderRadius: (size + 35) / 2,
                  backgroundColor: focused ? app_colors.accent.main : app_colors.primary.main,
                  alignItems: 'center',
                  justifyContent: 'center',
                  // Add glow effect when focused
                  shadowColor: focused ? app_colors.accent.main : app_colors.primary.main,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: focused ? 0.7 : 0,
                  shadowRadius: focused ? 10 : 0,
                }}
              >
                <Search color={app_colors.white} size={size} />
              </View>
            ),
            popToTopOnBlur: true,
            tabBarButton: (props) => ( // this is what i added
              <PlatformPressable
                {...props}
                pressColor="transparent"
                pressOpacity={1}
              />
            ),
          }} />
          <Tabs.Screen name="tools" options={{
            title: t('tabs.tools'),
            tabBarIcon: ({ color, size }) => (
              <LayoutGrid color={color} size={size} />
            ),
            popToTopOnBlur: true,
            tabBarButton: (props) => ( // this is what i added
              <PlatformPressable
                {...props}
                pressColor="transparent"
                pressOpacity={1}
              />
            ),
          }} />
          <Tabs.Screen name="settings" options={{
            title: t('tabs.settings'),
            tabBarIcon: ({ color, size }) => (
              <Settings color={color} size={size} />
            ),
            popToTopOnBlur: true,
            tabBarButton: (props) => ( // this is what i added
              <PlatformPressable
                {...props}
                pressColor="transparent"
                pressOpacity={1}
              />
            ),
          }} />
          <Tabs.Screen name="profile" options={{
            href: null, // hide from tab bar
            // Masque aussi la tabbar elle-même tant qu'on est dans ce groupe : comme tout
            // profile/* est un seul écran Tabs (grâce au Stack imbriqué dans
            // app/profile/_layout.tsx), ça couvre toutes les sous-routes sans avoir à le répéter.
            tabBarStyle: { display: "none" },
          }} />
          <Tabs.Screen name="auth" options={{
            href: null, // hide from tab bar
            // Masque aussi la tabbar elle-même tant qu'on est dans ce groupe : comme tout
            // auth/* est un seul écran Tabs (grâce au Stack imbriqué dans app/auth/_layout.tsx),
            // ça couvre toutes les sous-routes (login, index, etc.) sans avoir à le répéter.
            tabBarStyle: { display: "none" },
          }} />
          <Tabs.Screen name="objects" options={{
            href: null, // hide from tab bar
            // Masque aussi la tabbar elle-même tant qu'on est dans ce groupe : comme tout
            // objects/* est un seul écran Tabs (grâce au Stack imbriqué dans app/auth/_layout.tsx),
            // ça couvre toutes les sous-routes (login, index, etc.) sans avoir à le répéter.
            tabBarStyle: { display: "none" },
          }} />
          <Tabs.Screen name="resources" options={{
            href: null, // hide from tab bar
            // Masque aussi la tabbar elle-même tant qu'on est dans ce groupe : comme tout
            // resources/* est un seul écran Tabs (grâce au Stack imbriqué dans
            // app/resources/_layout.tsx), ça couvre toutes les sous-routes sans avoir à le répéter.
            tabBarStyle: { display: "none" },
          }} />
        </Tabs>
      </WeatherDataProvider>
      </LocationProvider>
    </AuthContextProvider>
    </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
