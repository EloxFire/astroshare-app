import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { User } from "../types/auth/User";
import { auth } from "../../firebaseConfig";
import { onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword } from "@firebase/auth";
import { loginRevenueCat, logoutRevenueCat } from "../helpers/revenuecat";
import i18next from "../i18n";

const AuthContext = createContext<any | null>(null);

export const useAuth = () => {
  return useContext(AuthContext);
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthContextProvider({ children }: AuthProviderProps) {

  const [authUser, setAuthUser] = useState<User  | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  // Vrai dès que onAuthStateChanged a répondu une première fois (connecté ou pas) : tant que c'est
  // faux, auth.currentUser n'est pas fiable (Firebase restaure encore la session persistée). Les
  // consommateurs qui appellent une API authentifiée dès le montage (ex: WeatherDataProvider) doivent
  // attendre ce signal pour éviter un premier appel sans token qui part en 401.
  const [authReady, setAuthReady] = useState<boolean>(false);

  // Auth Persistance | Grader l'utilisateur connexté entre les sessions
  useEffect(() => {
    const unSub = onAuthStateChanged(auth, async(firebaseUser) => {
      console.log(`[AuthContext] onAuthStateChanged: `, firebaseUser);

      try{
        if(!firebaseUser){
          setAuthUser(null);
          console.log(`[AuthContext] onAuthStateChanged: user is not logged in`);

          // Aucune session Firebase, pas même anonyme : l'app doit rester utilisable à 100% sans
          // compte (ex: /weather, /weather/astro, /weather/radar exigent un token Firebase, voir
          // weather.ts). `signInAnonymously` redéclenche ce même callback avec un utilisateur
          // anonyme une fois résolu, qui tombe dans la branche `isAnonymous` ci-dessous.
          await signInAnonymously(auth);
          return;
        }

        if (firebaseUser.isAnonymous) {
          // Session anonyme : aucun profil Astroshare associé à un compte réel, /auth/login n'est
          // pas appelée. Même état "non connecté" côté UI (`authUser` reste `null`), mais
          // `auth.currentUser` existe déjà : les appels API qui exigent un token Firebase passent.
          console.log(`[AuthContext] onAuthStateChanged: anonymous session`);
          setAuthUser(null);
          return;
        }

        // Session Firebase existante (vrai compte), on récupère un token frais
        const accessToken = await firebaseUser.getIdToken();

        // On re-fetch le user firestore via l'API Astroshare
        const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${accessToken}`
          }
        });

        const data = await response.json();
        setAuthUser(data.user);

        // Associe l'utilisateur RevenueCat anonyme au compte Astroshare (uid Firebase), pour que
        // ses achats/entitlements suivent le compte plutôt que l'appareil.
        await loginRevenueCat(firebaseUser.uid);
      } catch (error) {
        console.error(`[AuthContext] onAuthStateChanged: error fetching user data`, error);
        setAuthUser(null);
      } finally {
        console.log(`[AuthContext] onAuthStateChanged: Finished fetching user data. Auth user: `, authUser);
        setAuthReady(true);
      }
    });

    return () => unSub();
  }, []);

  const registerUser = async (email: string, password: string) => {
    console.log(`[AuthContext] Registering new user with email: ${email}`);

    try {
      setAuthLoading(true);
      const userToRegister = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await userToRegister.json();

      if (!userToRegister.ok) {
        // Le serveur répond déjà avec un message en français (`data.error`, ex: "Cet email est déjà
        // utilisé.") mais aucun code exploitable pour une app traduite en 3 langues — on attache
        // seulement le statut HTTP à l'erreur, voir getRegisterErrorKey (authErrors.ts) qui décide
        // du message à afficher à partir de lui plutôt que de ce texte figé.
        throw Object.assign(new Error(data.error ?? "Registration failed"), { status: userToRegister.status });
      }

      console.log(`[AuthContext] User registered successfully: `, data);

      // We try to login the user directly after registration
      await loginUser(email, password);
    } catch (error) {
      console.error(`[AuthContext] Error registering user: `, error);
      // Propagé à l'appelant (voir loginUser ci-dessous pour le raisonnement) : un register raté
      // ne doit pas non plus se comporter comme un succès silencieux.
      throw error;
    } finally {
      setAuthLoading(false);
    }
  }

  const loginUser = async (email: string, password: string) => {
    console.log(`[AuthContext] Logging in user with email: ${email}`);

    try {
      setAuthLoading(true);

      // Login firebase
      const credentials = await signInWithEmailAndPassword(auth, email, password);
      // ID Token Firebase
      const accessToken = await credentials.user.getIdToken();
      // Verif token coté API Astroshare
      const userToLogin = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        },
        body: JSON.stringify({ email, password })
      });

      const data = await userToLogin.json();

      if (!userToLogin.ok) {
        // Sans ce check, une réponse d'erreur (ex: "email et password sont requis") était traitée
        // comme un succès : `setAuthUser(data.user)` avec `data.user` undefined, puis LoginScreen
        // redirigeait quand même vers l'accueil, laissant l'utilisateur silencieusement déconnecté.
        throw Object.assign(new Error(data.error?.message ?? "Login failed"), { status: userToLogin.status, code: data.error?.code });
      }

      setAuthUser(data.user);
      console.log(`[AuthContext] User logged in successfully: `, data);
    } catch (error) {
      console.error(`[AuthContext] Error logging in user: `, error);
      // Repropagé à l'appelant (ex: LoginScreen) : avalé ici, l'erreur ne pouvait jamais arriver
      // jusqu'à l'écran, qui enchaînait sur `router.push("/")` comme si la connexion avait réussi
      // (cas vécu : mauvais mot de passe → redirection silencieuse vers l'accueil).
      throw error;
    } finally {
      setAuthLoading(false);
    }

  }

  // Re-tire le user Astroshare depuis l'API (même endpoint /auth/login que onAuthStateChanged,
  // qui calcule le rôle unifié Stripe + RevenueCat) — à appeler après un achat ou une restauration
  // RevenueCat réussie pour que `authUser.role` reflète l'entitlement PRO tout juste activé, sans
  // attendre le prochain cycle onAuthStateChanged.
  const refreshAuthUser = async () => {
    if (!auth.currentUser || auth.currentUser.isAnonymous) return;

    try {
      const accessToken = await auth.currentUser.getIdToken();
      const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`
        }
      });

      const data = await response.json();
      setAuthUser(data.user);
    } catch (error) {
      console.error(`[AuthContext] Error refreshing user data: `, error);
    }
  }

  // Met à jour le profil (prénom, nom, pseudonyme, bio, date de naissance, image) côté API, puis
  // recharge authUser depuis /auth/login (refreshAuthUser) plutôt que de faire confiance à la
  // réponse du PATCH : même logique que loginUser/onAuthStateChanged, une seule source de vérité.
  const updateUserProfile = async (profile: Partial<NonNullable<User["profile"]>>) => {
    if (!auth.currentUser || auth.currentUser.isAnonymous) throw new Error("Not authenticated");

    const accessToken = await auth.currentUser.getIdToken();
    const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/auth/profile/update`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify({ profile })
    });

    const data = await response.json();

    if (!response.ok) {
      throw Object.assign(new Error(data.error?.message ?? "Profile update failed"), { status: response.status, code: data.error?.code });
    }

    await refreshAuthUser();
  }

  // Lien de réinitialisation envoyé par email (route admin-only côté API, pas d'appel Firebase
  // client direct) — AVANT toute session Firebase, l'utilisateur n'a pas encore de token à
  // présenter, d'où le header clé admin plutôt qu'un Bearer.
  const resetPassword = async (email: string) => {
    try {
      setAuthLoading(true);

      const response = await fetch(`${process.env.EXPO_PUBLIC_ASTROSHARE_API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": process.env.EXPO_PUBLIC_ADMIN_KEY ?? "",
        },
        body: JSON.stringify({ email, locale: i18next.language }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw Object.assign(new Error(data.error ?? "Reset password failed"), { status: response.status });
      }
    } finally {
      setAuthLoading(false);
    }
  }

  const logoutUser = async () => {
    try {
      setAuthLoading(true);
      await auth.signOut();
      setAuthUser(null);
      // Réassocie l'appareil à un utilisateur RevenueCat anonyme : un autre compte connecté
      // ensuite sur ce même appareil ne doit jamais voir les achats du précédent.
      await logoutRevenueCat();
    } catch (error) {
      console.error(`[AuthContext] Error logging out user: `, error);
    } finally {
      setAuthLoading(false);
    }
  }

  const value = {
    authUser,
    authLoading,
    authReady,
    registerUser,
    loginUser,
    logoutUser,
    refreshAuthUser,
    updateUserProfile,
    resetPassword,
  }
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}