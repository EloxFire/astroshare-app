// Firebase Auth ne renvoie que des codes techniques en anglais (ex: "auth/wrong-password"), jamais
// un message présentable à un utilisateur — ce fichier les ramène à une clé de message compréhensible,
// à traduire par l'écran appelant (ex: auth/login:errors.invalidCredentials).
export type AuthErrorKey = "invalidCredentials" | "tooManyRequests" | "network" | "generic";

const ERROR_CODE_KEYS: Record<string, AuthErrorKey> = {
  "auth/wrong-password": "invalidCredentials",
  "auth/user-not-found": "invalidCredentials",
  // SDK récents (protection anti-énumération d'email, activée par défaut sur les nouveaux projets
  // Firebase) : un mot de passe erroné ET un email inconnu renvoient ce même code générique, les deux
  // cas sont volontairement indistincts côté Firebase pour ne pas révéler si un email est enregistré.
  "auth/invalid-credential": "invalidCredentials",
  "auth/invalid-email": "invalidCredentials",
  "auth/user-disabled": "invalidCredentials",
  "auth/too-many-requests": "tooManyRequests",
  "auth/network-request-failed": "network",
};

export const getAuthErrorKey = (error: unknown): AuthErrorKey => {
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : null;
  return (code && ERROR_CODE_KEYS[code]) || "generic";
};

// /auth/register (API Astroshare, pas Firebase direct) ne renvoie pas de code exploitable, juste un
// message déjà en français dans `error` (voir registerUser, AuthContext) — inutilisable tel quel pour
// une app traduite en 3 langues. On ne se fie donc qu'au statut HTTP, attaché à l'erreur par
// registerUser, pour choisir une clé de message côté client.
export type RegisterErrorKey = "emailInUse" | "invalidFields" | "generic";

export const getRegisterErrorKey = (error: unknown): RegisterErrorKey => {
  const status = typeof error === "object" && error !== null && "status" in error ? Number((error as { status: unknown }).status) : null;
  if (status === 409) return "emailInUse"; // auth/email-already-exists côté serveur
  if (status === 400) return "invalidFields"; // email ou mot de passe invalide côté serveur
  return "generic";
};
