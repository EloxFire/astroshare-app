import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp, FirebaseApp, getApps, getApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
  Auth,
  getAuth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "",
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || "",
};

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth: Auth;

try {
  console.log("[Firebase] INIT NEW AUTH INSTANCE");

  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error: any) {
  // `initializeAuth` ne peut être appelé qu'une fois par `app` : en Fast Refresh, ce module est
  // ré-exécuté sans que l'app Firebase soit recréée, donc un 2e appel lève "auth/already-initialized"
  // — attendu, sans danger pour la persistance (le même Auth, déjà configuré avec AsyncStorage, est
  // juste récupéré). Toute AUTRE erreur (ex: AsyncStorage pas encore prêt au cold start) ferait
  // silencieusement retomber `getAuth(app)` sur une persistance mémoire (perdue à chaque reload) —
  // on la logge donc explicitement au lieu de l'avaler, pour ne pas la masquer en prod.
  if (error?.code !== "auth/already-initialized") {
    console.error("[Firebase] initializeAuth failed, falling back to getAuth (persistence may be memory-only): ", error);
  } else {
    console.log("[Firebase] REUSE AUTH INSTANCE");
  }
  auth = getAuth(app);
}

console.log("[Firebase] Initialized Firebase app + Auth (RN persistence)");

export { app, auth };