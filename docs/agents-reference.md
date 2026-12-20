# Astroshare — référence pour agents de code

Point d'entrée pour un agent qui intervient sur ce dépôt : état du projet, conventions, pièges connus
et, en détail, le rendu 3D de la Lune (`MoonPhase`) et les calculs astronomiques associés.

- **État décrit** : 7 décembre 2026, branche `ASTROSHARE_V3`. Vérifie toujours le code
  avant de te fier à un détail d'ici : ce document peut avoir pris du retard.
- **Langue** : le code est commenté en français, et l'utilisateur échange en français. Garde ces deux usages.
- **Contenu versionné** : ce fichier est commité. N'y ajoute jamais de secret, de valeur du `.env`, d'URL
  d'API ou de stockage, ni de donnée personnelle.
- **Maintenance** : tout changement réalisé par un agent, une fois approuvé et commité par
  l'utilisateur, doit être reporté ici. Mets à jour les sections concernées et ajoute une entrée au
  Journal des changements (§8). Règle complète : `CLAUDE.md`.

---

## 1. Le projet en bref

Application mobile d'astronomie (Expo / React Native) : outils d'observation (calendrier lunaire,
météo, APOD, viseur polaire, météo spatiale), observatoires de l'utilisateur, compte, réglages.

### Stack

| Domaine | Choix |
|---|---|
| Base | Expo SDK 57, React Native 0.86 (nouvelle architecture), React 19.2 |
| Navigation | `expo-router` (routes dans `app/`) |
| Langage | TypeScript strict. Version installée : 6.0.3 (`devDependencies`) ; `dependencies` mentionne aussi `~5.3.3`, c'est la 6.0.3 qui est résolue |
| État global | `zustand` persisté dans AsyncStorage (`src/store/userData.store.ts`, clé `astroshare_userData`) |
| Contextes | `src/context/` : `AuthContext`, `LocationContext`, `WeatherDataContext` |
| Requêtes | `@tanstack/react-query`, helpers dans `src/helpers/api/` |
| i18n | `i18next` + `react-i18next` (voir §3) |
| Dates | `dayjs` (plugins `utc` et `timezone` étendus une fois dans `src/i18n/index.ts`) |
| Astronomie | `@observerly/astrometry` 0.67 + helpers maison dans `src/helpers/astrometry/` |
| Satellites | `satellite.js` 7.2 (propagation SGP4 locale, pur JS) + helpers maison dans `src/helpers/satellites/` |
| 3D | `three` r185 + `expo-three` 8 + `expo-gl` (voir §5) |
| Graphismes | `react-native-svg` (aussi pour les dégradés), `lucide-react-native` pour les icônes |
| Auth | Firebase |
| Paiements | RevenueCat (`react-native-purchases`) — abonnements App Store/Play Store, voir §2 Abonnement |

### Arborescence

| Dossier | Rôle |
|---|---|
| `app/` | Routes `expo-router`, fichiers fins qui rendent un écran de `src/screens/` |
| `src/screens/` | Écrans, avec leurs sous-composants propres (`components/`) |
| `src/components/` | Composants réutilisables, un dossier par composant (`X.tsx` + `X.styles.ts`), regroupés par type : `buttons/`, `inputs/`, `overlays/`, `layout/`, `charts/`, `rendering/`, `media/`, `cards/`, `weather/`, `widgets/` (grille et chrome communs des widgets d'accueil, voir §2). `Badges/`, `MapTargetMarker/` et `ChipsContainer/` restent à la racine (seuls de leur genre) |
| `src/helpers/` | Logique pure : `api/`, `astrometry/`, `observatories/`, `variables.ts` (tokens), `globalStyles.ts`, `gradients.ts`… |
| `src/hooks/` | `useAppFonts`, `useAppUnits` (formatage des unités et dates), `useUpcomingMoonPhases`… |
| `src/i18n/` | Init i18next, `resources.ts`, fichiers `locales/<langue>/…json` |
| `src/types/` | Types partagés |
| `assets/` | Polices, images, logos SVG, textures (`assets/images/textures/`) |
| `patches/` | Patchs `patch-package` appliqués au `postinstall` (voir §5.3) |

### Build et vérification

- **App de développement :** l'app tourne dans un dev client (`expo-dev-client`), et les builds passent par EAS (scripts `build:*` de `package.json`). Toute nouvelle dépendance native impose un nouveau build du dev client : préfère les dépendances JS pures ou déjà présentes.
- **Variables d'environnement :** elles sont dans `.env`, non versionné. `.env.exemple` liste les noms. Les variables `EXPO_PUBLIC_*` sont incluses dans le bundle de l'app.
- **Typecheck :** `npx tsc --noEmit -p .`, à 0 erreur à cette date. Garde-le à 0.
- **Pas de tests ni de linter :** aucun script `test` ou `lint`. Vérifie par le typecheck et par des scripts ponctuels (voir §5.8).
- **Metro** (`metro.config.js`) :
  - `unstable_enablePackageExports = false` : les paquets sont résolus via leur champ `main`. Pour `three`, c'est `build/three.cjs`, et c'est ce fichier que le patch modifie. Ce même réglage permet aussi d'importer un sous-module précis d'un paquet (`satellite.js/dist/io.js`…) même quand son `package.json` ne déclare que `"."` dans `exports` — utile pour éviter une branche cassée dans le point d'entrée (voir `satellite.js` ci-dessous). `tsc`, lui, respecte `exports` : un import profond qui marche très bien dans Metro peut quand même être refusé par TypeScript, d'où l'entrée `satellite.js/dist/*` dans `tsconfig.json` → `paths` (même technique que `@firebase/auth`, déjà là).
  - Les `.svg` sont importés comme composants (`react-native-svg-transformer`).
  - **`satellite.js` casse le build Android** si on l'importe par `import * as satellite from "satellite.js"` : son point d'entrée réexporte aussi son module `wasm/`, qui fait un `import()` dynamique de `#wasm-single-thread` (un subpath import résolu vers un loader Emscripten pensé pour Node, qui fait lui-même `import("node:module")`). Metro trace cette branche même si elle n'est jamais appelée, et échoue sur `node:module`, introuvable en React Native. Fix : importer seulement les sous-modules réellement utilisés (`satellite.js/dist/io.js`, `propagation.js`, `transforms.js` dans `src/helpers/satellites/propagation.ts`), dont toute la chaîne de dépendances a été vérifiée sans aucune référence à `wasm/` ni à Node.

---

## 2. Conventions

- **Commentaires :** en français, ils expliquent le *pourquoi* (cause, contrainte, alternative écartée). Garde ce niveau de détail.
- **Styles :**
  - Un fichier `X.styles.ts` à côté du composant, avec des objets JS imbriqués et des littéraux `as const`. Pas de `StyleSheet.create`. Les sous-styles s'utilisent par chemin (`styles.card.header.title`).
  - Les tokens viennent de `src/helpers/variables.ts` (`app_colors`, `spacing`, `radius`, `typography`, `gaps`, `withOpacity`) et de `src/helpers/globalStyles.ts`.
- **Polices :** n'utilise que les noms déclarés dans `src/hooks/useAppFonts.ts` : `ZTNatureRegular`, `ZTNatureBold`, `ZTNatureItalic`, `DMMonoRegular`, `DMMonoMedium`. Un nom absent, `"ZTNature"` par exemple, retombe sans erreur sur la police système.
- **Barre de statut :** elle est gérée de façon impérative, écran par écran (`StatusBar.setStyle` / `setBarStyle` au montage ou au focus). Le Stack `app/settings/_layout.tsx` est en `statusBarStyle: "dark"`. `ScreenHeader` et `ScrollHeader` la basculent eux-mêmes quand un hero (photo ou fond uni) est affiché.
- **Champs dans une ligne :** `InputWithIcon` et `SelectInput` prennent toute la largeur par défaut. Passe la prop `fill` (`flex: 1`) pour les mettre à côté d'un autre élément dans une `View` en `flexDirection: "row"`. `TabSwitch` a besoin de `fitContent` dans ce cas : sans ça, ses onglets en `flex: 1` font réclamer toute la largeur à son conteneur, à cause d'une règle de compatibilité de Yoga.
- **Listes :**
  - `ScrollView` pour un contenu court ou de taille fixe.
  - `FlatList` pour une liste longue ou de taille inconnue (exemple : `TimezoneScreen`).
  - Jamais de `FlatList` dans un `ScrollView` vertical : passe par `ListHeaderComponent` / `ListFooterComponent`.

### Pièges React Native déjà rencontrés

- **Enfant en `position: "absolute"` :** ses `width`/`height` en `%` se calculent sur la zone de contenu du parent, paddings déduits. Ses `top`/`left`/`right`/`bottom` se calculent sur la boîte entière. Pour couvrir un parent qui a un padding : les quatre bords à 0, sans `%`.
- **`<Image>` chargée par `require()` :** elle reçoit d'office la taille du fichier en `width`/`height`, qui l'emporte sur les bords à 0. Mets-la à `100%` dans un conteneur absolu sans padding. Voir `imageContainer` dans `src/components/layout/ScreenHeader/ScreenHeader.styles.ts`.
- **Bord d'un dessin SVG :** il est lissé (anti-aliasing). Si un dégradé SVG doit se raccorder à un aplat de même couleur, fais recouvrir sa dernière rangée de pixels par une vue opaque. Voir `FADE_SEAM_COVER` dans `ScrollHeader.styles.ts`.
- **Dégradés :** ne fais jamais varier un dégradé vers `"transparent"`, qui est du noir à 0 % d'opacité et salit le milieu du dégradé. Garde une seule couleur et ne fais varier que l'opacité. Pour une transition douce, utilise `easedGradientStops` (`src/helpers/gradients.ts`, courbe smoothstep), avec `<LinearGradient>` de `react-native-svg`.
- **Liste posée par-dessus la suite de l'écran (`position: "absolute"`) :** son `zIndex` ne joue qu'entre éléments voisins. Les éléments affichés après elle dans l'écran passent donc au-dessus et reçoivent les appuis à sa place. Mets la liste dans le flux, sous le champ (c'est le cas d'`InputWithIcon` et de `SelectInput`), ou dans une `Modal`.
- **Bouton dans un `ScrollView` avec le clavier ouvert :** sans `keyboardShouldPersistTaps="handled"` sur le `ScrollView`, le premier appui ne fait que fermer le clavier et n'atteint pas le bouton. C'est indispensable pour les suggestions d'un champ.
- **Clavier qui cache un champ :** `android:windowSoftInputMode="adjustResize"` est posé une fois pour toutes (`AndroidManifest.xml`, `app.config.ts` → `android.softwareKeyboardLayoutMode`), mais ne suffit pas partout :
  - **Dans une `Modal` RN, jamais.** Une `Modal` s'ouvre dans sa propre fenêtre Android (un `Dialog`), qui n'hérite pas du réglage de l'activité. `KeyboardAvoidingView behavior="height"` (pas `"padding"`, qui ne fait rien sur Android) corrige ça en redimensionnant la vue à la main — voir `AddSatelliteModal` et `SelectInput`.
  - **Sur un écran normal avec un long formulaire dans un `ScrollView`,** le redimensionnement de l'activité ne suffit pas toujours à faire remonter le `ScrollView` jusqu'au champ actif (observé sur `AddSession`, en new architecture). Même correctif : `KeyboardAvoidingView` autour du `ScrollView` (`"padding"` sur iOS, `"height"` sur Android).
  - **Sur un écran sans aucun `ScrollView`** (ex : les écrans d'auth, mise en page fixe), `KeyboardAvoidingView` seul ne fait que comprimer la mise en page sans rien rendre défilable. Il faut aussi un `ScrollView` avec `contentContainerStyle={{ flexGrow: 1 }}` — `flexGrow: 1` garde la mise en page identique (un enfant en `flex:1` poussé en bas, par exemple) tant que le contenu tient à l'écran, et ne devient défilant que si le clavier réduit trop l'espace.
  - Correctif posé écran par écran / modale par modale, pas un seul wrapper global : le `Tabs` racine (`app/_layout.tsx`) ne peut pas en porter un sans casser la barre d'onglets, qui doit rester fixe.
- **`UrlTile` (react-native-maps) avec des tuiles XYZ maison, décalées sans raison apparente :** la
  pyramide est probablement en adressage **TMS** (origine Y en bas à gauche) plutôt que **XYZ**
  (origine Y en haut à gauche, attendu par défaut) — cas typique d'un export `gdal2tiles.py` sans
  `--xyz`. La prop `flipY` de `UrlTile` corrige ça sans toucher aux tuiles elles-mêmes. Rencontré sur
  l'atlas de pollution lumineuse (`LightPollutionMapScreen`).
- **`UrlTile.maximumZ` fait disparaître la couche en zoomant plus loin que la résolution d'origine**
  (elle s'arrête net à ce niveau de zoom). `maximumNativeZ` fait l'inverse : il continue de demander
  la dernière tuile disponible et l'agrandit (un peu floue, mais toujours visible) — c'est lui qu'il
  faut pour une couche basse résolution (ex: un atlas ~1 km) sous une carte qu'on peut zoomer plus
  loin.
- **`Marker` à enfants personnalisés (react-native-maps) qui ne se met pas à jour :** la vue est
  convertie en bitmap natif une seule fois (`tracksViewChanges` ne suit pas les re-renders en continu,
  trop coûteux) — la position (`coordinate`, prop native à part) suit bien les changements, mais pas
  le contenu du bitmap (ex: une couleur qui change). Poser un `key` sur la valeur qui doit faire
  changer l'apparence (ex: `key={color}`) force un nouveau montage, donc une nouvelle capture — moins
  coûteux que `tracksViewChanges` toujours actif pour un marqueur unique.
- **Pas de librairie de slider dans le projet :** les pistes glissables (lecture du radar météo,
  opacité d'une couche de carte) sont un `PanResponder` natif sur une zone mesurée au `onLayout` —
  voir `WeatherRadarMap` (calée sur des frames discrètes) et `OpacitySlider` du dossier Pollution
  lumineuse (continue, 0 à 1) pour le gabarit à reprendre plutôt que d'ajouter une dépendance.
  **En revanche `react-native-gesture-handler` et `react-native-reanimated` SONT déjà installés**
  (dépendances transitives d'`expo-router`, `GestureHandlerRootView` déjà monté à la racine dans
  `app/_layout.tsx`) — ne pas supposer qu'un geste plus riche (glisser-déposer, swipe à seuil)
  demande une nouvelle dépendance native avant d'avoir vérifié `package.json`. Voir `ZoomableImage`,
  `EclipseCircumstancesSheet` et `DraggableWidgetRow` (§2 Widgets de l'accueil) pour le gabarit
  `Gesture.Pan()` + `GestureDetector` + `runOnJS` à reprendre.
- **`ScrollView` dont le `contentContainerStyle` porte un style avec `flex: 1` (ex: le `content`
  exporté en haut de `globalStyles.ts`, à ne pas confondre avec `globalStyles.screen.content`) :**
  ça fige la hauteur du conteneur de contenu sur celle du `ScrollView` lui-même et désactive le
  scroll dès que le contenu dépasse l'écran, silencieusement (le `<ScrollView>` est bien là, rien ne
  prévient). Repéré sur `CustomizeWidgetsScreen`, signalé comme « il manque une scrollview » alors
  qu'elle y était déjà. Toujours `globalStyles.screen.content` (pas de `flex`) pour un
  `contentContainerStyle`.
- **`ImageSourcePropType` inclut `number`** (ce que renvoie `require()` pour un asset local) : un
  prop de ce type dans une condition `maProp && style` ne se réduit pas proprement en booléen pour
  TypeScript (`0` est une valeur valide du type). Calculer `Boolean(maProp)` une fois et l'utiliser
  dans toutes les conditions plutôt que la valeur brute — voir `WidgetCard.hasBackgroundImage`.
- **`dayjs.tz(date, fuseauIANA)` (plugin `timezone`) retombe silencieusement sur un offset 0 pour
  TOUT fuseau non-UTC sur Hermes** (vérifié en conditions réelles : `Asia/Tokyo`, `Asia/Kolkata`,
  `Europe/Athens` donnaient tous l'heure UTC) — alors que `Intl.DateTimeFormat` natif, lui, résout
  très bien ces mêmes fuseaux (`new Intl.DateTimeFormat("en-US", {timeZone, ...}).format(date)`
  fonctionne). Le plugin utilise probablement en interne une option `Intl` que Hermes ne supporte pas
  complètement, cohérent avec le support ICU incomplet déjà documenté plus bas (`formatLocaleNumber`).
  **Ne jamais utiliser `dayjs.tz()` dans ce projet** — utiliser `dayjsInTimezone(date, fuseauIANA)`
  (`src/helpers/timezones.ts`) à la place : calcule l'offset à la main via `Intl.DateTimeFormat`
  (diff entre les composants de date formatés dans le fuseau visé et l'instant d'origine, fiable
  même pour les fuseaux à demi/quart d'heure), puis l'applique via `.utcOffset(minutes)` (API dayjs
  de base, aucune résolution de nom de fuseau, donc pas affectée par ce bug) — résultat utilisable
  normalement (`.format()`, `.utcOffset()`, `.diff()`...). Corrigé aux deux endroits qui appelaient
  `dayjs.tz()` : `useAppUnits.ts` (`formatDate`, fuseau explicite choisi dans Réglages) et l'outil
  Horloges (§2 ci-dessous).
- **`router.push`/`navigate` vers un autre onglet, écran racine sauté au retour :** chaque onglet
  principal (`tools`, `settings`, `search`, `(home)`) est un `<Stack>` imbriqué dans le `<Tabs>`
  racine (`app/_layout.tsx`), avec `popToTopOnBlur: true`. Sans déclarer son écran racine, un
  `router.push` lancé depuis un AUTRE onglet vers une route profonde (ex: le cœur du header vers
  `/tools/journal/favorites`) construit la pile de l'onglet cible avec SEULEMENT cette route, sans
  `index` dessous : le retour sort de l'onglet au lieu d'aller à sa racine, et revisiter l'onglet
  depuis la barre affiche encore cette route au lieu de son accueil. **Deux correctifs nécessaires
  ensemble, aucun ne suffit seul :**
  1. `export const unstable_settings = { initialRouteName: "index" }` dans le `_layout.tsx` de
     chaque Stack concerné (racine d'onglet ET sous-Stack imbriqué ayant son propre `index`, ex.
     `app/tools/eclipses/_layout.tsx`) — déclare l'écran racine pour la résolution de lien
     (`getStateFromPath`, utilisée aussi pour les liens profonds/cold start).
  2. `{ withAnchor: true }` en second argument de CHAQUE `router.push`/`navigate` qui vise un autre
     Stack que celui actif (`router.push(href, { withAnchor: true })`) — sans ça, `initialRouteName`
     seul ne suffit pas : par défaut, `getNavigateAction` (expo-router) pose `initial: false`
     uniquement si on le demande explicitement, et un push imératif (par opposition à un lien
     profond résolu depuis zéro) ignore l'ancre sans cette option. Documenté dans le type
     `LinkToOptions` d'expo-router ("Include the anchor when navigating to a new navigator").
  Repéré sur le bouton Favoris du header d'accueil (`ScreenHeader.handleFavoritesPress`), généralisé
  à tout push inter-onglets du projet (`LocationBanner`, `MoonSearchCard`, `ObjectDetailsScreen`,
  `ProfileScreen`, `SessionDetails`, `AddSession`, et les composants génériques `InfoCard`/
  `ToolButton` dont la cible dépend d'une config). Pas nécessaire pour un push qui reste dans le
  Stack déjà actif (l'ancre y est déjà chargée).
- **`EXPO_PUBLIC_ASTROSHARE_API_URL` inclut déjà `/v3/`** (`http://.../v3/` en dev) : tous les appels
  `fetch` du projet concatènent directement l'endpoint après (`${...API_URL}/push/devices`, jamais
  `/v3/push/devices`). Un helper qui rajoute `/v3/...` double le préfixe (`.../v3//v3/push/devices`)
  et échoue en 404 — repéré sur `src/helpers/api/push/pushDevices.ts` à l'implémentation des
  notifications push (voir §2 ci-dessous).
- **`<Svg width="100%" height="100%">` ne suit pas la hauteur d'un parent dérivée de son contenu**
  (pas une valeur fixe/`flex` simple) : react-native-svg ne la recalcule pas contre la taille Yoga
  finale dans ce cas. Repéré sur `HeroImageOverlay` : un hero dont la hauteur grandit avec des
  badges passés sur deux lignes gardait un dégradé figé sur l'ancienne hauteur, plus courte (le bas
  de l'image restait visible au lieu de se fondre dans `overlayColor`). Fix : mesurer le conteneur
  (`onLayout`) et passer la largeur/hauteur en pixels, explicitement, au `<Svg>` et à son `<Rect>`
  plutôt que des `%` (voir §2 Ressources).
- **Vue en `position: "absolute"` À L'INTÉRIEUR d'une `SafeAreaView`, elle-même positionnée :** le
  `position: absolute` de l'enfant ignore le padding d'insets posé par la `SafeAreaView` — double
  absolu, un seul des deux gagne. Pour un bouton flottant qui doit respecter la zone sûre, soit il
  reste en flux normal dans la `SafeAreaView` (pas de `position` propre, juste une `margin`), soit la
  `SafeAreaView` elle-même n'est pas absolue. Repéré sur le bouton retour de `ResourceDetailScreen`
  avant son passage dans `HeroImageOverlay.topContent`.

### Authentification (`src/context/AuthContext.tsx`)

- **Session anonyme Firebase automatique si personne n'est connecté.** L'app doit rester utilisable
  à 100 % sans compte (certaines routes API exigent un token Firebase en Bearer pour limiter l'abus
  de clés tierces payantes, ex: `getWeather`/`getAstroConditions`/`getWeatherRadar`, voir plus bas —
  pas pour restreindre aux comptes réels). `onAuthStateChanged` appelle `signInAnonymously(auth)` dès
  qu'il voit `firebaseUser === null` ; ce même callback est rappelé juste après avec l'utilisateur
  anonyme résolu (branche `firebaseUser.isAnonymous`), qui laisse `authUser` à `null` (aucun profil
  Astroshare associé, `/auth/login` n'est pas appelée) — l'UI voit donc le même état « non connecté »
  qu'avant, mais `auth.currentUser` existe déjà pour les appels qui en ont besoin. **Nécessite la
  méthode de connexion "Anonyme" activée dans la console Firebase (Authentication → Sign-in method)
  — sans ça, `signInAnonymously` échoue (`auth/operation-not-allowed`) et l'app retombe dans l'état
  401 qu'elle corrige.**
- **`authReady`** (mis à `true` une seule fois, après la toute première résolution de
  `onAuthStateChanged`, connecté/anonyme/pas connecté) reste le signal à attendre avant un premier
  appel API authentifié (`WeatherDataContext`, dépendance d'effet) : il ne passe à `true` qu'une fois
  `auth.currentUser` dans son état final, anonyme compris — partir plus tôt renverrait un 401 comme
  avant cette fonctionnalité.
- **Pas de liaison anonyme → compte réel** (`linkWithCredential`) : `loginUser`/`registerUser`
  démarrent une session distincte, sans réutiliser l'UID anonyme ni ses éventuelles données. Non
  demandé pour l'instant (voir §6 si ça doit changer).
- **`loginUser`/`registerUser` repropagent toujours leur erreur** (`throw` après le `console.error`,
  dans le `catch`) : avalée en silence, elle ne remontait jamais jusqu'à l'écran, qui enchaînait sur
  `router.push("/")` comme si la connexion/inscription avait réussi (cas vécu : mauvais mot de passe
  → redirection silencieuse vers l'accueil, erreur invisible en prod). `registerUser` vérifie aussi
  `response.ok` avant de continuer : le serveur répond `{ error: "texte en français" }` + un statut
  HTTP (400/409/500), sans code machine exploitable pour une app en 3 langues — `getAuthErrorKey`/
  `getRegisterErrorKey` (`src/helpers/auth/authErrors.ts`) traduisent respectivement un code Firebase
  (`auth/wrong-password`, `auth/too-many-requests`, `auth/network-request-failed`...) et un statut
  HTTP en clé i18n (`errors.*` des namespaces `auth/login`/`auth/register`), affichée par
  `LoginScreen`/`RegisterScreen` au lieu de rediriger silencieusement.
- **`RegisterScreen` était jusqu'ici non câblé** (bouton sans `onPress`, `handleSubmit` à l'état de
  TODO) : branché sur `registerUser`, avec validation des champs vides/CGU non acceptées et affichage
  d'erreur identique à `LoginScreen`. Le champ `username` reste saisi dans le formulaire mais n'est
  PAS envoyé à l'API (contrat réel de `/auth/register` : email/mot de passe seulement).
- **RevenueCat suit le cycle de connexion Firebase**, pas un cycle séparé : `loginRevenueCat(uid)` est
  appelé dans `onAuthStateChanged` dès qu'un profil Astroshare réel est résolu (jamais pour la session
  anonyme), `logoutRevenueCat()` dans `logoutUser`. `configureRevenueCat()` (clé API, log level) est
  appelé une seule fois au démarrage, dans `app/_layout.tsx`, indépendamment de l'état d'auth — voir
  l'« Abonnement Astroshare PRO » ci-dessous.
- **`refreshAuthUser()`** re-tire le user depuis `/auth/login` (même endpoint que
  `onAuthStateChanged`, qui recalcule le rôle unifié Stripe + RevenueCat côté backend) sans attendre
  le prochain cycle d'auth : utilisé après un achat/restauration RevenueCat réussi pour que
  `authUser.role` reflète l'entitlement PRO tout juste activé, et après `updateUserProfile` (ci-dessous).
- **`loginUser` envoie bien `{ email, password }` en corps de requête** à `/auth/login` (manquait,
  l'API répondait `VALIDATION_ERROR` tout en laissant `LoginScreen` rediriger vers l'accueil comme un
  succès silencieux) et vérifie `userToLogin.ok` avant `setAuthUser` (même raison que le check déjà
  documenté sur `registerUser` ci-dessus — sans lui, une réponse d'erreur était traitée comme un succès
  avec `data.user` à `undefined`).
- **`updateUserProfile(profile)`** (nouveau) : PATCH `/auth/profile/update` (même contrat que la
  branche `main`, body `{ profile: {...} }`) puis `refreshAuthUser()` — ne fait jamais confiance à la
  réponse du PATCH pour `authUser`, une seule source de vérité. Utilisé par
  `EditProfileScreen` (voir ci-dessous).
- **`resetPassword(email)`** (nouveau) : POST `/auth/forgot-password` (`{email, locale}`, header
  `Authorization: EXPO_PUBLIC_ADMIN_KEY`, même contrat que la branche `main` mais en `fetch`) —
  `ForgotPassword.tsx` n'appelait jusqu'ici aucune logique (bouton non câblé, confirmation affichée
  inconditionnellement) ; branché sur ce nouvel appel, avec état de chargement/erreur. L'écran
  `SetNewPasswordScreen` (route `/auth/set-new-password`, censé finaliser la réinitialisation) a été
  supprimé : vide (`{/* TODO */}`), sans équivalent sur `main`, et jamais atteint par aucune
  navigation de l'app — à reconstruire plus tard avec le vrai contrat API du lien de réinitialisation.
- **`firebaseConfig.ts` :** le `catch` autour d'`initializeAuth` ne doit traiter comme bénin que
  `error?.code === "auth/already-initialized"` (réutilisation de l'instance existante, cas normal en
  Fast Refresh) — toute autre erreur y tombait en silence, avec un repli sur `getAuth(app)` qui démarre
  en **persistance mémoire uniquement** (`NO_PERSISTENCE_WARNING` du SDK) sans aucun indice dans les
  logs. Désormais `console.error`-loggée explicitement si ce n'est pas ce cas précis, pour rester
  diagnosticable si la persistance entre reloads se recasse un jour.

### Abonnement Astroshare PRO (`src/helpers/revenuecat/`, `src/screens/Tools/Pro/`)

- **RevenueCat** (`react-native-purchases`, module natif — tout changement de version impose un
  nouveau build du dev client) gère les achats/abonnements App Store et Play Store. Offering id
  `"Main"`, entitlement id `"pro"` (`src/helpers/revenuecat/constants.ts`) : identifiants repris tels
  quels de la branche `main`, même projet RevenueCat.
- **Variables d'environnement requises** (non commitées) : `EXPO_PUBLIC_REVENUECAT_IOS_KEY`,
  `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` — placeholders déjà dans `.env.exemple`, à renseigner dans
  `.env` pour que `configureRevenueCat()` fasse autre chose qu'un `console.warn`.
- **Écran** : `src/screens/Tools/Pro/ProScreen.tsx`, route `/tools/pro` (`app/tools/pro.tsx`, dans le
  Stack `app/tools/_layout.tsx`). Header `ScrollHeader` (image statique
  `assets/images/pro/subscription-header.jpg`) + bloc sombre arrondi en bas (`roundedBottom`,
  même pattern que `ObjectDetailsScreen`) avec badge/titre/offres/CTA ; en dessous, fond clair normal
  pour « Inclus dans PRO » (3 `IconButtonCard`), le tableau « Gratuit ou PRO » et une FAQ en accordéon
  (`ProFaqItem`, même pattern que `GlossaryEntryRow`).
- **Si le compte est déjà PRO** (`isProUser(authUser)`), l'écran saute l'appel RevenueCat et affiche
  un message + un lien vers `/profile` à la place des offres/CTA d'achat — jamais de paywall présenté
  à un abonné.
- **Tableau comparatif, ligne par outil (pas par niveau d'accès)** :
  `src/helpers/tools/proComparisonTable.ts` n'est qu'un tableau d'`id` d'outils
  (`PRO_COMPARISON_TOOL_IDS`) qui fixe la sélection et l'ordre des lignes. Le libellé
  (`tools:names.<id>`) et le texte de chaque colonne sont des traductions **libres par outil**
  (`tools/pro:comparison.access.<id>.free`/`.pro`, ex : « ISS/CSS » → « Illimité », « — » → « Inclus »)
  dans les 3 langues — pas dérivées de la valeur `access` (`free`/`freemium`/`premium`/`partner`) de
  `toolsList`. Ajouter une ligne impose donc d'ajouter ses deux textes dans les 3 langues de
  `tools/pro`, pas seulement l'id dans ce tableau.
- **Points d'entrée câblés vers `/tools/pro`** : l'icône étoile jaune de `ScreenHeader` (accueil,
  préexistante), la carte verrouillée de la section abonnement de `ProfileScreen`, et les
  `LockedFeatureCard` de `LightPollutionMapScreen`/`SatellitesScreen` (voir §4 `LockedFeatureCard`).
- **Annulation** : `ProfileScreen` n'affiche le bouton « Annuler l'abonnement » que pour un abonnement
  `metadata.source === "revenuecat"` (ouvre les réglages natifs du store via
  `openStoreSubscriptionSettings()`). Un abonnement `"stripe"` (ancien abonné web) n'a pas d'action de
  gestion dans l'app — la portail Stripe web/l'écran dédié de `main`
  (`SubscriptionManagement`/`SubscriptionDetails`) n'ont pas été portés, voir §6.
- **Volontairement absents de l'écran** : une 4e carte « avantage à confirmer » dans « Inclus dans
  PRO » (demandé) et un lien « Conditions » en pied de page (aucune URL de CGU/politique de
  confidentialité réelle n'existe encore dans le code) — seul « Restaurer mes achats » y figure.

### Profil utilisateur (`src/screens/Profile/`)

- **`ProfileScreen`** : header `ScrollHeader` en fond uni (`app_colors.primary.main`, `disableFade`),
  récapitulatif (sessions/heures observées/objets observés) déjà branché sur
  `useUserDataStore(state => state.statistics.astronomySessions)` — pas de recalcul propre à l'écran.
  `authUser.createdAt`/`updatedAt` (`FirestoreTimestampLike`, typés requis sur `User` mais absents en
  pratique pour un document Firestore créé avant leur ajout côté API) sont gardés avant
  `firestoreTimestampToDate` (repli `"—"`) : sans ça, un compte avec l'un des deux champs manquant
  faisait planter l'écran (`Cannot read property '_seconds' of undefined`).
- **`getUserProfilePicture`** (`src/helpers/auth/profile/profilePictures.ts`) : repli explicite sur le
  placeholder `assets/images/placeholders/no-picture.png` dès que `profile.profilePicture` est vide ou
  ne correspond à aucun id de `availableUserProfilePictures` — l'ancienne version n'avait pas de
  branche de repli du tout (`undefined` implicite, source d'`<Image>` invalide).
- **`getUserRole`** (`src/helpers/auth/profile/getUserRole.ts`) : les clés `utils.user_types.*` vivent
  dans le namespace `common` (pas le namespace de l'écran appelant) — toujours préfixer `common:` en
  l'appelant depuis un `t()` dont le namespace par défaut est différent, sinon la clé ne résout nulle
  part. Les 3 langues de `common.json` déclarent les 4 valeurs (`admin`/`member`/`subscriber`/`unknown`).
- **`EditProfileScreen`** (`src/screens/Profile/EditProfile/`, route `/profile/edit`, poussée depuis
  le bouton « Modifier mon profil » de `ProfileScreen`) : même formulaire que `PersonnalInfosScreen`
  sur `main` — grille de sélection d'image de profil (mêmes illustrations que `main`, + « Aucune » →
  `profilePicture` vide), prénom, nom, nom d'utilisateur, bio, date de naissance (`DateField`, voir
  §4). Enregistrement via `AuthContext.updateUserProfile`, puis `router.back()` ; erreur affichée en
  `Alert.alert` (pas de toast dans l'app — `src/components/overlays/Toast/` existe mais n'est câblé
  nulle part, voir §7).

### Notifications push (`src/hooks/usePushNotifications.ts`, `src/helpers/api/push/`, `src/helpers/notifications/`, `src/screens/Settings/Notifications/`)

Deux mécanismes indépendants, tous deux au-dessus d'`expo-notifications` (déjà un plugin natif dans
`app.config.ts` depuis longtemps — aucun rebuild de dev client nécessaire pour cette fonctionnalité) :

- **Push distant (diffusion/ciblage par channel, géré côté API/Cosmos)** : le mobile ne fait
  qu'enregistrer l'appareil comme destinataire.
  - `src/helpers/api/push/pushDevices.ts` : `registerPushDevice(token, platform, appVersion, channels?)`
    → `POST /push/devices` (upsert par token ; `channels` absent = abonnement existant inchangé côté
    API — un simple heartbeat ne désabonne pas ; `channels` présent, même `[]`, le remplace
    entièrement : toujours envoyer l'état complet des interrupteurs, jamais un diff).
    `unregisterPushDevice(token)` → `DELETE /push/devices/:token`. `getPushChannels()` →
    `GET /push/channels`, la liste `{slug, label}[]` construite côté Cosmos (jamais codée en dur côté
    app, pour refléter les channels réellement créés/supprimés là-bas).
  - `src/hooks/usePushNotifications.ts` : monté une seule fois dans `app/_layout.tsx`. Écoute
    `addNotificationReceivedListener`/`addNotificationResponseReceivedListener` (log seulement — pas
    d'ouverture d'écran au tap, hors périmètre pour l'instant). `requestAndRegister(channels?)` demande
    la permission OS si besoin, résout le jeton Expo (`getExpoPushTokenAsync`, `projectId` codé en dur
    dans `app.config.ts` → `extra.eas.projectId`, pas une variable d'env), et appelle
    `registerPushDevice`. Sans argument `channels` (réenregistrement silencieux), renvoie l'abonnement
    déjà persisté (`useUserDataStore.getState().subscribedChannels`) tel quel plutôt que de le
    réinitialiser à vide. `unregister()` appelle `unregisterPushDevice` et vide le store.
  - **Premier démarrage de l'app** (`app/_layout.tsx`, `pushOnboardingDone` à `false`) : tous les
    channels disponibles (`getPushChannels()`) sont activés d'office, ce qui déclenche la demande de
    permission OS dès ce lancement — pas besoin que l'utilisateur ouvre l'écran Réglages. Passe à
    `true` dès que la tentative a eu lieu (permission accordée ou refusée, l'OS ne reproposant de
    toute façon jamais la popup après un refus) ; reste à `false` en cas d'échec réseau, pour
    réessayer au prochain démarrage. Démarrages suivants (`pushOnboardingDone` déjà `true`) : si
    l'appareil est déjà enregistré, rafraîchit juste le jeton (rotation possible) avec l'abonnement
    existant, sans retoucher aux choix faits depuis dans Réglages.
  - **`src/screens/Settings/Notifications/NotificationsScreen.tsx`** (route `/settings/notifications`,
    entrée `notifications` de `appSetting.ts`, icône `Bell`) : un `SwitchInfoCard` par channel (pas
    d'interrupteur général) — `isEnabled` reflète `subscribedChannels`, chaque toggle envoie l'état
    complet. Permission déjà refusée (`denied`) : `Alert.alert` + `Linking.openSettings()` au lieu de
    redemander (l'OS ne reproposera jamais la popup).
- **Rappels locaux programmés par l'utilisateur** (ex: bouton de suivi d'un lancement), purement
  client, aucun aller-retour serveur : `src/helpers/notifications/localNotifications.ts`
  (`ensureNotificationPermission`, `scheduleLocalNotification`, `cancelLocalNotification`, même
  permission OS que le push distant). Persistés dans `useUserDataStore().scheduledNotifications`
  (`Record<string, ScheduledNotification>`, clé de domaine `launch:<id>`/`apod:<post_date>`).
  - **`LaunchDetailsScreen`** : visible seulement si `!isTerminalLaunchStatus(launch.status.abbrev)`.
    Choix unique parmi 3 délais (24h/1h/10min avant `launch.net`, badges `action`/`active` de
    `Badge`) — sélectionner un badge annule le rappel précédent pour ce lancement.
  - **`FutureApodScreen`** : un seul rappel, à l'heure exacte de publication (`asset.post_date`), avec
    confirmation/erreur en `Alert.alert`.

### Formatage (`src/helpers/format.ts`)

- **Passer par `formatDate`** (`useAppUnits`) pour toute date affichée : il respecte le fuseau et le réglage UTC de l'utilisateur.
- **`formatShortMonth(date)`** : mois abrégé de la langue, sans point final (« janv », « jan », « gen »), pour les pastilles de date. Il n'est pas coupé à 3 lettres, sinon juin et juillet donneraient tous deux « jui ».
- **`formatCompactDuration(minutes)`** : durée compacte, sans traduction (« 50 min », « 1h05 », « 2h », « -30 min »). C'est le format des durées de session du Journal.
- **`formatDuration(seconds, t)`** : durée traduite, via une clé `duration` propre à chaque namespace. Elle attend des **secondes**, alors que les `startTime`/`endTime` d'une session sont en **millisecondes** : leur passer l'écart brut multiplie la durée par 1000.
- **`formatLocationLabel(location, fallback)`** : nom affiché du lieu d'une session. Il prend `display_name` (le nom choisi pour un observatoire) avant `name`, car un `Observatory` hérite aussi de `name` via `GpsLocation`, qui n'est que le nom géocodé du lieu.

### Catalogue d'objets (`src/types/catalog/CatalogObject.ts`, `src/helpers/api/catalog/objects.ts`)

- **Routes :** `/v3/objects` (liste paginée et filtrable), `/v3/objects/search` (recherche, déjà triée par le serveur : ne pas retrier) et `/v3/objects/:id` (fiche complète). Elles sont publiques, sans jeton.
- **Identifiant :** référence toujours un objet par son `id` stable (`NGC1976`, `HIP69673`, `SS-MARS`), jamais par un index.
- **Unions ouvertes :** `kind`, `category`, l'unité de distance et `ephemeris.provider` peuvent recevoir des valeurs que l'app ne connaît pas encore. Traite-les toujours avec un cas par défaut.
- **Objets du système solaire** (`kind: "solar_system"` : Soleil, Lune, planètes) :
  - `position`, `magnitude` et `distance` valent `null`, car ces objets bougent. Leur position se calcule à la date voulue d'après `solar_system.ephemeris`. Les filtres `maxMag` et `bbox` de la liste les excluent d'office.
  - `ephemeris.provider` vaut aujourd'hui `"observerly"` (calcul local avec `@observerly/astrometry`). Les comètes et astéroïdes arriveront avec `"orbit"` et des éléments orbitaux dans `solar_system.orbit`, pas encore typés.
  - `solar_system.facts` est un dictionnaire libre (masse, diamètre, période orbitale…) : vérifie le type de chaque valeur à l'usage.
  - À confirmer côté API : sa doc annonce `"ly" | "yr"` pour l'unité de distance, et `"yr"` ressemble à une coquille. Les blocs `photometry`, `physical`, `discovery`, `content` et `custom` de la fiche complète sont typés non nuls ; à vérifier sur une vraie réponse d'objet du système solaire.
- **Affichage dans une liste :** `getCatalogObjectTitle` et `getCatalogObjectSubtitle` (`src/helpers/journal/sessions.ts`). Le sous-titre traduit la catégorie via `tools/journal/sessions/add` (`observedObjects.categories`) : toute nouvelle catégorie de l'API doit y être ajoutée dans les trois langues, sinon sa valeur brute s'affiche. Le libellé de catalogue (Messier, NGC, IC) n'est déduit que d'un préfixe suivi d'un numéro, pour ne pas étiqueter « IC » un nom comme « Icarus ». `getCatalogObjectTitle` n'affiche que `name` quand l'objet a un nom propre différent de sa désignation (plus de « Primary · Name »), utilisé par le Journal, l'outil Conjonctions et `ObjectPicker`.
- **Images d'un objet** (`CatalogObjectImage`/`CatalogObjectImageSky` — catalogue V3 alpha.12) :
  `content.images[]` sur la fiche complète ET un `image: CatalogObjectImage | null` allégé directement
  sur `CatalogObjectSummary` (donc déjà présent dans les listes en vrac `/v3/objects`/`/v3/objects/search`,
  sans requête par objet — indispensable pour le planétarium, qui ne voit jamais que des résumés en
  masse). `image.sky` (coins RA/Dec dans cet ordre fixe : haut-gauche, haut-droit, bas-droit,
  bas-gauche + `fov`/`method`/`render?`) n'est présent que pour les DSO réellement calés sur le ciel
  (`origin: "planetarium"`) — voir `layers/DsoImageLayer.ts` plus bas. **Ne jamais interpoler ces
  coins en RA/Dec brut** (certains chevauchent RA 0°/360° ou sont proches d'un pôle céleste) : toujours
  convertir en vecteurs 3D unitaires d'abord. Préférer `thumb` à `url` pour une vignette (une liste),
  `url` pour un usage pleine taille ; `credit` doit être affiché dès qu'il est fourni.
- **Position d'un objet à une date donnée, résolue une fois pour toutes** (`getObjectEquatorialCoordinateResolver`,
  `src/helpers/catalog/objectEphemeris.ts`, extrait de la courbe d'altitude d'`ObjectDetailsScreen`) :
  renvoie une fonction `(atDate: Date) => EquatorialCoordinate` — position fixe (`object.position`) si
  présente, sinon l'éphéméride du système solaire (`ephemeris.body` : `sun`/`moon`/`planet`, seul
  `provider === "observerly"` géré, `null` sinon). Réutilisée par `ObjectDetailsScreen` (sa courbe
  d'altitude) et par l'outil Conjonctions (recherche de rapprochements dans le temps) — tout nouveau
  besoin de suivre un objet du catalogue dans le temps doit repartir de cette fonction plutôt que de
  réimplémenter le `switch` sur `ephemeris.body`.

### Suivi personnel d'un objet (`src/types/statistics/ObjectObservationRecord.ts`, `src/store/userData.store.ts`)

Bouton favori (header d'`ObjectDetailsScreen`, `trailingElement` de `ScreenHeader`) + section « Mon
suivi » (compteurs observé/dessiné/photographié, notes personnelles) sur la fiche objet. Les
compteurs affichés ne sont PAS lus directement sur `ObjectObservationRecord` : ils passent par
`getObservedObjects(sessions, objectsObserved).get(objectId)` (voir plus bas), pour qu'une session où
cet objet a été coché photographié/dessiné/observé à l'oculaire fasse aussi avancer ces compteurs,
pas seulement les `+1` manuels de cette fiche.

- **`statistics.objectsObserved: Record<string, ObjectObservationRecord>`** — clé = `CatalogObjectSummary.id`,
  jamais l'objet lui-même (décision utilisateur, comme `trackedSatellites` qui ne garde que des IDs
  NORAD) : `{ favorite, lastObservedAt, observationCount, drawingCount, photographCount, notes }`.
  Dictionnaire creux (un objet n'y apparaît qu'après une première interaction), pas un enregistrement
  par objet du catalogue déjà vu autrement (ex: une session).
- **Quatre actions** (`toggleFavoriteObject`, `incrementObjectObservationCount`, `setObjectNotes`,
  `recordObjectViewed`) créent l'enregistrement de l'objet s'il n'existe pas encore. Mettre en
  favori, incrémenter un compteur ou simplement **ouvrir la fiche** (`recordObjectViewed`, appelé une
  fois l'objet chargé) posent tous `lastObservedAt` à maintenant ; en retirer un favori ne l'efface
  pas, c'est un historique. Les notes sont en état local dans `ObjectDetailsScreen`, commitées au
  store seulement à la perte du focus du champ (pas à chaque frappe, pour ne pas écrire — et
  persister sur AsyncStorage — à chaque caractère) ; resynchronisées seulement au changement d'objet,
  pas à chaque mise à jour du store (sinon un `+1` ailleurs sur la même fiche écraserait un brouillon
  de notes en cours de frappe).
- **`recordObjectViewed(objectId, { primary, name, category, magnitude })`** cache aussi ce résumé
  minimal du catalogue sur l'enregistrement (`ObjectObservationRecord.primary/name/category/magnitude`,
  tous optionnels — absents pour un enregistrement posé avant cet ajout, ou jamais visité). C'est la
  seule façon de savoir si un id "touché" seulement via sa fiche (jamais en session) est un Messier,
  sa catégorie ou sa magnitude, nécessaire pour les stats et succès ci-dessous.
- **`Journal.tsx`, dernier objet observé :** la plus récente de deux sources — la session la plus
  récente avec au moins un objet observé (son dernier objet ajouté), et le `lastObservedAt` le plus
  récent de `objectsObserved`. Favoriser/incrémenter/consulter un objet depuis sa fiche fait donc
  remonter la carte « Dernier objet observé » du Journal même sans passer par une session complète.
- **`getObservedObjects(sessions, objectsObserved, year?)`** (`src/helpers/journal/sessions.ts`)
  fusionne les deux sources en une seule liste d'objets distincts : un enregistrement
  `objectsObserved` ne compte que s'il a une activité réelle (favori ou un compteur > 0) ET un résumé
  en cache (sinon impossible de savoir si c'est un Messier/sa catégorie). Base commune de
  `getObjectObservationStats` (stats « Objets observés »/« Messier observés »/« Objet le plus
  observé » du Journal — ce dernier sur le cumul des trois compteurs, plus seulement « observé à
  l'oculaire »), `getAchievementStats` (succès, voir plus bas) et de la grille du catalogue Messier.
  - **`year` (3ᵉ paramètre, `number | null`, défaut `null`) :** scope les compteurs rapides sur une
    année précise plutôt que leur total cumulé, via les timestamps individuels ci-dessous. `null`
    garde l'ancien comportement (total brut), utilisé par `achievementStats.ts`,
    `ObjectDetailsScreen` et `MessierScreen`.
  - **`ObjectObservationRecord.observationTimestamps`/`drawingTimestamps`/`photographTimestamps`
    (`number[]`, un timestamp ajouté à chaque incrément par `incrementObjectObservationCount`) :**
    nécessaires pour scoper un compteur rapide par année (`lastObservedAt` seul est tous compteurs
    confondus, pas assez précis pour ça) — permet au classement « objets favoris »/« par type
    d'objet » de Statistiques de prendre en compte, même sur une période choisie, un objet suivi
    seulement depuis sa fiche et jamais ajouté à une session. **Un compteur incrémenté avant cet
    ajout n'a pas de timestamp rétroactif** : il n'apparaît dans la vue « année en cours » qu'à son
    prochain incrément, bien qu'il compte déjà dans « Depuis le début ».

### Accueil : titre dynamique du header (`src/screens/Home/HomeScreen.tsx`, `src/helpers/home/greeting.ts`)

- **`getHomeGreeting(t, { score, isNight, firstName })`** choisit une courte phrase pour le titre du
  `ScreenHeader` de l'accueil, selon `getObservabilityScoreBand(score)` (`"bad"|"medium"|"good"|null`,
  `WeatherDataContext`) croisé avec `isNight` (jour/nuit). `score === null` (conditions non
  calculables) retombe sur une phrase alternative, personnalisée (`firstName`, profil connecté) ou
  générique (non connecté) — toutes les clés vivent sous `common.json:home.greeting` (3 langues),
  `score.{night,day}.{bad,medium,good}` et `fallback.{night,day}.{personalized,generic}`.
- **`isNightNow(location, now?)`** : nuit astronomique (`getAstronomicalNightWindow`) si la position
  est connue, sinon repli sur une plage horaire fixe (pas de dépendance à la météo).

### Accueil : « À voir ce soir » (`src/screens/Home/components/Tonight/`, `src/helpers/catalog/tonightPicks.ts`)

- Réutilise `getTonightPicks` (déjà utilisé par `SearchScreen`) plutôt qu'une logique propre, avec un
  nouveau paramètre optionnel `options.categories` (passe `kind: "dso"` à `listObjects`, donc exclut
  les étoiles côté API, plus un filtre `category` côté client) : sur l'accueil, restreint à
  `["galaxy", "nebula", "cluster"]` — pas d'étoile isolée, moins parlant en un coup d'œil qu'une cible
  à pointer. `SearchScreen` continue d'appeler la fonction sans `options` (comportement inchangé).
- Même convention de rafraîchissement que `SearchScreen` : recalcul à chaque focus
  (`useFocusEffect`), différé via `InteractionManager.runAfterInteractions`.

### Widgets de l'accueil (`src/components/widgets/`, `src/screens/Home/components/widgets/`, `src/screens/Home/CustomizeWidgets/`, `src/helpers/widgets/`, `src/types/widgets/`)

Grille de petits widgets sous « À voir ce soir », activables/désactivables et réordonnables par
l'utilisateur, chacun dérivé d'un outil existant (score d'observabilité, lune, viseur polaire,
météo, Kp/aurores, prochain passage ISS/CSS, prochain lancement, APOD, horloges). Entrée depuis
l'icône `LayoutGrid` du `ScreenHeader` de l'accueil (`handleCustomizeWidgetsPress`), route
`/customize-widgets` (`app/(home)/customize-widgets.tsx`). La zone « actus » vue sur la maquette
(petites infos ajoutées dynamiquement depuis la base de données) reste **hors périmètre** : ne pas
la construire ni la simuler tant que ses specs ne sont pas données.

- **Préférences** (`HomeWidgetPreference[]` dans `src/types/widgets/HomeWidget.ts`, store
  `userData.store.ts` → `homeWidgets`, par défaut `getDefaultHomeWidgetPreferences()` = tout activé,
  dans l'ordre du registre) : `{ id, enabled, size?, satelliteChoice? }`. `size`/`satelliteChoice`
  sont des champs optionnels typés un par besoin plutôt qu'un `config: Record<string, unknown>`
  générique — pas d'abstraction avant qu'un deuxième besoin la justifie.
  `mergeHomeWidgetPreferences(stored)` comble les ids manquants (widget ajouté au registre depuis la
  dernière ouverture de l'écran) : toujours la liste complète des widgets connus, jamais un
  sous-ensemble périmé — utilisé à la fois par `HomeScreen` (avant de filtrer sur `enabled`) et par
  `CustomizeWidgetsScreen`.
- **Registre** (`src/helpers/widgets/widgetsRegistry.ts`, `HOME_WIDGETS_REGISTRY`) : un élément par
  widget (`id`, `size` par défaut, `icon`, `titleKey`, composant). Ajouter un widget = un composant
  dans `src/screens/Home/components/widgets/` + une entrée ici + les clés `home/widgets.json`
  correspondantes (3 langues) + un id dans `HOME_WIDGET_IDS`.
- **Grille** (`src/components/widgets/WidgetGrid/`) : 4 tailles (`"1x1"|"2x1"|"1x2"|"2x2"`) sur une
  grille à 2 colonnes, bin-packing par `packWidgets` (`src/helpers/widgets/widgetGrid.ts`). Tuiles
  positionnées en absolu à partir de `tileWidth`/`rowHeight`, délibérément **découplés**
  (`ROW_HEIGHT_RATIO = 0.62`) : une tuile `1x1` est en paysage (plus large que haute), pas carrée,
  demande explicite sur maquette. La taille effective d'un widget est `pref.size ?? définition.size`
  du registre (voir Réglages ci-dessous pour l'override utilisateur).
- **`WidgetCard`** (`src/components/widgets/WidgetCard/`) : chrome commun (icône + titre, overlay de
  verrouillage PRO optionnel) et un mode **fond image** (`backgroundImage?: ImageSourcePropType`,
  `ImageBackground` sans `imageStyle` — s'appuie sur `overflow: hidden` + `borderRadius` du
  conteneur, comme `LockedFeatureCard`) avec un bandeau de contraste (`backgroundScrim`) et un
  titre blanc. Voir le piège `ImageSourcePropType`/`number` en §2 ci-dessus pour
  `hasBackgroundImage`.
- **Réglages** (`CustomizeWidgetsScreen.tsx`) : active/désactive (`SwitchButton`), retaille (4 puces
  `1x1`/`2x1`/`1x2`/`2x2`, utile pour combler un trou que `packWidgets` laisse parfois sans imposer
  de réarrangement automatique), configure (puces ISS/CSS pour `nextSatellitePass` — retaper le choix
  déjà actif revient au comportement par défaut du widget plutôt que de rester bloqué dessus), et
  réordonne par **glisser-déposer** (`DraggableWidgetRow`, voir le piège gesture-handler/reanimated
  en §2) :
  - Poignée dédiée (`GripVertical`) plutôt que la ligne entière, pour ne jamais entrer en conflit
    avec le switch/les puces ni avec le scroll vertical de l'écran.
  - `Animated.View layout={LinearTransition}` anime automatiquement les lignes NON tenues vers leur
    nouvelle position dès que l'ordre change dans le tableau de préférences ; seule la ligne
    activement glissée est pilotée à la main (`translateY` via `useSharedValue`).
  - L'index de dépose se calcule au relâchement (`runOnJS`) à partir des hauteurs de chaque ligne
    mesurées par `onLayout` (pas uniformes : bloc de retaille sur toutes les lignes, bloc
    satellite en plus sur `nextSatellitePass`) : nombre de lignes (hors celle glissée) dont le
    centre d'origine est au-dessus du centre de la ligne glissée après translation — évite tout
    calcul d'index décalé (off-by-one) par rapport à un calcul par seuils.
- **Widgets swipeables non cliquables** (`ClockWidget` : heure sidérale locale/TU/fuseaux
  enregistrés ; `WeatherWidget` : température+humidité puis couverture nuageuse, données de
  `useWeatherData()`, aucun nouvel appel réseau) : `onPress` est volontairement **omis** sur leur
  `WidgetCard` (son `TouchableOpacity` est déjà `disabled={!handlePress}` dans ce cas) — un
  `onPress`, même minime, intercepte le geste et rend le swipe interne très difficile.
- **`MiniPolarScopeReticle`** (`src/components/rendering/PolarScopeReticle/`) : reticle *dédié* au
  format widget plutôt qu'une réutilisation de `PolarScopeReticle` (ce dernier a des offsets en
  pixels absolus pensés pour un affichage plein écran, explicitement marqués « ne pas simplifier
  sans retester sur device » — inutilisables en dessous de ~150px). Taille mesurée par `onLayout`
  côté `PolarScopeWidget` (responsive, contrairement à l'outil plein écran).
  - **Piège rencontré** : l'outil réel utilise **deux formules différentes** pour placer l'étoile de
    référence selon l'hémisphère — `SouthPolarScopeReticle` via `polarToCartesian` (convention du
    projet : 0° en haut, sens horaire), `NorthPolarScopeReticle` via un calcul `cos`/`sin` brut avec
    axe Y inversé plus une rotation SVG de 90° supplémentaire sur le point seul. Les deux se
    ramènent, pour le même angle, à des points relatifs opposés : `(sin θ, cos θ)` au nord contre
    `(sin θ, −cos θ)` (= `polarToCartesian`) au sud — un miroir horizontal ET vertical entre les deux,
    vérifié par calcul matriciel de rotation. `MiniPolarScopeReticle` prend donc une prop
    `hemisphere: "north" | "south"` et reproduit la formule propre à chacune plutôt qu'une seule
    formule partagée. Les constantes/détection d'hémisphère communes aux deux reticles
    (`POLARIS_RIGHT_ASCENSION_DEGREES`, `SIGMA_OCTANTIS_*`, `SOUTH_CONSTELLATION_LABEL`,
    `detectHemisphere`) ont été extraites de `PolarScopeScreen.tsx` vers
    `src/helpers/astrometry/polarAlignment.ts` pour cette réutilisation, sans changement de
    comportement sur l'écran outil.
- **Image en fond plutôt qu'icône**, quand disponible : `NextLaunchWidget` (photo du lanceur,
  `getLaunchImageUrl`, déjà utilisé par l'outil Lancements), `NextSatellitePassWidget` (illustration
  ISS/CSS, `satelliteIllustrations` de `variables.ts`, déjà utilisé par `SatelliteStationCard`),
  `ApodWidget` (`apod.hdurl ?? apod.url` — **jamais `url` seul**, vide ou cassé sur certains posts ;
  même repli que `ApodScreen`, piège déjà rencontré une fois ici).

### Illustrations de catégorie quand il n'y a pas de vraie photo (`src/components/CatalogObjectIcon/`, `src/helpers/catalog/categoryIllustration.ts`, `catalogIllustrations.config.ts`)

- `content.images` de la fiche complète peut maintenant contenir de vraies photos (voir
  `CatalogObjectImage` dans `CatalogObject.ts`, §2 Catalogue d'objets) : une pastille d'illustration
  bitmap (fond `primary.main`) ne sert plus de repli QUE quand c'est vide, un cran au-dessus du simple
  pictogramme Lucide par catégorie (`categoryIcon.ts`, conservé comme repli final).
- **Tout le mapping vit dans `catalogIllustrations.config.ts`** (le seul fichier à éditer pour changer
  une image) : un registre d'images (`assets/images/catalog-icons/*.png`, toutes en 512×512 — une
  image plus petite s'affiche floue une fois agrandie à 150px, déjà vu une fois) puis trois tables
  couvrant exhaustivement les `(category, type)` réels de `/v3/objects` (vérifiés en direct avec
  l'utilisateur), le système solaire par id catalogue stable (`SS-SUN`, `SS-SATURN`...) — `type` n'y
  suffit pas, toutes les planètes partagent `type: "planet"` — et les comètes/astéroïdes en
  préparation (`kind: "small_body"`, 0 objet au catalogue à ce jour). Une valeur `null` retombe sur le
  pictogramme Lucide plutôt que d'afficher une image qui ne correspond pas.
  `categoryIllustration.ts` ne fait que la résolution, sans aucune logique propre.
- `CatalogObjectIcon` (`object`, `size`, `contentSize`, `backgroundColor?`) : le composant partagé,
  utilisé par `SearchResultRow`, le héros de `ObjectDetailsScreen` (150px, affiché seulement en repli
  quand l'objet n'a pas de vraie photo — sinon c'est elle qui occupe tout le héros, voir §4
  `ScrollHeader`), `ObjectSelectionSheet` (synthétise `{id, category: "solar_system"}`
  depuis `SOLAR_SYSTEM_CATALOG_ID` tant que la fiche complète d'un corps du système solaire n'a pas
  répondu), et `ConjunctionCard` (x2, badges qui se chevauchent). `ObjectPicker`/`IconButtonCard` n'en
  a pas besoin : `IconButtonCard` a gagné une prop `badgeContent` générique à la place, pour ne pas
  étendre son union `icon`/`date` à un troisième cas qu'un seul appelant utilise.
- Lacunes connues (pas un oubli, juste pas encore d'image dédiée) : la Lune (`SS-MOON`), et la
  catégorie `other` (`nova`/`other` — `other.png` existe mais est entièrement blanc, export à refaire
  avant de le câbler).

### Suivi de satellites (`src/types/satellites/`, `src/helpers/api/satellites/`, `src/helpers/satellites/`)

- **Routes :** `/v3/norad` (catalogue CelesTrak — liste paginée, recherche par id ou par nom partiel
  insensible à la casse, lot par liste d'ids) et `/v3/satellite` (relais N2YO — TLE, position
  instantanée, passages visibles). Helpers : `src/helpers/api/satellites/norad.ts` et `tracking.ts`,
  même principe try/catch/`console.log`/`null` que `getLauncherById`.
  - **`/v3/norad/:query` (recherche par id ou nom) pagine en opt-in** (`page`/`limit`, mêmes bornes
    que la liste principale : défaut 100, max 500) : sans ces paramètres, la réponse garde sa forme
    d'origine (`{ data: [...] }`) ; avec, elle devient `{ page, limit, total, data }`. Sans pagination,
    une requête large comme "starlink" renvoie plus de 13 000 résultats d'un coup — vérifié en
    direct. `findNoradSatellites` (sans pagination, compat ascendante) et `searchNoradSatellites`
    (paginée, `norad.ts`) coexistent : la seconde sert à `useSatelliteNameSearch`
    (`src/hooks/useSatelliteNameSearch.ts`), qui alimente le champ "Nom" d'`AddSatelliteModal` en ne
    demandant que les ~30 résultats affichés, avec le total réel du serveur pour signaler qu'il y en
    a davantage.
- **Unions ouvertes :** `object_type.label`, `ops_status.label` (catalogue) et `quality` d'un passage
  (suivi) sont des identifiants à traduire, pas du texte à afficher tel quel — toujours un cas par
  défaut (`src/helpers/satellites/labels.ts`).
- **Position et trace au sol calculées localement (SGP4, `satellite.js`), pas via l'API en boucle :**
  `/v3/satellite/position` plafonne à 300 s par appel, insuffisant pour la fenêtre de trace (45 min
  passées + 90 min à venir) de la fiche satellite. Un seul TLE récupéré à l'ouverture de l'écran
  suffit ensuite à tout calculer côté app (`src/helpers/satellites/propagation.ts`), même principe que
  les calculs Soleil/Lune (§5). Position live rafraîchie toutes les secondes, trace au sol toutes les
  60 s, chacune dans son propre `useFocusEffect`/`setInterval`, actif seulement tant que l'écran a le
  focus.
- **Satellites mis en avant (`src/helpers/satellites/featured.ts`) résolus par recherche de nom**, pas
  par id NORAD codé en dur : la route catalogue accepte un nom partiel, ce qui évite de fabriquer un id
  non vérifié.
- **Carte du monde (`SatelliteGroundTrackMap`) :** tracé SVG maison en pointillés (`<Pattern>` +
  `<Circle>` de `react-native-svg`), projection équirectangulaire simple, données terrestres Natural
  Earth 1:110m (domaine public). Pas de `react-native-maps` : rendu 2D stylisé choisi plutôt qu'une
  vraie carte, pour rester fidèle à la maquette sans dépendance supplémentaire. Le point de position
  actuelle a un halo animé en boucle (`Animated.Circle` de `react-native-svg`, rayon/opacité
  interpolés, `useNativeDriver: false` — pas de pilotage natif possible sur des props SVG). Prop
  `embedded` : désactive le fond/arrondi/padding propres au composant quand il est posé dans un bloc
  déjà sombre (voir le header fusionné de `SatelliteDetailsScreen`, §4 `ScreenHeader`).
- **Accès PRO :** `isProUser(authUser)` (`src/helpers/auth/subscription.ts`) teste `role` parmi
  `SUBSCRIBER`/`PARTNER`. Premier usage de ce genre de garde dans l'app ; généralisé en
  `LockedFeatureCard` (§4) plutôt que construit en carte unique pour cet écran, puisqu'un même besoin
  existait déjà ailleurs (voir Météo spatiale, Éclipses, Conjonctions, Carte de pollution lumineuse).
  Condition d'affichage de la section « Mes satellites » corrigée (était inversée : affichait la
  carte verrouillée aux comptes PRO et la liste réelle aux comptes non-PRO).
- **« Mes satellites » :** liste purement locale (`trackedSatellites: number[]` dans
  `userData.store.ts`), l'API n'a pas de liste de suivi côté serveur — même principe que
  `observatories`/`pinnedTools`.
- **Illustrations des cartes station (ISS, CSS/Tiangong)** : `satelliteIllustrations`
  (`src/helpers/variables.ts`), indexé par `norad_id`, typé `Record<number, ImageSourcePropType>` —
  un littéral à clés fixes n'a pas de signature d'index, TS refuse sinon toute lecture avec une clé
  non littérale comme `station.catalog.norad_id`. `SatelliteStationCard` passe directement ce
  `require(...)` à `source` (pas `{ uri: ... }`, qui attend une URL et pas un id d'asset local).

### Transits de satellites devant le Soleil ou la Lune (`src/screens/Tools/SatelliteTransits/`, `src/helpers/satellites/transits.ts`, `transitGroundPath.ts`)

Généralisé depuis une première version limitée à l'ISS × Soleil (route et dossier renommés au passage,
`/tools/iss-transits` → `/tools/satellite-transits`, i18n `tools/issTransits` → `tools/satelliteTransits`) :
corps visé réglable (Soleil, Lune, ou les deux — `TargetBody`, `TARGET_BODIES`) et satellite réglable
(ISS ou Tiangong — `TransitSatellite`, `TRANSIT_SATELLITES`, mêmes chaînes de recherche que
`FEATURED_STATIONS`, `src/helpers/satellites/featured.ts` : `"ISS (ZARYA)"`/`"CSS (TIANHE)"`). Réutilise
le même TLE que le suivi de satellites (`getSatelliteTle({ name })` + `parseTle`), pas de nouvel appel
API. Le type de résultat (`BodyTransit`, ex-`SolarTransit`) porte un champ `body` (`"sun" | "moon"`) qui
suit le transit jusqu'à la fiche détail (query param `body`, avec `satellite`).

- **Recherche en 4 étapes, du moins cher au plus cher** (`findBodyTransits`/`findNextBodyTransit`,
  cœur commun `scanBodyTransits`, ex-`findSolarTransits`/`scanSolarTransits`, désormais paramétrées par
  `TargetBody` — coordonnée équatoriale + diamètre angulaire apparent — et par la taille physique du
  satellite) : (1) scan grossier (pas 60 s) sur la fenêtre choisie pour repérer les rares passages où
  le satellite **et** le corps visé sont au-dessus d'un seuil d'altitude (~10°, décision utilisateur,
  corps testé seulement si le satellite l'est déjà — court-circuit) ; (2) scan moyen (pas 500 ms) dans
  chaque fenêtre survivante pour repérer le minimum local de séparation angulaire
  (`getAngularSeparation` d'Observerly — **attention**, ses clés sont les lettres grecques `θ`/`φ`,
  pas `theta`/`phi`, sinon `NaN` silencieux) ; (3) une marge large (`CANDIDATE_MARGIN_FACTOR`) écarte
  les fenêtres clairement hors sujet avant (4) l'affinage fin (pas 20 ms, ±4 s) qui précise l'instant
  de rapprochement minimal et les instants d'entrée/sortie (franchissement du seuil
  rayon-corps+rayon-satellite, même technique de recherche de franchissement que
  `findPreviousHorizonCrossing`/`findNextHorizonCrossing` d'`altitudeCurve.ts`).
- **« Les deux » (Soleil et Lune) : une recherche par corps, pas une recherche unique** — les deux
  corps n'ayant ni la même position ni le même diamètre apparent, `SatelliteTransitsScreen` lance
  `findBodyTransits`/`findNextBodyTransit` une fois par corps sélectionné et fusionne les résultats
  triés par date (`BodyTransit.body` distingue chaque carte, icône Soleil/Lune sur `TransitCard` via
  `BODY_ICONS`). Pour « trouver le prochain transit » en mode « les deux », les deux recherches
  tournent (chacune jusqu'à `NEXT_TRANSIT_MAX_DAYS`) et seul le transit le plus proche dans le temps
  est gardé.
- **`findNextBodyTransit`** (bouton « trouver le prochain transit ») réutilise le même cœur avec
  arrêt au premier transit confirmé (`stopAtFirst`), sur une fenêtre ouverte de `NEXT_TRANSIT_MAX_DAYS`
  (180 j) à partir de maintenant — peut prendre plusieurs secondes, disclaimer affiché à l'écran.
- **Position topocentrique du satellite** (`getTopocentricPosition`, dans `propagation.ts`) :
  `eciToEcf` + `ecfToLookAngles` de `satellite.js/dist/transforms.js` attendent la position de
  l'observateur en **radians** et une élévation en **km**, et renvoient azimut/élévation en
  **radians** — conversions faites dans ce wrapper, le reste de l'app (Observerly) reste en degrés.
- **Taille physique du satellite :** aucune donnée réelle dans le catalogue satellite — approximation
  par satellite dans `TRANSIT_SATELLITES` (109 m pour l'ISS, sa plus grande longueur ; 55 m pour
  Tiangong, structure en T une fois les 3 modules amarrés), même simplification que les calculateurs
  grand public (transit-finder.com).
- **Schéma à l'échelle** (`TransitDiagram`) orienté d'après la vraie géométrie calculée : direction de
  déplacement du satellite par rapport au corps visé et sa position signée au rapprochement minimal
  (`pathAngleDeg`/`offsetXArcmin`/`offsetYArcmin` sur `BodyTransit`, calculés dans
  `refineTransitAround` à partir des échantillons déjà affinés). Couleur du disque selon `transit.body`
  (`BODY_DISC_COLORS` : jaune pour le Soleil, gris pour la Lune). Convention assumée : axe X =
  azimut croissant, axe Y = altitude croissante — ignore l'angle parallactique réel par rapport au
  zénith (simplification, pas une vraie carte de recherche). Prop `lineColor` (défaut
  `primary.main`) à adapter au fond : `accent.light` dans la fiche détail (fond héros `primary.main`).
  Extension du trait et taille de la flèche en **ratio** du rayon affiché, pas en pixels fixes :
  une valeur fixe plaçait la flèche hors du canevas SVG aux petites tailles (64 px dans
  `TransitCard`) — vérifié en direct.
- **Ligne de visibilité au sol** (`transitGroundPath.ts`, fiche détail uniquement) : pour chaque
  instant autour du transit (±40 s, pas 2 s), point où un observateur verrait le satellite exactement
  centré sur le corps visé = intersection de la droite corps→satellite (prolongée) avec la Terre, même
  principe géométrique qu'un trajet d'ombre d'éclipse. **Intersection avec l'ellipsoïde WGS84, pas
  une sphère** : vérifié en direct contre un vrai transit solaire calculé par l'app, une sphère (rayon
  équatorial ou moyen) plaçait le point à 30-40 km de l'observateur réel selon la latitude
  (aplatissement terrestre ignoré) ; l'ellipsoïde ramène l'écart à l'ordre de la distance de
  traversée elle-même (quelques km). **Pour un transit lunaire, cette ligne est plus approximative,
  non vérifiée en direct** : la Lune (~384 000 km) est bien trop proche pour traiter sa direction
  comme fixe depuis le centre de la Terre (contrairement au Soleil), la parallaxe lunaire n'est pas
  corrigée. Largeur de bande approximée par parallaxe (déplacement au sol ≈ angle du seuil × distance
  oblique du satellite, le corps visé ne bougeant quasiment pas sur une si petite distance, Lune
  comprise) — précision annoncée à l'écran, pas une frontière exacte. Exports
  `getEciPosition`/`eciPositionToGeodetic` dans `propagation.ts` (position ECI brute, nécessaire pour
  combiner position satellite + direction du corps visé dans le même repère).
- **Avertissement de sécurité oculaire affiché seulement pour un transit solaire**
  (`transit.body === "sun"`, fiche détail) : regarder la Lune, même pendant un transit, ne présente
  aucun danger.
- **Sélection de lieu sur la carte, ou par recherche de ville** (écran liste) :
  `MapView`/`MapTargetMarker` + appui pour placer le repère (même pattern que `StepOne` d'ajout
  d'observatoire), altitude saisie à part (`InputWithIcon`) — la géocodification inverse d'un point
  tapé au hasard (carte) ou trouvé par nom (`InputWithIcon` recherche, `fetchLocation(query)` sans
  `"::"`) ne la fournit pas (`elevation: null` dans les deux cas). Lieu jamais persisté (pas de nouvel
  observatoire créé), transmis à la fiche détail en query params (`lat`/`lon`/`elev`, avec `body`/
  `satellite` de la route `/tools/satellite-transits/[id]`) pour réaffiner le même transit avec le
  même observateur/corps/satellite — sans ces query params (lien direct), repli sur la position
  effective de l'app et sur Soleil/ISS (comportement d'origine). Carte recentrée par `animateToRegion`
  après une recherche réussie ou un retour à la position courante (`initialRegion` de `MapView`
  n'agit qu'au tout premier rendu, même piège que `StepOne`).
- **Période personnalisée** (dates de début/fin plutôt que des puces fixes 3/7/14 jours) : via
  `DateRangeField` (§4, partagé avec l'outil Conjonctions), même découpage Android/iOS que les dates
  d'`AddSession` (Journal), simplifié en mode date seule (pas d'heure).
- **`LocationBanner` généralisé et relocalisé** de `SatelliteTracker/components/` vers
  `src/components/layout/LocationBanner/` (partagé) : gagne une prop `message` optionnelle
  (texte déjà traduit, passé par l'appelant) qui remplace le texte par défaut spécifique aux passages
  visibles (« Passages vus depuis... »), sans changer son comportement pour `SatellitesScreen`.
- **Carte explicative avant tout calcul** (`InfoCard` + bloc technique) : affichée tant qu'aucune
  recherche n'a encore été lancée (ni « Rechercher », ni « Trouver le prochain transit »), texte
  générique (ne nomme plus l'ISS/le Soleil spécifiquement).

### Conjonctions entre deux astres (`src/screens/Tools/Conjunctions/`, `src/helpers/catalog/conjunctions.ts`)

Calcule les rapprochements angulaires entre deux objets quelconques du catalogue (planète, Lune,
Soleil, étoile, DSO) — pas seulement les planètes entre elles. Même esprit que les transits ISS
(lieu + altitude minimale réglés sur la carte, période personnalisée ou bouton « prochaine
conjonction », résultats filtrés par visibilité locale) mais **pas réutilisable tel quel** : les deux
corps bougent bien plus lentement (heures/jours, pas secondes), ce qui change complètement
l'algorithme de recherche.

- **Sélection des deux objets : une recherche catalogue normale suffit** (`ObjectPicker`,
  `useObjectSearch`, même pattern que la recherche d'objets observés d'`AddSession`) — vérifié en
  direct que `/v3/objects/search` renvoie déjà le Soleil/la Lune/les planètes au même titre que les
  étoiles/DSO (`q=mars` → `SS-MARS`), pas de picker spécial à construire. Chaque résultat choisi est
  reconverti en fiche complète (`getObjectById`) pour disposer de son éphéméride ou de sa position
  fixe, absentes du format liste.
- **Position de chaque objet : `getObjectEquatorialCoordinateResolver`** (voir plus haut), partagé
  avec `ObjectDetailsScreen`.
- **`findConjunction`/`isConjunction`/`isPlanetaryConjunction` d'Observerly ne sont pas
  réutilisables** : vérifié en lisant leur implémentation transpilée (`index.cjs`) — `isConjunction`/
  `findConjunction` ne recalculent jamais de position à partir de `datetime` (testent un `Target` à
  alt/az/ra/dec déjà figés, passés une fois) ; `isPlanetaryConjunction`/`findPlanetaryConjunction`
  recalculent bien via `getPlanetaryGeocentricEclipticCoordinate`, mais seulement pour deux `Planet`
  (jamais Lune/Soleil/catalogue). D'où une recherche écrite pour l'app, comme pour les transits ISS.
- **Recherche en deux temps, pas celle des transits ISS** (vérifié en direct, deux bugs corrigés
  avant intégration) :
  1. Un pas grossier d'1h (pas 6h, testé puis abandonné : beaucoup de passages de visibilité
     nocturne, pour un objet proche du Soleil comme Vénus, ne duraient que 6-12h — un pas de 6h n'y
     laissait qu'1-2 échantillons, insuffisant pour repérer quoi que ce soit) construit des segments
     contigus « les deux objets visibles » (`buildVisibleRuns`), puis ne garde que le point le plus
     bas de chaque segment — une série « une valeur par nuit » environ.
  2. Les minima locaux de **cette série** (pas des échantillons bruts) donnent les candidats, affinés
     ensuite avec une fenêtre resserrée (±3h puis ±30min). Nécessaire : chercher les minima
     directement sur les échantillons bruts (comme les transits ISS) donnait ~114 quasi-doublons pour
     un seul rapprochement Vénus-Saturne (une entrée par nuit pendant tout le rapprochement, visible
     sur plusieurs semaines) plutôt qu'un seul résultat par évènement réel.
  Validé contre un scan indépendant plus fin : Lune-Mars retrouve les mêmes rapprochements qu'un scan
  brut à 15 min ; Vénus-Saturne retrouve le vrai minimum global (0,73°) ; Jupiter-Saturne ne trouve
  rien sur 3 ans, cohérent avec leur cycle réel (~20 ans, séparation géocentrique jamais sous 113°
  vérifiée sur la période).
- **Séparation calculée directement en équatorial** (`getAngularSeparation` sur ra/dec, pas sur
  azimut/altitude) : une rotation équatorial→horizontal conserve les angles, inutile de convertir
  pour la séparation — seule la visibilité (filtre d'altitude) a besoin de la conversion.
- **Couple à position fixe (deux étoiles/DSO)** : détecté en amont (`isStaticConjunctionPair`,
  compare la position à deux instants très éloignés) — leur séparation ne variant jamais, affiche
  directement cette valeur plutôt que de scanner la période pour rien.
- **`findNextConjunction`** : fenêtre ouverte à partir de maintenant, bon marché même sur plusieurs
  années (~3,5 s pour 3 ans, vérifié en direct) contrairement aux transits ISS — mais une conjonction
  plus rare que la fenêtre choisie (ex. grande conjonction Jupiter-Saturne, ~20 ans) ressort comme
  « aucune trouvée », assumé et annoncé par le disclaimer.
- **Fiche détail :** `SkyPreview` à deux repères (voir §4), centrée explicitement sur le point milieu
  de la conjonction (`getMidpointEquatorialCoordinate` d'Observerly) avec un `fieldDegrees` dérivé de
  la séparation plutôt que le cadrage automatique par défaut — sinon le cadrage se cale sur la figure
  de la constellation, pas sur les deux objets eux-mêmes.
- **Recherche de lieu par nom de ville** (`InputWithIcon`, `fetchLocation`), calquée exactement sur
  celle des transits de satellites (même `mapRef.animateToRegion` après une recherche réussie ou un
  retour à la position courante, même bouton `LocateFixed`) plutôt qu'un lien texte.
- **Accès PRO : outil entièrement verrouillé** (`access: "premium"` dans `tools.ts`, `LockedFeatureScreen`
  sinon, §4) — `tools/pro.json` annonçait jusqu'ici un accès partiel gratuit (« Planètes » vs « Tous les
  astres », `access: "freemium"`), incohérent avec la demande explicite de verrou total ; mis à jour en
  conséquence (`—` / `Inclus`, comme Éclipses) dans les 3 langues.

### Carte de pollution lumineuse (`src/screens/Tools/LightPollutionMap/`)

Outil entièrement PRO (`access: "premium"` dans `tools.ts`, contrairement au suivi de satellites qui
n'a qu'une section PRO) : `isProUser` gate l'écran entier, `LockedFeatureScreen` sinon (§4 — premier
usage de ce composant, qui normalise ce bloc pour Éclipses et Conjonctions également). Carte plein
écran immersive : pas de `ScreenHeader` classique, un chevron retour flottant à la place (écran dédié,
pas une modale par-dessus un autre écran) — format et langage visuel (boutons ronds translucides puis,
après une retouche demandée par l'utilisateur, cartes blanches) inspirés de `WeatherRadarMap` en plein
écran (§4).

- **Réutilise `LocationContext.fetchLocation` plutôt que d'appeler l'API directement** : cette
  fonction (déjà utilisée ailleurs dans l'app) géocode un nom de ville **et** interroge
  `/v3/lightpollution` pour ses coordonnées en un seul appel. Elle accepte aussi des coordonnées
  directes via une requête `"lat::lon"` (géocodage inverse + pollution lumineuse) — c'est ce qui sert
  à la sélection par appui sur la carte, sans code API supplémentaire.
- **Pas de sélection au départ :** la carte s'ouvre neutre (pas de marqueur ni de carte de résultat),
  seulement centrée sur la position « effective » de l'app (observatoire actif ou GPS) pour orienter
  la vue. Une recherche, un appui sur la carte ou le bouton « ma position » choisissent un lieu ; le
  bouton ✕ de la carte de résultat revient à « rien sélectionné ».
- **Style de carte sombre** (`src/helpers/map/darkMapStyle.ts`) : tableau `customMapStyle` Google Maps
  standard (routes/POI/transports masqués, libellés clairs), entièrement côté client.
- **Tuiles de l'atlas (World Atlas 2015) en overlay (`UrlTile`) :** `flipY` nécessaire (pyramide TMS,
  voir le piège §2). `maximumNativeZ` (pas `maximumZ`, voir le même piège) plafonné à la résolution
  d'origine (~1 km) pour que la couche reste visible (agrandie) en zoomant plus loin plutôt que de
  disparaître — valeur choisie par hypothèse, jamais vérifiée en direct (hôte des tuiles injoignable
  depuis un agent). Opacité réglable par l'utilisateur (`OpacitySlider`, voir le piège §2 sur les
  sliders maison), 75 % par défaut.
- **`MapTargetMarker`** (`src/components/MapTargetMarker/`, partagé) a gagné une prop `color`
  optionnelle (jaune par défaut, inchangé pour ses autres usages) : colore le marqueur selon le niveau
  Bortle du point affiché (`app_colors.bortleScale`). `key={color}` sur l'usage ici — voir le piège §2
  sur les `Marker` à enfants personnalisés qui ne suivent pas un changement de couleur seul. Un premier
  essai avec un marqueur-étiquette maison (nom du lieu accolé) a été abandonné : l'utilisateur a
  préféré un point seul, plus proche de ce que `MapTargetMarker` fait déjà ailleurs dans l'app.
- **`BortleScaleBar`** (composant local à l'écran) : dégradé `app_colors.bortleScale` en SVG (même
  technique que `StepTwo`, §4), en petit pour la légende statique et en grand avec le niveau courant
  mis en évidence pour la carte de résultat.
- **« Voie lactée visible/invisible » et « Magnitude limite » ne sont pas des données API**
  (`/v3/lightpollution` ne renvoie que `bortle`/`mpsas`/`location`/`source`) : valeurs de référence
  standard de l'échelle de Bortle, ajoutées dans `src/helpers/lightPollution/lightPollution.ts`
  (`getLightPollutionLimitingMagnitude`, `isMilkyWayVisible`) et `common.json` →
  `lightPollution.limitingMagnitude` (fr seulement, comme le reste du bloc `lightPollution` — jamais
  traduit en/it, trou pré-existant non comblé ici, voir §7).

### Météo spatiale (`src/screens/Tools/SpaceWeather/`)

- **Contrat API migré :** les routes `/kpi`, `/wind`, `/imf`, `/scales`, `/flares`, `/sun` et
  `/outlook` renvoyaient auparavant des `label` déjà traduits en français ; elles exposent maintenant
  des identifiants stables (`level`, nouveaux champs de type comme `NoaaSeverity`,
  `SolarFlareActivity`, `SunWavelengthLabel`…) à traduire côté app. Chaque identifiant a son
  dictionnaire dans `tools/spaceWeather.json` (`imagery.wavelengths.*`, `magneticField.level.*`,
  `scales.severity.*`, `solarFlares.activity.*`), dupliqué à l'identique en fr/en/it (vérifié : même
  jeu de clés dans les 3 fichiers). Plus aucun code ne doit lire un champ `label` comme texte
  affichable directement sur ces routes.
- **Deux nouvelles routes :** `/v3/solarweather/aurora` (prévision NOAA Ovation ; probabilité
  "ici" seulement si `lat`/`lon` passés) et `/v3/solarweather/outlook` (tendance Kp sur 27 jours, pas
  de `label` malgré un exemple de doc qui en montrait un — vérifié en direct, le champ n'existe pas).
  Helpers : `src/helpers/api/spaceWeather/aurora.ts` et `outlook.ts`, même principe que les autres
  fichiers du dossier.
- **Écran scindé en une carte par section** (`src/screens/Tools/SpaceWeather/components/`),
  l'ancien fichier faisant plus de 700 lignes : `SunImageryCard`, `SunSummaryCard`, `KpCard`,
  `OutlookCard`, `NoaaScalesCard`, `MagneticFieldCard`, `AuroraForecastCard`, `SolarWindCard`,
  `EventsCard`. Chaque carte récupère ses propres données au focus de l'écran (même philosophie que
  le reste de l'app), avec deux exceptions volontaires :
  - `imf`/`solarWind` restent récupérés dans l'écran parent et passés en prop à `MagneticFieldCard`/
    `SolarWindCard` : ils partagent un seul minuteur de rafraîchissement de 5 min côté API, un par
    endpoint aurait dédoublé ce minuteur ;
  - `noaaScales` est volontairement dupliqué entre `KpCard` (pour son badge) et `NoaaScalesCard` :
    appel léger, préféré au fil de props entre deux cartes sœurs sans lien direct.
  `SpaceWeatherScreen.tsx` ne garde que `ScreenHeader`, l'effet `imf`/`solarWind` et la composition
  des cartes ; `SpaceWeatherScreen.styles.ts` a été supprimé (plus aucun style au niveau de l'écran).
- **Accès PRO par carte, pas par écran** (demande explicite) : `KpCard`, `MagneticFieldCard`,
  `SolarWindCard` et `EventsCard` sont remplacées par `LockedFeatureCard` (§4) pour un compte non-PRO ;
  `NoaaScalesCard` et `AuroraForecastCard` restent gratuites. L'effet `imf`/`solarWind` de l'écran
  parent est sauté pour un compte non-PRO (ces deux cartes sont alors de toute façon verrouillées,
  pas la peine d'interroger les routes correspondantes).
- **Bloc « chez vous » d'`AuroraForecastCard` :** remplace un badge peu lisible par un encart coloré
  (icône + titre + probabilité en grand) juste au-dessus de l'image sélectionnée. Le titre s'adapte à
  la position réellement utilisée par l'app (`useLocation().isUsingObservatory` /
  `activeObservatory`) : nom de l'observatoire actif s'il y en a un, « Chez vous » seulement en
  position GPS — éviter d'afficher « Chez vous » pour la position d'un observatoire enregistré
  ailleurs.

### Simulateur de champ (`src/screens/Tools/FieldSimulator/`, `src/helpers/fieldSimulator/`)

Montre ce qu'un objet du ciel profond occupe réellement dans le champ d'un oculaire (cercle) ou
d'un capteur (rectangle), pour un ou plusieurs « setups » enregistrés, en mode simple ou comparaison
(4 max).

- **Un Setup n'est pas un télescope + un oculaire OU une caméra :** il peut porter plusieurs
  oculaires et plusieurs caméras à la fois (`Setup.ts`). `getFieldSimulatorCombos` (`setupCombos.ts`)
  met donc chaque Setup à plat en une combinaison par oculaire et par caméra (un Setup à 3 oculaires
  donne 3 lignes) ; les Setup sans télescope renseigné sont ignorés, aucun calcul de champ n'est
  possible sans sa focale.
- **Formules reprises du registre de Calculs astronomiques** (`src/helpers/calculations/calculations.ts`,
  `trueField`/`cameraField`) mais dupliquées dans `fieldOfView.ts` plutôt qu'importées : ce registre
  est couplé à la saisie manuelle de l'écran Calculs, pas à un Setup. Champ circulaire = champ apparent
  de l'oculaire ÷ grossissement ; champ rectangulaire = `2 × arctan(capteur ÷ (2 × focale))` par axe.
- **Taille angulaire de l'objet** (`objectAngularSize.ts`) fiable seulement pour : le ciel profond
  (`dso.size`, en **arcminutes** — vérifié en direct sur `/v3/objects/:id`, non précisé par la doc
  API) et la Lune (`getLunarAngularDiameter` en direct). Les autres planètes retombent sur
  `solarSystemAngularSizes.ts`, une table de diamètres apparents moyens approximatifs
  (volontairement incomplète, à corriger/enrichir au fil du temps) : `@observerly/astrometry` n'expose
  pas de distance géocentrique toute faite pour une planète quelconque (seulement Soleil et Lune), un
  vrai calcul en direct serait un chantier à part. Les puces rapides de l'écran restent limitées au
  ciel profond + Lune (seules tailles fiables), mais une planète reste simulable via la recherche.
- **Rien de présélectionné par défaut** (ni objet, ni setup) : contrairement à une première version,
  l'utilisateur choisit explicitement les deux avant de voir un résultat. Le champ de recherche garde
  le libellé choisi comme texte réel et éditable (pas une valeur de repli recalculée depuis l'objet
  sélectionné) : un `value` qui retombe sur `searchQuery || <titre de l'objet>` semble à l'usage « se
  réafficher tout seul » dès qu'on vide le champ, impossible à effacer pour de bon.
- **Aperçu du champ** (`FieldOfViewPreview`, SVG maison) : cercle ou rectangle pointillé, découpé au
  bord du champ (`ClipPath`). Utilise la photo réelle du catalogue (`content.images[0]`, via `Image`
  de `react-native-svg`, `preserveAspectRatio="xMidYMid slice"`) quand elle existe, à l'échelle
  calculée depuis `image.sky.fov` (calibration réelle de l'image) si disponible, sinon depuis la
  taille angulaire de l'objet en supposant la photo cadrée serré autour (approximation documentée en
  commentaire) — repli sur l'ancien rendu stylisé (ellipse à halo dégradé + étoiles de fond
  décoratives) si aucune image.
- **`CheckboxCard` + `trailing`** (§4) pour les lignes de sélection (valeur de champ alignée à droite).

### Éclipses (`src/screens/Tools/Eclipses/`, `src/helpers/eclipses/`, `app/tools/eclipses/`)

Port vers l'app, avec le nouveau design, de l'outil web dédié à l'éclipse de l'été
(`astroshare-public-tools`, eclipses.astroshare.fr) — repris fonctionnalité par fonctionnalité, pas
réécrit from scratch, sauf décisions explicites listées ci-dessous. Liste (`EclipsesScreen`, année +
filtre Toutes/Soleil/Lune + « visible chez moi uniquement » + carte « à ne pas manquer » via
`useNextEclipse` + `EclipseRow`) → fiche détail (`EclipseDetailsScreen`, aiguilleur sur le préfixe de
l'`id` de route `"solar-2027-08-02"`/`"lunar-2028-12-31"` vers l'un des deux écrans ci-dessous).

- **Circonstances locales : l'API fait le calcul, pas l'app — mais seulement pour le solaire.**
  `GET /v3/eclipses/{solar,lunar}?year=<calendarDate>&observer=<lat>,<lon>` (`year` prend ici une DATE
  complète, pas une année) renvoie un tableau à un seul élément avec de vraies circonstances par
  observateur (`type` devient `Observer{Partial,Total,Annular}Eclipse`, magnitude/obscuration/angles
  recalculés), vide si pas visible de ce point — c'est `getLocalSolarEclipse`
  (`src/helpers/api/eclipses/eclipses.ts`). **Vérifié en direct que ça ne marche PAS pour le lunaire**
  (mêmes magnitude/horaires quel que soit `observer`, y compris un point antipodal où la Lune est
  sous l'horizon) : pas de `getLocalLunarEclipse`, la visibilité lunaire par lieu est calculée côté
  app (`src/helpers/eclipses/celestialPosition.ts`, transformation équatoriale→horizontale RA/DEC
  d'après la position de la Lune à chaque contact, formule GMST/Meeus) via
  `getLunarContactsVisibility`/`isLunarEclipseVisibleFrom` (`lunarVisibility.ts`).
- **Formes d'évènement différentes entre solaire et lunaire malgré des noms de champ identiques**
  (`src/types/eclipses/Eclipse.ts`) : `SolarEclipseEvent.zenith` est un ANGLE, `LunarEclipseEvent.zenith`
  un POINT géographique ; ne pas confondre en portant du code de l'un vers l'autre.
  `SolarEclipseEventKey` n'a jamais que P1/P4 (jamais P2/P3, malgré le type qui les déclare côté API).
- **Carte (`EclipseVisibilityMap`, partagée solaire/lunaire) :** react-native-maps uniquement (pas
  Leaflet comme le site web), GeoJSON de l'API converti en `Polyline`/`Polygon` par
  `src/helpers/eclipses/geojson.ts` (coordonnées `[lon, lat]` GeoJSON → `{latitude, longitude}`
  attendu par react-native-maps). Masque "assombrir tout sauf..." par addition de polygones plutôt que
  découpe (même technique que le site) ; `<Polygon>` react-native-maps n'a PAS de prop `fillOpacity`
  séparée (seulement `fillColor`) — `fillColor`/`fillOpacity` du style sont donc combinés en une
  chaîne `rgba(...)` explicite (`hexToRgb`, exporté depuis `variables.ts`) avant d'être passés,
  sinon les bandes de pénombre/ombre s'affichent en pleine opacité et masquent la carte. Latitude du
  centre initial de la carte bornée à ±85° (`src/helpers/map/mapRegion.ts`,
  `clampMapRegionLatitude`) : un `latitudeDelta` fixe de 60 avec une éclipse dont le point "greatest"
  est à une latitude extrême fait sortir la région des ±90° et plante Google Maps côté natif
  (`IllegalStateException`), pas juste un rendu dégradé.
- **Feuille des circonstances locales (`components/EclipseCircumstancesSheet/`) :** pas une vraie
  `<Modal>` RN (la carte en dessous doit rester visible et tactile), une feuille accrochée au bas de
  l'écran, plein-bord (coins du haut arrondis seulement), avec un en-tête (icône + lieu + titre)
  fourni par l'écran appelant et TOUJOURS visible, repliée ou non ; seul ce qu'il y a dessous se
  replie. Bascule uniquement au swipe vertical sur l'en-tête (`Gesture.Pan`,
  react-native-gesture-handler), pas un tap sur un bouton (demande explicite) ; fermeture complète
  séparée (✕). **Piège résolu :** un `<View style={{flex:1}}><ScrollView></ScrollView></View>` ne
  transmet PAS sa hauteur bornée à la ScrollView elle-même (`flex:1` doit être sur la ScrollView,
  pas seulement sur son parent) — sinon le contenu déplié grandit sans jamais déclencher son
  défilement interne. Utilise `Animated.ScrollView` (reanimated) pour garder `entering`/`exiting` en
  prime.
- **`EclipseTypeIcon` :** pictogramme Soleil/Lune par type (partielle/annulaire/totale,
  pénombrale/partielle/totale lunaire), en SVG avec une respiration animée légère par variante
  (`Animated` RN core piloté en JS, même technique que le halo de `SatelliteGroundTrackMap`, §4).
  Couleur du Soleil : `app_colors.sun.main` (`#FF9736`, plus orangé que `yellow.main`, qui tranche mal
  sur fond clair) dédiée à ces pictogrammes/diagrammes, pas une recoloration globale de `yellow.main`.
  **Essai de flou gaussien (`<FeGaussianBlur>`) pour adoucir la jonction nette entre les deux disques
  des variantes "partielle" — retiré, jugé pire par l'utilisateur** : la jonction reste un arc net,
  ne pas retenter sans redemander. Même chose pour `LunarContactGlyph` (pictogramme des lignes de
  contact lunaire, même technique à deux cercles).
- **Diagrammes de trajectoire (`MoonPathDiagram` solaire, `MoonShadowDiagram` lunaire) :** schémas SVG
  statiques (tailles/positions approximatives, pas à l'échelle sauf les deux cercles pénombre/ombre
  du lunaire) avec halo du Soleil et marqueur du maximum qui respirent doucement (même technique
  Animated que `EclipseTypeIcon`). Correction d'angle `ANGLE_OFFSET_DEG` ({U2, greatest, U3}: 180°)
  pour le lunaire : l'angle de position renvoyé par l'API est mesuré à l'opposé exact de la
  convention des autres contacts pour ces 3-là (vérifié en reconstruisant la géométrie depuis des
  données réelles), sans quoi la trajectoire tracée zigzague.
- **Distance à la totalité / fuseau affiché :** `distanceToTotalityKm`
  (`src/helpers/eclipses/distanceToTotality.ts`) = distance géodésique (haversine) au sommet le plus
  proche de la ligne centrale GeoJSON — approximation par sommet, pas une vraie distance
  point-segment, jugée suffisante vu la résolution fine de la ligne. `formatUtcOffsetLabel`/
  `formatLatLon` (`src/helpers/format.ts`) : le décalage affiché ("heure locale · UTC+2") est celui du
  réglage d'affichage COURANT de l'app (voir `useAppUnits`), pas un vrai lookup géographique
  fuseau↔coordonnées (l'app n'en fait pas).
- **Fonctionnalités explicitement abandonnées, à ne pas réintroduire sans redemander :**
  - **Relief/horizon (vérification d'obstruction par le relief via tuiles Mapbox Terrain-RGB) :**
    entièrement retiré (`terrain.ts`, `useTerrainProfile.ts`, `HorizonProfilePanel`,
    `ViewpointSuggestions` supprimés) après avoir buté sur `fast-png` : son module `text.js` crée un
    `TextDecoder('latin1')` au chargement, or Hermes ne supporte que `'latin1'`→crash immédiat, même
    si cet encodage n'est utilisé que pour des métadonnées PNG absentes des tuiles Mapbox. Décision
    utilisateur explicite plutôt qu'un contournement (polyfill/décodeur maison) — le jeton
    `EXPO_PUBLIC_MAPBOX_TOKEN` reste dans `.env` local mais n'est plus consommé par rien.
  - **Export PDF** (présent sur le site web) : abandonné dès le départ, pas de portage prévu.
  - **Villes suivies** (liste de lieux suivis par éclipse, marqueurs dédiés sur la carte) :
    construite puis entièrement retirée sur demande (`TrackedEclipseCitiesPanel`,
    `TrackedEclipseCity`, et les 4 actions/l'état `trackedEclipseCities` du store) — l'écran de détail
    n'a plus qu'une sélection courante (tap carte ou recherche), pas de liste persistée. Sa liste
    statique de villes (`eclipseCities.ts`) est restée orpheline jusqu'à être récupérée, renommée et
    déplacée en `src/data/worldCities.ts` pour l'outil Horloges (voir plus bas) — plus utilisée ici.
- **Boutons « M'alerter » (jour J / lever de Lune) :** programment un rappel local (`scheduleLocalNotification`,
  même helper que les rappels de lancement/APOD) pile à l'instant déjà mis en avant par l'écran
  (`referenceContact`/`referenceEvent`, celui affiché dans le `metaRow`) — pas de choix de délai,
  même principe que le rappel APOD. Bascule visuelle (bouton plein → contour) et annulation au second
  appui ; clé de store `eclipse:<id>`. **Le bouton secondaire reste façade** (bookmark solaire =
  favoris, calendrier+ lunaire = `expo-calendar`, nouvelle dépendance native) : pas implémenté, en
  attente d'une décision produit (voir §6).
- **Accès PRO : outil entièrement verrouillé** (`access: "premium"` dans `tools.ts`, `LockedFeatureScreen`
  sinon, §4) sur `EclipsesScreen` — suffisant pour gater aussi les deux écrans de détail, qui ne sont
  atteints que depuis cette liste (aucune autre navigation dans l'app n'y mène directement).
- **Dépendance ajoutée : `astronomia`** (MIT) — réservée au calcul topocentrique continu d'un futur
  diagramme animé/comparatif (voir §6), pas utilisée par les diagrammes statiques actuels ni par les
  circonstances locales (qui viennent de l'API pour le solaire, de `celestialPosition.ts` pour le
  lunaire).

### Checklists (`src/screens/Tools/Checklists/`, `src/types/checklists/`)

Listes à cocher libres (nom + description facultative + éléments), gérées entièrement en local
(store, pas de route API) — grille de listes, création (panneau type `AddSatelliteModal`), fiche
d'une liste (header fusionné coloré + sections « à cocher »/« cochés »).

- **Store :** `checklists: Checklist[]` dans `userData.store.ts`, avec `addChecklist`/
  `updateChecklist` (remplacement complet, `updatedAt` au choix de l'appelant, comme `updateSetup`)
  et des actions granulées (`addChecklistItem`, `removeChecklistItem`, `toggleChecklistItem`,
  `uncheckAllChecklistItems`) qui posent elles-mêmes `updatedAt` : elles touchent un élément imbriqué
  directement dans le store, sans objet complet fourni par l'appelant contrairement aux deux premières.
- **Une checklist par défaut est pré-remplie à l'installation** (« Soirée d'astronomie », 9 éléments),
  même esprit que les fiches de matériel de `defaultUserData`. Comme pour elles, cette valeur par
  défaut ne touche jamais un store déjà persisté sur un appareil (le `persist` de zustand fusionne par
  clé top-level, `checklists` n'est réinitialisé que via `resetUserData`, déjà câblé dans Réglages).
- **Carte de la grille volontairement compacte** (ligne : jauge `CircularGauge` 44px + textes + bouton
  reset, pas une grande tuile) à la demande de l'utilisateur — complétée par une carte de vue
  d'ensemble en haut de l'écran (même jauge, agrégée sur toutes les listes) pour que l'écran ne
  paraisse pas vide une fois les cartes réduites.
- **Suppression d'une liste entière :** icône dans l'en-tête de la fiche (pas un bouton rouge en bas
  comme les autres suppressions de l'app, voir `TelescopeDetails` et consorts) avec une confirmation
  via le nouveau `ConfirmModal` (§4) — jugé plus facile à toucher par mégarde qu'un bouton en bas
  d'écran, d'où ce filet de sécurité qui déroge à la convention « suppression immédiate » du reste de
  l'app.
- **i18n éclatée par composant, pas par écran :** contrairement au reste de l'app (un namespace par
  écran, sections imbriquées en clés — voir §3), chaque composant de cet outil a son propre fichier
  physique (`tools/checklists/screen.json`, `card.json`, `createModal.json`, `detail.json`,
  `itemRow.json`), à la demande explicite de l'utilisateur. `ChecklistItemRow` traduit donc ses propres
  libellés en interne plutôt que de les recevoir en props déjà traduits du parent.
- **Pas de `line-through` ailleurs dans l'app** avant `ChecklistItemRow` (élément coché barré) : nouveau
  style local, aucun autre composant ne l'utilisait.

### Glossaire (`src/screens/Tools/Glossary/`, `src/data/glossary/`, `src/helpers/glossary/`)

Lexique astro, entièrement local (pas de route API) : recherche, mot du jour, filtre par catégorie,
liste alphabétique avec index A-Z collant, fiches dépliables. Route `/tools/astro-glossary`, déjà
pré-enregistrée dans `tools.ts` (`id: "astro-glossary"`).

- **Un seul fichier de config pour ajouter un terme** (`src/data/glossary/entries.ts`, exporte
  `GLOSSARY_ENTRIES`) — ne porte AUCUN texte affiché, volontairement : terme/définition courte/
  définition complète vivent dans les 3 fichiers `tools/astroGlossary.json` sous
  `entries.<id>.{term,short,full}` (voir CLAUDE.md, jamais de texte traduit dans un fichier de
  données). Ajouter un terme = un objet dans `entries.ts` + les clés correspondantes dans les 3
  langues (même partiellement traduites, `fr` fait référence).
- **Catégories** (`src/data/glossary/categories.ts`) : `GlossaryCategoryId` (types/glossary/
  GlossaryEntry.ts), `GLOSSARY_CATEGORY_ORDER` et `GLOSSARY_CATEGORY_COLORS` doivent rester
  synchronisés avec ce type à la main — ajouter une catégorie sans mettre à jour ces deux tableaux
  fait échouer `tsc` (`Record<GlossaryCategoryId, string>` incomplet), déjà arrivé une fois en
  ajoutant "spaceflight".
- **Illustration polymorphe** (`GlossaryIllustration`, types/glossary/GlossaryEntry.ts) : une entrée
  peut fournir `{kind:"component", Component}` (le cas le plus riche, voir
  `screens/Tools/Glossary/illustrations/` — `TerminatorIllustration`, `MagnitudeScaleIllustration`),
  `{kind:"image", source}` ou `{kind:"gif", source}` — ces deux derniers se rendent à l'identique
  (`<Image>` de React Native anime nativement un GIF, `"gif"` n'existe que pour le distinguer
  intentionnellement dans la config).
- **Mot du jour DÉTERMINISTE, pas aléatoire** (`src/helpers/glossary/wordOfDay.ts`, demande
  explicite) : jours écoulés depuis l'epoch modulo le nombre d'entrées — même terme pour tout le
  monde un jour donné, change chaque jour, boucle sur toute la liste plutôt qu'un vrai tirage
  aléatoire qui pourrait répéter un terme proche dans le temps.
- **Index A-Z sticky** (`GlossaryAlphabetIndex`, overlay positionné par `GlossaryScreen`) : UNE SEULE
  mesure (`entriesColumnOffsetY`, la position Y de la colonne d'entrées dans la ScrollView) sert à
  la fois à positionner/animer l'overlay (`translateY` interpolé sur le scroll, piloté nativement) et
  à corriger les sauts de lettre (`scrollTo`) — les garder séparées avait provoqué un chevauchement
  avec les pilules de catégorie (deux mesures qui pouvaient dériver l'une de l'autre). La lettre de
  la section actuellement en haut de la liste (calculée dans le listener JS d'`Animated.event`,
  compatible avec le pilotage natif) est surlignée en `app_colors.yellow.main`, distincte du violet
  "disponible"/gris "aucune entrée".
- **Une seule fiche dépliée à la fois** (`expandedId: string | null`, pas un `Set`) : en déplier une
  referme automatiquement la précédente.
- **Perf avec ~90+ entrées :** `GlossaryEntryRow` enveloppé dans `React.memo`, `relatedTerms` de
  chaque entrée résolu une seule fois (mémoïsé) plutôt que recalculé par ligne à chaque rendu de
  l'écran, callbacks (`onToggle`, `onPressRelated`) stables (`useCallback`, l'id est passé en
  paramètre plutôt que capturé dans une closure par ligne) — sans ça, (dé)plier une carte
  re-rendait les ~90 lignes à chaque fois, perçu comme lent par l'utilisateur.
- **`fr` très en avance sur `en`/`it`** pour ce namespace (contenu ajouté en continu par
  l'utilisateur) : `en`/`it` retombent silencieusement sur le français pour les clés manquantes,
  trou connu et non comblé pour l'instant (pas une erreur à corriger sans demande explicite).
- **Ouverture directe sur un terme précis** via `?term=<id>` dans la route (`useLocalSearchParams`,
  lu dans un `useEffect` qui réutilise `jumpToEntry`, déjà utilisé en interne pour un terme lié) —
  sert de cible à `InfoTooltip` (voir §4) quand une carte a un lien « Voir dans le glossaire ».

### Ressources (`src/screens/Resources/`, `src/helpers/resources/`, `src/helpers/api/resources/`, `app/resources/`)

Articles d'astronomie rédigés dans l'outil interne Cosmos, servis par l'API DeepAstronomy
(`/resources*`), lisibles hors ligne une fois téléchargés. Route `/resources` (entrée `tools.ts`
`id: "resources"`), écran de catégorie `/resources/category/[categoryId]`, détail
`/resources/[id]`.

- **Récupération via React Query** (`@tanstack/react-query`, première utilisation dans ce projet —
  `src/helpers/api/queryClient.ts`, `QueryClientProvider` monté dans `app/_layout.tsx`) :
  `useResourceCategories`, `useResources(categoryId?)`, `useResource(id)`
  (`src/hooks/useResources.ts`). Pas de champ « à la une » ni « ressource recommandée » côté API : la
  une de `ResourcesScreen` est la ressource avec le `updatedAt` le plus récent parmi TOUTES les
  ressources (`useResources()` sans `categoryId`), triées côté client ; elle réapparaît
  volontairement en tête de « Récemment ajoutées » (correspond à la maquette).
- **Icônes de catégorie** (`src/screens/Resources/helpers/categoryVisuals.ts`,
  `getCategoryIcon(categoryIndex)`) : pas de champ icône côté API, donc rotation sur un tableau fixe
  d'icônes `lucide-react-native` **par position** plutôt qu'un mapping par slug codé en dur — une
  nouvelle catégorie ajoutée dans Cosmos prend l'icône suivante au lieu de casser silencieusement un
  mapping incomplet.
- **Favoris/signets** : vus dans une maquette mais jamais dans la spec API ; décision explicite de
  l'utilisateur de ne pas les implémenter (pas même en local) — ne pas les réintroduire sans demande.
- **Rendu markdown** (`src/helpers/resources/markdown/`) : rendu maison jeton par jeton (pas de
  `react-native-markdown-display`, abandonné, pensé pour React 16-17) au-dessus de `markdown-it@10`.
  - `resourceContainers.ts` : encadrés `::: bref`/`::: essai` (colorés, avec libellé,
    `boxContainerNames`), `::: image <largeur%> <alignement>` (`imageLayout.ts`,
    `parseImageLayout`, pas de fond ni de libellé, voir `renderImageContainer` dans
    `ResourceMarkdown.tsx`), `::: espace` (écart vertical nu, voir `renderSpacer`) et
    `::: suggestion <icône lucide kebab-case> <route expo-router>` (carte `SuggestionCard`, voir
    juste en dessous) — tous portés par la même règle de bloc générique `parseContainer`, un simple
    ajout à `resourceContainerNames` suffit pour un nouveau nom.
  - **`::: suggestion`** (`suggestionBlock.ts`, `renderSuggestion` dans `ResourceMarkdown.tsx`) :
    premier paragraphe de l'encadré = titre (obligatoire, sinon l'encadré est ignoré avec un
    `console.warn`), paragraphes suivants = description facultative (mise à plat et jointe par un
    double saut de ligne). Icône résolue dynamiquement dans `lucide-react-native` par son nom
    kebab-case passé en `info` (converti en PascalCase) — repli sur `Sparkles` si le nom ne
    correspond à aucun export, avec un `console.warn` en dev. **Ne jamais importer
    `lucide-react-native/icons`** : `metro.config.js` a `unstable_enablePackageExports = false`, ce
    sous-chemin ne se résoudrait pas (le point d'entrée principal du module, lui, reste résolu
    normalement). Route absente ou invalide (pas un chemin interne commençant par un seul `/`) →
    carte affichée mais non cliquable (`link={null}`, pas de chevron) ; route valide → enveloppée
    dans un `Pressable` qui fait `router.push`. `SuggestionCard.description` est optionnelle (texte
    et marge sous le titre simplement absents si vide) — composant déjà utilisé ailleurs
    (`TonightView`, `WeatherScreen`) avec une description toujours fournie, comportement inchangé
    pour ces appels.
  - `markdownTree.ts` (`buildMarkdownTree`) convertit la liste de jetons à plat de markdown-it en
    arbre (`MarkdownNode`), hormis les enfants d'un jeton `image` qu'il laisse à plat (texte alt
    recalculé à la main dans `ResourceMarkdown.tsx`, `flattenTokenText`, puisque markdown-it ne le
    fait que dans son rendu par défaut, jamais utilisé ici).
  - **Tableau sans ligne d'en-tête** : Cosmos autorise une ligne d'en-tête entièrement vide (markdown
    l'impose syntaxiquement). `isEmptyTableHead.ts` détecte ce cas (toutes les cellules d'en-tête
    vides) ; `renderTable` ne rend alors pas le `thead`, le tableau démarre à la première rangée.
  - **Images** : seule source autorisée dans le contenu, `asset:<id>` (24 hex), résolue via
    `getResourceAssetSource` (`offlineStorage.ts`) — toute autre source est une erreur de contenu,
    jamais affichée (juste un `console.warn` en dev).
- **Hors ligne** (`src/helpers/resources/offlineStorage.ts`, `expo-file-system` `File`/`Directory`/
  `Paths`) : `Paths.document/resources/<id>/resource.json` + un fichier par asset
  (`<assetId>.jpg|png`). Téléchargement dans l'ordre images-puis-manifeste (un manifeste présent
  garantit que ses assets le sont aussi), sync par révision **ou par langue différente** (voir
  Traductions ci-dessous), assets orphelins supprimés au nettoyage. `useResourceOffline(id)`
  (`src/hooks/useResourceOffline.ts`) combine ça avec React Query : sync auto si la copie locale est
  périmée, suppression auto + `removedByTeam` si la ressource téléchargée répond 404 côté API,
  `download()`/`remove()`/`downloadProgress`. `useDownloadedResources()` rescanne `resources/` à
  chaque focus d'écran (`useFocusEffect`).
- **`HeroImageOverlay`** (`src/components/layout/HeroImageOverlay/`, réutilisé par
  `ResourceDetailScreen` et `FeaturedResourceCard`) : image (ou aplat `fallbackColor` sans URI) +
  dégradé SVG de contraste + contenu en flux normal (pas absolu, pour que le conteneur grandisse avec
  des badges qui passent sur deux lignes) + `topContent` optionnel dans sa propre `SafeAreaView
  edges={["top"]}` (ex: bouton retour). Volontairement PAS `ScrollHeader` : pas de parallax/collapse
  voulu ici, juste un hero statique dans le `ScrollView` de l'écran. Voir les deux pièges SVG/
  `SafeAreaView` en §2 ci-dessus.
- **Traductions** (`src/helpers/resources/resourceLanguage.ts`, `ResourceCategory.language`/
  `ResourceSummary.language`) : chaque appel API envoie `?lang=<i18next.language>` ; **c'est l'API qui
  choisit** la version servie (langue demandée → sans région → français) et renvoie `language`, le
  code réellement servi — l'app ne calcule jamais de repli elle-même. Absent tant que l'API n'a pas
  déployé les traductions : normalisé en `'fr'` à un seul endroit (`withDefaultLanguage` dans
  `resources.ts`), jamais ailleurs.
  - La langue fait partie de la clé de cache react-query (`resourceQueryKeys`) : un changement de
    langue (`i18n.language`, réactif via `useTranslation`) relance automatiquement la requête, sans
    abonnement manuel à `languageChanged`.
  - **Bandeau « pas encore traduite »** (`ResourceDetailScreen`, sous le hero, avant le contenu) :
    affiché quand `primaryLanguage(resource.language) !== primaryLanguage(i18n.language)`
    (`isResourceLanguageMismatch`, compare sans la région — `pt-BR` servi à une app en `pt-BR` ne
    déclenche rien). Même règle en ligne (repli API vers le français) et hors ligne (copie
    téléchargée dans une langue, app passée dans une autre depuis). Texte figé par langue (clé
    `notTranslated`, jamais interpolé : `Intl.DisplayNames` n'est pas fiable sous Hermes, voir
    `formatLocaleNumber` plus bas). Pas de bandeau sur les catégories.
  - **Hors ligne** : `syncResourceIfStale` resynchronise aussi quand `remote.language !== local.language`
    même à révision égale (l'app a changé de langue depuis le téléchargement) — redownload du JSON
    seulement, les images communes aux deux langues restent en place.
  - Pas de pastille de langue sur les cartes, pas de sélecteur de langue propre aux ressources, pas
    de bouton « Aider à la traduire » (TODO laissé dans le code, vers community.astroshare.fr,
    hors périmètre pour l'instant) — décisions explicites, ne pas les ajouter sans demande.

### Planétarium 3D (`src/screens/Explore/`, `src/helpers/planetarium/`)

Écran plein écran immersif (onglet "Explorer", route `app/explore/index.tsx`), accessible aussi depuis
l'outil "Planétarium" de `ToolsScreen` (`src/helpers/tools/tools.ts`, `route: "/explore"` — corrigé
depuis `/tools/planetarium`, qui n'existe plus). Reconstruit de zéro par rapport à la version sur
`main` (`src/screens/skymap/Planetarium.tsx`) : données du catalogue API (`/v3/objects`) au lieu des
anciennes routes `/stars`/`/dso`, pas de textures planètes (voir §6) — points colorés par catégorie/
taille, remplacés par la vraie photo pour les DSO qui en ont une calée sur le ciel (voir plus bas,
`DsoImageLayer.ts` — `content.images` n'est plus toujours vide côté API, contrairement à ce qui était
vrai au tout début de cette fonctionnalité). Architecture et maths de `main` lues comme référence
(`git show main:<chemin>`, jamais portées telles quelles) ; son UI a servi de modèle après qu'un
premier essai personnel (dock flottant animé) a été jugé « moche » par l'utilisateur, qui a
explicitement refusé ce genre d'animation ajoutée.

- **Un seul contexte GL pour tout l'écran** (`SceneBuilder.ts`/`SceneShutdown.ts`) : étoiles, DSO,
  système solaire, grilles, constellations, sol, atmosphère sont tous des objets de la MÊME scène
  three.js — sans rapport avec le plafond « 5 instances » de `MoonPhase` (§5.1), qui ne concerne que
  le cas d'un contexte GL PAR INSTANCE.
- **Le `GLView` ne monte qu'après un `onLayout` confirmé, avec une taille EXPLICITE** (pas `flex:1`) :
  même piège que `MoonPhase` (§5.2), redécouvert ici en conditions réelles (écran resté totalement noir
  tant que non corrigé) — montée trop tôt, sa surface GL native capte une taille transitoire
  (potentiellement 0×0) et `gl.drawingBufferWidth/Height` y restent figés pour toute la durée de vie du
  contexte.
- **Contexte GL perdu quand l'onglet est masqué** (ex : tap sur un objet → fiche complète → retour) :
  la `GLView` reste montée côté React mais son rendu reste noir pour toujours si rien ne force sa
  recréation. Fix : `useFocusEffect` détecte un blur suivi d'un refocus, libère l'ancienne scène
  (`shutdownScene`) et force un remontage (une `key` incrémentée sur la `GLView`).
- **`camera.updateMatrixWorld()` à appeler à la main, chaque frame, après avoir orienté la caméra** :
  `CameraController.applyToCamera` (`lookAt` + `updateProjectionMatrix`) ne touche pas
  `matrixWorld`/`matrixWorldInverse` — seul `renderer.render()` les recalcule, mais trop tard pour les
  projections 2D manuelles (`Vector3.project(camera)`, utilisées par les étiquettes et le marqueur de
  sélection), qui se retrouvaient systématiquement projetées avec la matrice de la frame PRÉCÉDENTE.
  Très visible comme un effet « élastique » pendant l'inertie du pan (retour utilisateur). Même chose
  pour `azGrid`/`eqGrid` (réorientées à chaque tick d'éphéméride) dès qu'on projette un de leurs points.
- **Sélection d'un objet tapé : pas un raycast three.js, une recherche du point projeté à l'écran le
  plus proche** (`selection/ObjectPicker.ts`) — plus simple et robuste qu'un seuil de raycast en unités
  monde à recalibrer sans arrêt, vu que la taille affichée des points varie avec le FOV (`uFovScale`).
  Priorité planète/Soleil/Lune en premier dans tous les cas ; entre étoile et DSO, l'ordre dépend du
  FOV courant (`DSO_PRIORITY_FOV_DEGREES` = 30° : au-delà, DSO testé avant étoile — retour utilisateur,
  un DSO visé se faisait sinon systématiquement voler par une étoile plus proche en pixels une fois
  dézoomé, les étoiles étant bien plus nombreuses). Un objet masqué par le LOD (voir plus bas) n'est
  jamais un candidat valide, avec la même tolérance `LOD_FEATHER` que le fondu visuel — pas de
  sélection "invisible".
- **Étiquettes 2D — TOUTES (grilles, constellations, boussole, Soleil/Lune/planètes, noms de DSO) :
  texte bitmap 3D DANS la scène GL, plus aucun recouvrement `<Text>` React Native**
  (`PlanetariumLabelsOverlay.tsx` supprimé) — exactement le mécanisme de `main`
  (`utils/BitmapText.ts`). Chaque étiquette est un `THREE.Mesh` ; sa mise à jour par frame
  (`ConstellationsLayer.updateConstellationLabelSizes`, `GridLabelsLayer.update`,
  `CompassLayer.updateCompassBillboard`, `SolarSystemLayer.updateSolarSystemLabelBillboard`,
  `DsoOutlineLayer.updateDsoOutlineLabels`) n'est qu'une écriture de quaternion/échelle/visibilité sur
  un mesh déjà construit, sans passer par React. **Historique :** un premier essai en recouvrement
  `<Text>` React Native (plus simple à écrire) saccadait fortement pendant un pan/pinch — un `setState`
  par frame pour ~90 `<Text>` sature le thread JS, surtout visible quand un panneau était ouvert en même
  temps (retour utilisateur, qui a demandé de reproduire le mécanisme de `main`, "parfait" sur ce
  point). Les noms Soleil/Lune/planètes et de DSO sont TRADUITS/catalogue, potentiellement accentués
  ("Vénus") — passent par `foldToAsciiForBitmapFont` (BitmapText.ts) avant construction du mesh, qui
  les réplie en ASCII ("Vénus" → "Venus") : l'atlas est ASCII pur (voir plus bas), un caractère non
  reconnu serait sinon silencieusement sauté par `buildTextMesh`.
  - **Atlas de police régénéré depuis la vraie police de l'app (ZTNature), pas celle portée de
    `main`** — `scripts/generate-planetarium-font-atlas.py` (Pillow, exécuté en local/CI, jamais dans
    l'app) rend chaque glyphe ASCII de `ZTNature-Bold.ttf` (graisse choisie pour la lisibilité en
    petite taille sur le ciel ; changer `FONT_PATH` dans le script puis le relancer pour une autre
    graisse) dans `assets/images/textures/font-atlas.png` + `assets/data/font-metrics.json`. Toujours
    ASCII pur (ni accents, ni `°`) : les
    coordonnées de grille s'affichent en entier signé (`+40`, pas `+40°`) et en heures sidérales
    `Xh`/`XhYm` pour l'ascension droite. **Piège résolu :** la première génération dessinait chaque
    glyphe avec l'ancre PIL `"la"` (ligne d'ascendant) alors qu'elle était MESURÉE avec `"ls"` (ligne
    de base) — deux repères différents, donc chaque lettre atterrissait décalée par rapport à la case
    que les métriques lui attribuaient (texte illisible, lettres semblant aléatoires). Vérifié en
    recadrant chaque glyphe depuis l'atlas selon ses propres métriques et en comparant au rendu
    attendu — corrigé en dessinant avec la MÊME ancre (`"ls"`) qu'à la mesure. Le script imprime le
    `CAP_HEIGHT` mesuré du glyphe 'H' à reporter dans `BitmapText.ts` si on change encore de police/
    taille.
  - **Taille apparente constante au zoom, bornée min/max** : `fovLabelScale`/`configuredLabelScale`
    (BitmapText.ts) compensent le FOV courant (caméra fixe à l'origine, seul le FOV "zoome") puis
    bornent le résultat à `minScale`/`maxScale` (par type d'étiquette, voir `planetariumConfig.ts`) —
    sans cette borne un texte devient illisible très dézoomé ou disproportionné très zoomé. **Piège
    résolu :** les étiquettes de DSO n'avaient D'ABORD aucune compensation de zoom du tout (oubliée
    lors de leur création) — elles grossissaient donc énormément en zoomant (retour utilisateur, avec
    capture), contrairement aux autres types déjà corrects.
  - **Nom de DSO trop long → désignation courte au lieu de rétrécir** (`DsoOutlineLayer.ts`) : un nom
    commun long ("Nébuleuse Amérique du Nord") mesuré (`measureTextWidth`) au-delà de
    `labels.dsoName.maxWorldWidth` bascule sur le `primary` du catalogue ("NGC 7000", pas l'`id`
    interne sans espace type "NGC0292") plutôt que de réduire le texte complet jusqu'à l'illisible.
    `maxWorldWidth` reste un filet de sécurité final (même la désignation courte peut en théorie le
    dépasser) passé à `buildTextMesh`, qui réduit alors `pixelScale` UNIFORMÉMENT pour tout le texte.
- **Marqueur de sélection animé via une `SharedValue` Reanimated, pas un `useState`**
  (`SelectionMarker.tsx`) : à 60 fps tant qu'un objet est sélectionné (pour suivre un corps du système
  solaire qui bouge), un `setState` React fait repasser par le pont JS↔UI à chaque frame, perçu comme un
  repositionnement saccadé. Écrire `.value` depuis la boucle RAF (thread JS, simple affectation, pas un
  worklet) anime directement sur le thread UI.
- **Gestes (`react-native-gesture-handler`) : `.runOnJS(true)` indispensable sur pan/pinch/tap.** Par
  défaut (Reanimated 4 + `react-native-worklets`), leurs callbacks tournent sur le UI runtime comme des
  worklets et plantent (« Tried to synchronously call a Remote Function ») dès qu'ils touchent un objet
  JS classique non-worklet (`CameraController`) — contrairement à `ZoomableImage`/`Model3DViewer`, qui
  n'ont que des shared values Reanimated. `Gesture.Race` (pas `Simultaneous`) entre le tap et pan/pinch :
  un tap s'active vite sur un appui bref et quasi immobile, un pan a besoin d'un minimum de déplacement —
  le premier à s'activer « gagne » et annule l'autre.
- **Zoom (pincement) centré sur l'objet sélectionné** (`PinchHandler.onPinchMove`, appelé avec la
  position RA/Dec courante de la sélection) : recale `controller.lookRa/lookDec` dessus à CHAQUE frame
  du pincement, après avoir appliqué le zoom. Nécessaire même si `applyZoom` seul ne touche jamais la
  visée : `panGesture` tourne EN MÊME TEMPS sur le même contact (`Gesture.Simultaneous`, pas
  `Gesture.Race`, entre pan et pinch), et un pincement à 2 doigts n'est jamais parfaitement centré
  (tremblement de la main) — sans ce recalage, zoomer sur une sélection la faisait dériver hors champ.
  Ne touche qu'au chemin du pincement : un pan à un seul doigt reste intact, sélection ou non.
- **Perf pendant qu'une fiche de sélection est affichée :** `observer` (objet `GeographicCoordinate`)
  doit être mémoïsé (`useMemo`, pas recréé à chaque rendu de l'écran) et les callbacks passés en
  `useCallback`, sinon `React.memo(ObjectSelectionSheet)` ne sert à rien — tout l'intérieur de la feuille
  (dont le SVG d'`AltitudeChart`, nettement plus lourd) se re-rendait au rythme de l'horloge affichée
  (~20 Hz), perçu comme un ralentissement du pan/pinch.
- **Sélection (tap) :** fiche affichée immédiatement avec ce qu'on a déjà en main (résumé catalogue pour
  une étoile/un DSO, rien pour un corps du système solaire tant que `getObjectById` n'a pas répondu),
  vol de caméra (`CameraController.animateTo`), fiche complétée en tâche de fond. Volontairement un
  RÉSUMÉ + un bouton vers la fiche complète existante (`app/objects/[id]`), pas une reconstruction
  d'`ObjectDetailsScreen` dans le planétarium.
- **Recherche (`ExploreSearchModal`) :** réutilise `useObjectSearch`/`SearchResultRow` tels quels (mêmes
  composants que l'écran Recherche). `kind: "small_body"` (comètes/astéroïdes) n'est pas affiché dans la
  scène 3D (ni récupéré, ni sa position calculée) : ouvre directement sa fiche complète plutôt que de
  simuler une sélection impossible à positionner sur le ciel.
- **Simulateur de champ intégré :** réutilise directement les types/formules de l'outil Simulateur de
  champ existant (`getFieldSimulatorCombos`, `getComboFieldOfView`, voir plus haut) — aucune nouvelle
  logique de calcul de champ. Le cadre affiché (cercle oculaire/rectangle capteur, `FieldOfViewOverlay`)
  est toujours centré à l'écran (la direction de visée sert de « viseur »). **Piège résolu :** sa
  taille était d'abord calculée une fois (`useMemo`) puis mise à l'échelle via `transform: scale` piloté
  par une `SharedValue` (`cameraFovDeg`, 60 fps) — un ratio FOV linéaire, qui ne correspond pas à la
  vraie perspective (`THREE.PerspectiveCamera` utilise `tan(fov/2)`, voir `projectRaDecToScreen`) et
  divergeait donc de plus en plus du champ réellement vu en s'éloignant du FOV de référence ; en plus,
  `transform: scale` grossit/rétrécit aussi l'épaisseur de la bordure avec le zoom, puisqu'il met à
  l'échelle tout le rendu (bordure comprise) — les deux signalés par l'utilisateur. Corrigé en recalant
  `width`/`height`/`borderRadius` directement dans le style animé à chaque frame, avec la vraie formule
  perspective (`tan(angle/2) / tan(FOV caméra/2)`, reprise de `PlanetariumFOVLayer.tsx`/`perspectivePx`
  sur `main`) — plus de `transform`, donc une bordure toujours à sa taille réelle à l'écran.
- **Coordonnées de grille en bordure d'écran** (`layers/GridLabelsLayer.ts`, porté depuis `main`) :
  contrairement à l'ancien `utils/gridEdgeLabels.ts` (supprimé, un seul point d'ancrage par ligne), un
  mesh d'étiquette par traversée réelle de bord d'écran — une parallèle qui sort à gauche ET à droite
  obtient deux étiquettes avec la même valeur, comme sur Stellarium/`main`. Pool fixe de meshes
  pré-construits (17 déclinaisons/altitudes × 2 emplacements, 36 ascensions droites, 36 azimuts),
  `.visible` basculé par frame plutôt que recréés — zéro allocation dans la boucle de rendu. La grille
  est restée à son pas d'origine (10°, `GridLayer.ts`) : la densité visuelle vient du nombre
  d'étiquettes par ligne, pas d'un pas plus fin. Couleur ambre pour la grille azimutale (au lieu de
  violet) et bleu clair pour l'équatoriale, par analogie avec Stellarium (retour utilisateur).
  `vec3ToRaDec` s'applique directement aux points de croisement (déjà en coordonnées MONDE, calculés
  pendant la détection de traversée, contrairement à l'ancienne implémentation qui lisait la géométrie
  LOCALE de chaque ligne).
- **UI des menus : style « verre sombre » repris de `main`** (fond noir translucide, bordure blanche
  fine, icônes blanches à opacité réduite — `src/helpers/planetarium/utils/darkGlass.ts`), pas le style
  clair/accent du reste de l'app : ces menus flottent au-dessus du ciel nocturne. Boutons carrés
  STATIQUES empilés (retour, calques, recherche, champ, horloge), **pas de dock/éventail animé** — voir
  l'intro de cette section.
- **Bascules de couches** (`LayerSettingsPanel`, 8 au total) : lignes de constellation, noms de
  constellation, limites de constellation, mode "constellation centrée", grille équatoriale, grille
  azimutale, sol, atmosphère. Les deux grilles étaient déjà construites dans le code mais jamais
  rendues visibles nulle part avant cette fonctionnalité (`visible: false` par défaut, jamais
  basculé).
  - **UI en grille d'icônes façon Stellarium** (retour utilisateur) : chaque couche est un bouton
    icône + libellé, pas une ligne à `SwitchButton` séparé — activé = blanc pleine opacité, désactivé
    = opacité réduite (0.4) sur tout le bouton (icône + texte), pas de recoloration séparée des deux.
  - **Un panneau flottant (calques ou champ) s'ouvre juste SOUS son bouton déclencheur**, pas à la
    même hauteur que lui : son bouton reste seul visible (les boutons des autres outils sont masqués
    tant qu'un panneau est ouvert, voir `floatingPanelOpen` dans `ExploreScreen.tsx`), mais si le
    panneau démarre à la MÊME hauteur que ce bouton il le recouvre entièrement — le rendant
    impossible à re-taper pour refermer (un tap dessus touchait en fait la grille elle-même). Chaque
    bouton vit dans un `buttonSlot` de taille fixe (`ExploreScreen.styles.ts`) : les slots des
    boutons masqués restent réservés (vides, pas retassés par flex), ce qui permet au bouton restant
    de garder sa position exacte et au panneau de s'ancrer dessous via un simple décalage d'index
    (`(index + 1) * (BUTTON_SIZE + BUTTON_GAP)`).
- **Constellations : lignes/noms/limites en 3 bascules INDÉPENDANTES** (`ExploreScreen.layers.ts`,
  retour utilisateur) — avant, un seul flag `constellations` pilotait lignes ET noms ensemble.
  - **Limites IAU** : déjà fournies telles quelles par `@observerly/astrometry` — chaque
    constellation a une 2e `feature` (`constellation.feature.features[1]`, `geometry.type ===
    "Polygon"`) en plus du `MultiLineString` du tracé, aucune donnée/asset supplémentaire à charger.
    Tiret rouille (`THREE.LineDashedMaterial`), pas blanc plein comme le tracé — **piège** :
    `computeLineDistances()` est indispensable pour un matériau tireté (pas pour un trait plein),
    sans ça l'attribut `lineDistance` reste à 0 partout et le tiret ne se dessine jamais.
  - **Mode par défaut "constellation centrée"** (`constellationFocusMode`, actif par défaut, retour
    utilisateur) : au lieu des 88 constellations à la fois, seules la ligne/limite/le nom de celle
    pointée par le centre de la caméra s'affichent, recalculées pendant qu'on navigue
    (`FocusedConstellationLayer.ts`, rebuild UNIQUEMENT quand la constellation centrée change, pas à
    chaque frame). Localisation via `getConstellation()` d'`@observerly/astrometry` (vrai test
    d'appartenance au polygone IAU, table de Nancy Roman) plutôt que la distance au centroïde la plus
    proche utilisée par `main` — plus exact pour les constellations allongées, et déjà la fonction
    utilisée ailleurs dans l'app (ex. `SkyPreview`). Les lignes/limites "toutes les constellations"
    (`ConstellationsLayer.ts`) et "focus" partagent les MÊMES matériaux
    (`CONSTELLATION_LINE_MATERIAL`/`CONSTELLATION_BOUNDARY_MATERIAL`) et fonctions de construction
    (`buildConstellationLineObjects`/`buildConstellationBoundaryObjects`/`getConstellationCentroid`),
    factorisées pour que les deux modes rendent à l'identique.
- **Ellipse + nom pour les DSO brillants/grands** (`DsoOutlineLayer.ts`) — mag < 4 OU champ apparent
  > 1°, en plus du nuage de points habituel (coloré par catégorie, voir `getCategoryColorHex` dans
  `DsoLayer.ts`, réutilisée ici pour que l'ellipse/le nom aient la couleur de leur point). Ellipse en
  plan tangent (`getLocalTangentBasis`, approximation valide à cette échelle — même les plus grands
  DSO ne dépassent pas quelques degrés), orientée par l'angle de position astronomique (`dso.size.pa`
  de la fiche complète, mesuré depuis le Nord vers l'Est). **Contrainte API** : la liste en vrac
  (`/v3/objects`) ne renvoie jamais la taille angulaire (seule la fiche complète `/v3/objects/:id` le
  fait) — mag < 4 se déduit donc directement de la liste déjà chargée (vérifié en direct : 17 DSO
  dans tout le catalogue), mais "champ > 1°" ne peut pas être déduit sans fiche complète, et il y a
  ~12 000 DSO au total (hors de question d'en charger la fiche de chacun). Solution retenue avec
  l'utilisateur : `LARGE_FAINT_DSO_NAMES`, une liste courte tenue à la main des grandes nébuleuses
  connues mais trop faibles pour le critère de magnitude (NGC 7000, le Voile, California...),
  résolue par NOM via `searchObjects` (pas par id codé en dur : le format varie par source, ex. les
  Pléiades sont "Mel022" côté catalogue, pas "M45") puis REVÉRIFIÉE contre la vraie taille de la
  fiche complète — une entrée introuvable ou plus petite que prévu est silencieusement ignorée.
  Ajoute une quarantaine de requêtes réseau individuelles à la construction de la scène (recherche +
  fiche complète), à chaque reconstruction (donc aussi à chaque retour de focus, voir plus haut).
- **Fond "voie lactée"** (`BackgroundLayer.ts`, porté depuis `main`) : dôme texturé
  (`assets/images/textures/milkyway.png`), `renderOrder` sous l'atmosphère (`RENDER_ORDER.background`
  = le plus bas de tous). Luminosité pilotée par l'altitude du Soleil comme les étoiles/DSO (voir
  plus bas), calculée côté JS (pas un uniform de shader, une seule couleur plate pour toute la
  sphère) dans `updateBackgroundLayer`, appelée au rythme de l'éphéméride.
- **Étoiles/DSO TOUJOURS présents ; c'est l'atmosphère qui simule leur disparition de jour, pas eux**
  (retour utilisateur : "je dois pouvoir voir les objets même en plein jour si je désactive
  l'atmosphère"). Les shaders de `StarsLayer.ts`/`DsoLayer.ts` ont leur propre seuil de crépuscule
  PAR MAGNITUDE (plus brillant = apparaît plus tôt, visible dès un peu avant le coucher du Soleil) —
  mais ce seuil tournait jusqu'ici indépendamment de la couche "atmosphère" : la désactiver ne
  changeait rien, les étoiles restaient cachées par leur propre seuil. Fix : un uniform
  `uAtmosphereOn` (écrit depuis la bascule de couche, PAS depuis l'altitude réelle du Soleil)
  court-circuite ce seuil à "toujours visible" quand la couche est désactivée. Même traitement pour
  la voie lactée (`BackgroundLayer.ts`, calculé côté JS). Le Soleil/la Lune/les planètes n'ont PAS ce
  seuil (toujours visibles, pas de fondu jour/nuit dessus).
- **Vraies photos pour les DSO calés sur le ciel** (`layers/DsoImageLayer.ts`) : remplace le point
  générique de `DsoLayer` par `content.images[0]` quand `image.sky` est présent (corners RA/Dec, voir
  `CatalogObjectImage`/`CatalogObjectImageSky` dans `CatalogObject.ts`) — un sous-ensemble minuscule du
  catalogue pour l'instant (quelques dizaines d'objets, ex. M42/NGC7635), strictement additif, le
  nuage de points reste la norme pour tout le reste.
  - Chargement réseau (`expo-three` `TextureLoader`) JAMAIS attendu par `SceneBuilder` : la scène est
    utilisable tout de suite avec les points, chaque photo apparaît par-dessus dès qu'elle finit de
    charger ; le point correspondant n'est masqué (`aSize`/`aBrightness` à 0) qu'à ce moment précis, et
    reste affiché pour de bon si le chargement échoue (repli silencieux, pas d'erreur visible).
  - **Piège résolu (orientation) :** l'image sortait inversée verticalement (position correcte,
    confirmé en direct sur appareil) — `expo-three` charge la texture "verbatim" sur natif
    (`isDataTexture`, voir son `TextureLoader.ts`) sans le flip-Y habituel de three.js pour un chemin
    d'image classique. Corrigé en inversant seulement la coordonnée V de l'attribut UV stocké
    (`1 - v`), le placement des sommets restait déjà correct.
  - **Piège résolu (étoiles scintillant "sous" l'image) :** le quad utilisait un `MeshBasicMaterial`
    avec son `depthWrite` par défaut (`true`), alors qu'il est au même rayon (10) que les points
    étoiles/DSO de `StarsLayer`/`DsoLayer` (`depthWrite: false` chez eux) — un z-fighting quasi
    aléatoire entre le quad et les points voisins, visible en capture. Corrigé en passant ce matériau
    en `ShaderMaterial` avec `depthWrite: false`, comme les deux autres couches.
  - **Intégration visuelle** (retour utilisateur, "les images doivent se fondre dans le fond de ciel") :
    fondu doux sur les 12% du bord du quad (`smoothstep` en U et V) plutôt qu'une découpe nette, et
    même seuil de crépuscule par magnitude que le point remplacé (`uSunAlt`/`uAtmosphereOn`, sans quoi
    l'image restait à pleine opacité en plein jour pendant que le reste du ciel s'estompait).
  - **Indicateur de chargement discret** (bas à droite, `ExploreScreen.backgroundLoader`, à la
    Stellarium) : désignation courte (`primary`) de la dernière photo de DSO encore en vol + un
    compteur `+N` si plusieurs chargent à la fois, remonté via `onPendingChange` (callback, pas un
    store) depuis `createDsoImageLayer` jusqu'à `buildScene`.
  - **Non vérifié sans appareil :** le winding des triangles du quad (`side: THREE.DoubleSide` posé par
    prudence) et le rendu réel des corrections ci-dessus — tout ce sous-système n'a pu être validé que
    par retour utilisateur successif, pas testé en local.
- **LOD par magnitude selon le zoom** (`utils/lod.ts`, `planetariumConfig.lod`) : au-delà de
  `wideFovDeg` (dézoomé), seuls les objets `wideLimitMagnitude` et plus brillants restent visibles ;
  en-deçà de `narrowFovDeg` (zoomé), tout ce qui a été récupéré apparaît (`fullLimitMagnitude`, borné
  par `STAR_MAX_MAGNITUDE`/`DSO_MAX_MAGNITUDE` de `SceneBuilder.ts` — zoomer ne peut pas révéler un
  objet jamais chargé). Interpolation en `log2(FOV)` (le zoom perçu est multiplicatif, pas additif),
  `wideFovDeg` volontairement SOUS le FOV par défaut (75°) pour que la vue par défaut soit déjà dans la
  zone de révélation plutôt qu'à son tout début. Même mécanique que le fondu crépuscule : un uniform
  `uLimitMag` par couche (`StarsLayer`/`DsoLayer`/chaque mesh de `DsoImageLayer`), mis à jour à 60 fps
  (le FOV change en continu pendant un pincement, contrairement à `uSunAlt` rythmé par l'éphéméride),
  fondu `smoothstep` de ±`LOD_FEATHER` (0.5 mag) pour ne pas faire "clignoter" les objets pile au
  seuil. `ObjectPicker.ts` applique le même calcul (+ `LOD_FEATHER`) pour ne jamais rendre sélectionnable
  un objet que le LOD a masqué. Valeurs de départ non testées sur appareil, déjà ajustées une fois sur
  retour utilisateur ("plus d'objets, plus tôt dans le zoom") — voir le commentaire dans
  `planetariumConfig.ts` avant de retoucher ces 4 nombres par catégorie.
- **Tout le réglage visuel centralisé dans `src/helpers/planetarium/planetariumConfig.ts`** (retour
  utilisateur) : taille de police (base + bornes min/max d'échelle + largeur max du bloc de texte) et
  couleur par type d'étiquette, couleur/opacité/épaisseur/tirets par type de trait, couleurs+tailles
  de DSO par catégorie, seuils de magnitude/champ pour l'ellipse DSO, seuils de fondu jour/nuit de la
  voie lactée. Chaque `layers/*.ts` lit ses valeurs ici plutôt que des constantes locales. **Limite
  connue** : `LineBasicMaterial.linewidth` (épaisseur de trait) est ignoré par WebGL sur la quasi-
  totalité des mobiles (limitation documentée de three.js, pas un bug du projet) — le réglage est
  posé sur le matériau (gratuit) mais peut rester sans effet visible selon l'appareil ; une épaisseur
  garantie demanderait des lignes en mesh (ruban de triangles), pas fait ici. Les 4 couleurs du
  dégradé de ciel de l'atmosphère (`AtmosphereLayer.ts`, dans son `ShaderMaterial`) n'y sont PAS
  encore centralisées (plus de travail pour une extraction propre d'un shader).
- **Horloge de simulation :** ancre horloge murale/temps simulé (`{wallMs, simDate}`), lecture/pause
  sans dérive ni saccade, pas +/- heure/jour, retour à « maintenant » — voir §6 pour ce qui manque par
  rapport à `main`.
- **i18n :** namespace `explore` (fr/en/it), noms des corps du système solaire inclus (plus de
  dur-codage en français comme au tout début de la fonctionnalité).

### Horloges (`src/screens/Tools/Clocks/`, `src/helpers/clocks/`)

Outil `/tools/clocks`, déjà pré-enregistré dans `tools.ts`. Carte « temps sidéral local » (cadran SVG
24h + lecture chiffrée + encart « objets au méridien »), deux paires de cartes (UTC/heure locale,
jour julien/nuit noire), liste « Mes fuseaux » (horloges du monde ajoutées par recherche libre de
ville, pas une liste d'observatoires prédéfinie — choix explicite de l'utilisateur).

- **Temps sidéral local** (`siderealClock.ts`) : `getLocalSiderealTime` (`@observerly/astrometry`)
  renvoie des HEURES et peut dépasser l'intervalle 0-24 — normalisation manuelle
  (`((h % 24) + 24) % 24`) vérifiée empiriquement (`node -e`), le paquet ne le fait pas lui-même.
  « Objets au méridien » : requête catalogue par bbox RA (fenêtre de ±1h autour du LST, `maxMag: 7`),
  rafraîchie toutes les 10 min (`MERIDIAN_REFRESH_MS`), pas à la seconde — la liste ne change pas de
  façon perceptible à cette échelle, et ça évite une requête catalogue en continu.
- **Heure locale de cet écran : toujours une vraie heure locale**, jamais l'heure UTC même si l'appli
  entière est réglée sur UTC (`useAppUnits().formatDate` n'est donc PAS utilisé ici) — sinon les
  cartes UTC et « Heure locale » afficheraient la même chose. `dayjs.tz(date, units.timezone)` avec
  repli sur `dayjs(date)` si aucun fuseau n'est enregistré.
- **Fuseau d'une ville quelconque : pas de route dédiée dans l'app.** La géolocalisation par nom
  (`fetchLocation`/`LocationContext`) ne renvoie aucun fuseau horaire exploitable. `getWeather(lat, lon)`
  (`src/helpers/api/weather/weather.ts`) est la seule route qui en résout un (IANA, DST compris) pour
  des coordonnées quelconques — réutilisée ici uniquement pour ce champ, malgré le coût d'un appel
  plus lourd que nécessaire. À réévaluer si l'API gagne un jour une résolution de fuseau dédiée.
- **Suggestions pendant la saisie (`src/data/worldCities.ts`, `searchWorldCities`) : liste statique
  embarquée (~180 grandes villes), pas un appel réseau** — la géolocalisation par nom ne renvoie
  qu'UN résultat, pas une liste de candidats, donc pas de quoi construire de vraies suggestions à la
  volée sans ça. Filtrage par sous-chaîne (fond diacritique maison, pas `String.prototype.normalize`,
  non garanti sur Hermes sans données ICU), triée par population, plafonnée à 6 résultats. Une
  suggestion choisie saute directement à `getWeather` avec ses coordonnées connues (pas de second
  aller-retour par `fetchLocation`). La recherche libre (validation du champ) reste le filet de
  secours pour toute ville absente de la liste. Fichier récupéré depuis l'outil Éclipses
  (`eclipseCities.ts`, orphelin depuis le retrait de « villes suivies », voir plus haut) plutôt que
  dupliqué.
- **Affichage de l'heure d'une horloge épinglée : `dayjsInTimezone`, jamais `dayjs.tz()`**
  (`WorldClockRow.tsx`) — le fuseau stocké (résolu correctement par `getWeather`, vérifié) était
  affiché faux pour toute ville non-UTC, `dayjs.tz()` étant cassé sur Hermes (voir le piège
  correspondant en §2 "Pièges React Native"). Repéré par l'utilisateur (plusieurs villes affichaient
  toutes la même heure) après un diagnostic par logs comparant le fuseau stocké, le rendu `dayjs` et
  un test `Intl.DateTimeFormat` brut.
- **Modale « Ajouter une horloge » (`AddWorldClockModal`) : un piège de layout, pas un piège de
  clavier.** La feuille s'affichait écrasée en une fine tranche en bas d'écran, quel que soit le
  temps d'attente. Plusieurs fausses pistes écartées (timing de l'`autoFocus`, interval d'horloge qui
  tourne en arrière-plan empêchant la mise en page de se stabiliser) avant de trouver la vraie cause :
  le prop `fill` passé à `InputWithIcon` lui donne `flex: 1` (voir §4), à n'utiliser QUE côte à côte
  d'un autre élément dans une ligne — ici l'input est seul dans `sheet`, qui n'a pas de hauteur fixe
  (dimensionné par son contenu). Un enfant `flex:1` dans un parent à hauteur "auto" s'écrase à presque
  rien. Retirer `fill` a suffi ; `KeyboardAvoidingView` + `autoFocus` (comme `AddSatelliteModal`)
  n'avaient jamais été le problème.
- **Store** : `worldClocks: WorldClockEntry[]` dans `userData.store.ts` (`addWorldClock`/
  `removeWorldClock`, même principe que `trackedSatellites`), id généré par `generateCustomId()`.

---

## 3. Internationalisation

- **Où sont les traductions :** `src/i18n/resources.ts` est la source unique, partagée par l'init (`src/i18n/index.ts`) et par le calcul de complétude (`src/i18n/translationCompleteness.ts`, écran Langue).
- **Nom d'un namespace :** c'est le chemin du fichier depuis `locales/<langue>/`, sans extension. Exemple : `useTranslation("settings/addObservatory")` correspond à `locales/<langue>/settings/addObservatory.json`. Le `/` dans un nom de namespace fonctionne avec i18next, et la syntaxe `ns:clé` aussi (`t("settings/addObservatory:stepTwo.title")`).
- **Ajouter un namespace :** crée le JSON dans chaque langue, puis ajoute l'import et l'entrée dans les trois blocs de `resources.ts`.
- **Clés :** une clé ne répète pas le nom de son namespace (`t("recap.sessions")`, pas `t("profile.recap.sessions")`).
- **Langues :** `fr` est la langue de référence et de repli. `en` et `it` peuvent être partielles : les clés absentes retombent sur le français. Tous les namespaces ont désormais un fichier dans les trois langues.
- **Ne pas traduire au chargement d'un module :** un `i18next.t()` exécuté à l'import, comme les `label` de `src/helpers/observatories/observatories.ts`, est figé dans la langue du démarrage. Traduis dans le composant avec `t()`. Exemple : les options de type de lieu dans `StepTwo.tsx`. Pour une fonction déclarée hors du composant, passe-lui `t` en paramètre (exemple : `getCatalogObjectSubtitle` dans `src/helpers/journal/sessions.ts`).
- **Clé d'un autre namespace :** une fonction partagée par des écrans de namespaces différents peut viser une clé précise avec `ns:clé`, quel que soit le namespace du `t` reçu. Exemple : `getCatalogObjectSubtitle` lit `tools/journal/sessions/add:observedObjects.categories.…`, depuis `AddSession` comme depuis `SessionDetails`.
- **Composants partagés :** un composant réutilisable traduit lui-même ses libellés fixes dans `common`, sous une clé à son nom (`locationMapCard`, `usefulNightCard`, `downloadButton`). Les textes qui dépendent de l'écran restent passés en props, déjà traduits.
- **Namespaces imbriqués :** un écran peut avoir son propre fichier sous celui de sa section. Par exemple, `tools/journal/sessions/add` (formulaire d'ajout de session) se trouve dans `locales/<langue>/tools/journal/sessions/add.json`, à côté de `tools/journal.json`. Le fichier `journal.json` et le dossier `journal/` coexistent sans problème.
- **Un namespace par composant plutôt que par écran :** exception à la convention habituelle (un namespace par écran, ses sections en clés imbriquées), utilisée pour Checklists à la demande explicite de l'utilisateur — chaque composant (`screen`, `card`, `createModal`, `detail`, `itemRow`) a son propre fichier sous `tools/checklists/`, et traduit lui-même ses textes plutôt que de les recevoir en props déjà traduits. Mêmes 3 étapes d'enregistrement que d'habitude, juste un namespace de plus par composant.

---

## 4. Composants d'interface notables

### `ScreenHeader` (`src/components/layout/ScreenHeader/`)

- **Variantes :** `main` (fond foncé, titre blanc) ou secondaire (`main={false}`, fond clair).
- **Props `image`/`heroColor` (variante « hero ») :** elles n'agissent que sur un header secondaire,
  et sont deux alternatives pour le même traitement (hauteur fixe `HERO_HEADER_HEIGHT`, 250 ; texte et
  chevron en blanc ; barre de statut en icônes claires tant que l'écran a le focus) — `image` pour une
  vraie photo (avec un dégradé sombre léger en plus, pour le contraste du texte), `heroColor` pour un
  simple fond uni (pas de dégradé, inutile sur une couleur déjà choisie assez sombre). Si les deux sont
  fournis, `image` est prioritaire. L'utilisateur a demandé de ne pas modifier la mise en page du texte
  dans cette variante : seules les couleurs changent.
- **Sous-titre en `main` :** longtemps réservé au header secondaire (`!main`), il s'affiche désormais aussi en `main` (texte blanc atténué, style `subtitle.onDark`).
- **Prop `compact` :** en `main`, ramène le titre à la taille de la variante secondaire (20px) tout en gardant le blanc — pour un header fusionné avec un bloc attenant qui reprend déjà le titre en grand (voir `SatelliteDetailsScreen` ci-dessous). Sans effet si `!main`.
- **Prop `backgroundColor` :** remplace la couleur de fond par défaut (celle de `main`/secondaire), sans toucher à la couleur du texte/bouton retour ni à l'affichage du sous-titre, qui restent pilotés par `main` seul.
- **Prop `customElement` :** rendu juste sous le titre/sous-titre (déclarée de longue date dans l'interface, jamais câblée avant — maintenant branchée).
- **Prop `trailingElement` :** élément aligné à droite du titre (ex: bouton favori d'`ObjectDetailsScreen`). Le bloc titre/sous-titre passe alors en `flex: 1` (uniquement quand `trailingElement` est fourni) pour le pousser contre le bord opposé au bouton retour, sans changer sa propre mise en page (toujours aligné à gauche).
- **Fusionner le header avec un bloc attenant (même fond, un seul bord arrondi en bas)** : header en `main` sans `title`, puis un `View` juste en dessous avec le même `backgroundColor: app_colors.primary.main` et l'arrondi (`radius.heroCard`) uniquement sur les coins du bas — aucun des deux blocs n'a de gap ni de radius en haut, donc ils se lisent comme une seule pièce. Pattern déjà utilisé par `ProfileScreen` (photo de profil), repris par `SatelliteDetailsScreen` (titre en `compact` directement dans le header, puis badges + carte de trace au sol dans le bloc attenant).

### `Button` (`src/components/buttons/Button/`)

- **Composant de base pour toute action bouton** (icône + libellé) : remplace les boutons écrits à la main dans la quasi-totalité de l'app (Profile, Auth, Observatories, Journal, tout l'écran Matériel).
- **Variantes (`variant`)** : `color` (accent.main, action principale, défaut), `danger` (rouge plein, action destructive — pas la version atténuée red.light/red.main), `info` (habillage `defaultCard` de `globalStyles.ts`, texte/icône en accent.main, action secondaire qui doit se fondre dans une liste de cartes).
- **`label` facultatif :** un bouton icône seule reste possible (ex : supprimer sans texte, `ObservatoryDetails`).
- **`loading` :** remplace icône + texte par un `ActivityIndicator`, sans changer la taille ni le style du bouton (ex : soumission de `LoginScreen`).
- **`iconPosition` :** `"left"` (défaut) ou `"right"` (ex : boutons « suivant » d'`AddNewObservatory`, où la flèche suit le texte).
- **`disabled` :** comme avant cette migration, ne donne aucun retour visuel ni message — voir §7.

### `InfoTooltip` (`src/components/overlays/InfoTooltip/`)

- **Rôle :** icône « i » qui ouvre une modale flottante **centrée** (titre + description), pour expliquer une carte sans occuper de place dedans en permanence. Généralise les icônes `Info` posées sans action dans `SpaceWeatherScreen.tsx` (champ magnétique, vent solaire).
- **Différence avec `DayDetailModal`** (`MoonCalendar`) : celle-ci est un panneau du bas (`animationType="slide"`, radius en haut seulement). `InfoTooltip` est centrée (`animationType="fade"`, radius sur les quatre coins), pour un contenu court.
- **Props :** `title`, `description` (déjà traduits par l'appelant), `iconSize`/`iconColor` facultatifs,
  `glossaryTermId` facultatif (id d'une entrée de `src/data/glossary/entries.ts`) : ajoute un lien
  « Voir dans le glossaire » sous la description, qui ferme la modale et pousse vers
  `/tools/astro-glossary?term=<id>` (voir Glossaire ci-dessus pour la lecture de ce param). Câblé pour
  l'instant seulement sur `SolarWindCard` (`ventSolaire`) — pas d'entrée glossaire dédiée au champ
  magnétique/Bz, donc pas câblé sur `MagneticFieldCard`.
- **Fermeture :** tap sur le fond, ou sur la croix dans l'en-tête de la carte.

### `ConfirmModal` (`src/components/overlays/ConfirmModal/`)

- **Rôle :** modale de confirmation centrée générique (titre, message, libellés confirmer/annuler,
  `destructive?` pour un bouton de confirmation rouge) — remplace `Alert.alert` natif par une carte
  habillée aux couleurs de l'app. Même langage visuel que `InfoTooltip` (fond assombri, carte blanche
  centrée, `animationType="fade"`), réutilisé plutôt que dupliqué.
- **Premier et seul usage pour l'instant :** suppression d'une checklist entière (`ChecklistDetailsScreen`) —
  aucun autre écran de l'app n'avait de confirmation avant une suppression (voir `TelescopeDetails` et
  consorts, qui suppriment immédiatement derrière un bouton rouge en bas d'écran) ; composant générique,
  pas lié au domaine Checklists, réutilisable pour une prochaine action destructive qui en a besoin.
- **Props :** `visible`, `title`, `message`, `confirmLabel`, `cancelLabel` (tous déjà traduits par
  l'appelant), `destructive?`, `onConfirm`, `onCancel` — contrôlé, comme `InfoTooltip` gère son propre
  `visible` en interne (différence : ici l'état vit chez l'appelant, pour pouvoir le déclencher depuis
  un autre bouton que celui qui ouvre la modale).

### `ScrollHeader` (`src/components/layout/ScrollHeader/`, ex-`ImageHeaderScrollView`)

- **Rôle :** un écran dont le header hero (photo ou fond uni) défile avec le contenu. Utilisé dans
  `ObservatoryDetails`, dans le héros d'`ObjectDetailsScreen` quand l'objet a une vraie photo
  (`content.images[0]`, sinon repli sur `ScreenHeader` + bloc fusionné avec `CatalogObjectIcon`, voir
  §2 Planétarium/Catalogue), et sur fond uni (`ProfileScreen`, `ProScreen`, `app_colors.primary.main`).
- **`image`/`backgroundColor` :** deux alternatives pour le hero (même priorité que `ScreenHeader`
  `image`/`heroColor`, voir §4 `ScreenHeader` — `ScrollHeader` ne fait que les passer tels quels).
  Ni l'un ni l'autre fourni : pas de hero du tout, la vue qui porte le `ScreenHeader` plein (et tout le
  calcul de défilement/parallaxe) prend alors exactement la hauteur de la barre compacte — jamais
  `HERO_HEADER_HEIGHT` (250), qui laisserait un grand bandeau vide — et l'écran démarre directement
  « collapsed » (barre de statut sombre, barre compacte interactive dès le montage, sans attendre un
  geste de scroll).
- **Défilement :** le hero défile en parallaxe, deux fois moins vite que le contenu (`HERO_PARALLAX_SPEED`). Le contenu, opaque, glisse par-dessus.
- **Barre compacte :** le header secondaire classique apparaît en fondu, collé en haut, une fois le hero sorti. La barre de statut bascule aussi à ce moment.
- **Fondu du hero :** il est attaché au haut du **contenu**, pas au header. Avec la parallaxe, un fondu fixé au header laisserait apparaître une ligne nette. Il s'estompe vers `app_colors.background` (le fond de page normal) par défaut.
- **Chevauchement :** le contenu remonte de `CONTENT_OVERLAP` (40 px) sur la fin du fondu.
- **`roundedBottom`** (booléen, défaut `false`) : remplace ce fondu par une coupure nette, coins
  bas arrondis (`radius.heroCard`, recadrée via `overflow: hidden`) — pour quand le premier élément de
  `children` est déjà un bloc opaque avec sa propre couleur (ex: `ObjectDetailsScreen`, dont le bloc
  badges/stats reprend le fond `primary.main` du repli sans photo). Sans ça, le fondu par défaut
  finirait soit sur une couleur différente de ce bloc, soit — en changeant sa cible — teindrait tout
  le reste de la page (piège déjà rencontré, voir §7 si non corrigé). `roundedFadeColor` ajoute
  en plus un petit fondu local (≈70px) vers cette même couleur, strictement borné au hero (son
  propre conteneur recadré) : adoucit juste la coupure sans réintroduire ce risque de débordement.
- **`disableFade`** (booléen, défaut `false`, ignoré si `roundedBottom` est fourni) : retire le fondu
  par défaut sans les effets de bord de `roundedBottom` (pas de coins arrondis, pas de changement du
  chevauchement) — coupure nette à la même position, toujours couverte par un fond opaque (jamais un
  vrai gap transparent). Utilisé par `ProfileScreen` (hero en `backgroundColor`, pas de bloc de
  couleur différente juste en dessous à raccorder).
- **Pas de `FlatList` dans le contenu :** c'est un `ScrollView`. L'utilisateur s'engage à ne pas y mettre de `FlatList`.
- **`trailingElement`** (ex: bouton favori) : posé seulement sur le header plein (sur le hero), pas sur
  la barre compacte — celle-ci a une teinte de fond différente et l'élément devrait deviner sa propre
  couleur selon l'état de collapse ; plutôt que ça, il reste visible tant qu'on n'a pas scrollé.

### `SelectInput` (`src/components/inputs/SelectInput/`)

- **Composant contrôlé :** `options: { label, value }[]`, avec `value` et `onChange`. `multiple` sert de discriminant de type : `T | null` en choix simple, `T[]` en choix multiple. Les valeurs y restent dans l'ordre des options.
- **`NoInfer` sur `value`/`onChange` :** sans lui, l'inférence du type échoue en choix multiple. Il demande TypeScript 5.4 ou plus.
- **`presentation` :** `"dropdown"` (liste sous le champ) ou `"sheet"` (panneau `Modal` avec `FlatList`, recherche facultative via `searchable`). Par défaut, le panneau s'ouvre au-delà de `SHEET_OPTIONS_THRESHOLD` (8) options.
- **Options construites depuis une liste d'ids :** type les ids avec l'union attendue (exemple : `observatoriesTypes` typé `ObservatoryType`).

### `InputWithIcon` : suggestions et bouton d'effacement (`src/components/inputs/InputWithIcon/`)

- **Bouton croix :** affiché tout à droite du champ dès que `value` n'est pas vide (`X` de
  lucide-react-native), vide le champ (`onChangeText?.("")`) et referme les suggestions. Posé après
  le bouton œil du mode `password`, pas à sa place.
- **Liste :** dans le flux, collée sous le champ, hauteur plafonnée (`maxHeight`) et rendue en `FlatList` (pas un `ScrollView`+`.map()`) : une recherche large peut renvoyer des milliers de résultats (ex: recherche par nom de satellite), et seule une liste virtualisée les supporte sans ralentir le rendu. Elle pousse le contenu en dessous tant qu'elle est ouverte, ne passe plus par-dessus, à cause du piège de la §2.
- **Dans un `ScrollView` :** il faut `keyboardShouldPersistTaps="handled"` (§2), sinon le premier appui sur une suggestion est perdu.
- **Après un choix :** la liste est masquée par un état à part (`suggestionsDismissed`), remis à zéro à la frappe suivante. Le champ garde le focus. Ne force jamais `isFocused` à `false` à la main : le champ resterait actif et les suggestions ne réapparaîtraient plus.
- **`onFocus`, `onBlur` et `onChangeText` de l'appelant :** ils sont appelés en plus de ceux du composant, pas à leur place.
- **`fill` : `flex: 1` au lieu de `width: '100%'`, à n'activer QUE côte à côte d'un autre élément dans
  une `View` en ligne** (ex: à côté d'un bouton). Posé sur un champ seul dans un conteneur à hauteur
  "auto" (dimensionné par son contenu, ex: une feuille de `Modal`), ça écrase le champ à presque
  rien : un enfant `flex:1` ne peut pas grandir dans un parent dont la taille dépend justement de ce
  même enfant. Repéré sur l'outil Horloges (`AddWorldClockModal`, voir §2) : la feuille s'affichait en
  une fine tranche en bas d'écran.

### `DateRangeField` (`src/components/inputs/DateRangeField/`)

Sélecteur de période (dates de début/fin, pas d'heure) : extrait des transits ISS (1er usage) lors
de la construction de l'outil Conjonctions (2e usage), même découpage Android (boîte native)/iOS
(panneau maison, pas de mode `"datetime"` en boîte système) que les dates d'`AddSession` — voir
le piège de `KeyboardAvoidingView`/`Modal` en §2. Pas de dépendance i18n propre : les libellés
viennent de l'appelant (`startLabel`/`endLabel`/`pickerStartTitle`/...), comme `InputWithIcon`/
`SelectInput`. L'invariant « la fin ne précède jamais le début » est géré à l'intérieur du
composant, pas laissé à chaque appelant.

### `DateField` (`src/components/inputs/DateField/`)

Même principe que `DateRangeField` (boîte native Android / panneau maison iOS), mais pour une seule
date (ex : date de naissance d'`EditProfileScreen`) plutôt qu'une période — `value`/`onChange` sur une
`Date | null` unique, `minimumDate`/`maximumDate` facultatifs. Pas de logique d'invariant début/fin à
gérer, sinon structure de composant identique (même styles de panneau iOS).

### `SkyPreview` (`src/components/charts/SkyPreview/`)

Aperçu du ciel : tracé de la constellation (segments + étoiles réelles de fond via `/v3/objects`,
`kind: "star"`, limité à la magnitude ~7) avec un ou plusieurs repères dedans. `target` accepte un
objet unique (comportement d'origine, `ObjectDetailsScreen`) ou un tableau — ajouté pour l'outil
Conjonctions, qui a besoin d'afficher les deux objets en même temps : avec plusieurs cibles, le
libellé de chacune alterne au-dessus/en-dessous de son point pour limiter le chevauchement (les
cibles d'une conjonction sont par définition proches l'une de l'autre). `center`/`fieldDegrees`
pilotent respectivement le point visé et le niveau de zoom ; absents, ils retombent sur un centrage
automatique calé sur la figure de la constellation — l'outil Conjonctions les fournit explicitement
(centré sur le point milieu des deux objets, champ dérivé de leur séparation), sinon le cadrage se
cale sur la constellation plutôt que sur les deux cibles elles-mêmes.

### `BarChart`/`RadarChart` (`src/components/charts/BarChart/`, `.../RadarChart/`)

Extraits de `Statistics.tsx` (§2 Statistiques détaillées) pour être réutilisables ailleurs.

- **`BarChart`** : `View` simples (pas de SVG), hauteur de chaque barre proportionnelle au maximum du
  jeu de données passé, `highlighted` sur un point pour le mettre en avant (`accent.main` plutôt que
  `primary.main`). Une hauteur minimale visible distingue une valeur proche de 0 d'une vraie valeur 0.
  Prop `title` obligatoire, affichée au-dessus. **La piste des barres et la rangée de libellés sont
  deux `View` séparées** (plutôt qu'une hauteur fixe partagée par barre + libellé) : une barre proche
  du maximum débordait sinon vers le haut par-dessus le titre. La piste garde `overflow: "hidden"`
  en filet de sécurité.
- **`RadarChart`** : `react-native-svg` (`Polygon`/`Line`/`Circle`) pour la grille, les axes
  pointillés et le polygone de données ; libellés et valeurs en `Text` RN superposés par-dessus
  (même choix que `KpIndexChart` : cohérence de police avec le reste de l'app, le texte SVG n'utilise
  pas les polices custom). Nombre d'axes = longueur de `data` ; à l'appelant de garder un ordre/nombre
  d'axes stable entre deux rendus si la figure doit rester comparable (voir §2 radar par catégorie).

### Cartes du Journal (`src/components/cards/`)

- **`IconButtonCard` :** carte-bouton avec une pastille de 44 px à gauche, un titre et un sous-titre.
  - La pastille contient une icône (`icon`) ou une date (`date` : jour et mois abrégé, qui l'emporte sur l'icône). Il faut au moins l'un des deux, le type l'impose.
  - Autres props : `badgeBackgroundColor`/`badgeContentColor`, `fill` pour partager une ligne, et `selected` pour un choix unique (fond violet clair, bordure violette).
- **`ObservationCard` :** prend un `objectId?` (plus `title`/`name`/`image` déjà résolus) et résout elle-même la fiche complète (`getObjectById`) pour en tirer désignation, nom (seulement s'il diffère de la désignation) et image (`content.images[0]` — toujours vide aujourd'hui côté API, d'où le disque sombre de repli la plupart du temps). `objectId` absent : carte d'exemple figée (M 31, même esprit que la carte de session factice de `Journal.tsx`), jamais cliquable. Pendant le chargement d'un vrai objet, rien ne s'affiche plutôt qu'une carte à moitié vide (pas de squelette de chargement ailleurs dans l'app pour un composant aussi petit). Le chevron est toujours affiché.
- **`SessionCard` :** une session, sur carte sombre. Elle montre une pastille de date, le lieu, les horaires, et une colonne par note (`grades: { label, value }[]`, note sur `MAX_GRADE` = 5).
- **`CheckboxCard` :** carte cochable qui contient la `Checkbox`. Toute la carte coche ou décoche. La `Checkbox` n'y est qu'un indicateur (`pointerEvents="none"`, masquée pour l'accessibilité), pour éviter un double déclenchement et une case annoncée deux fois. Prop `trailing` (facultative, `ReactNode`) : contenu libre aligné à droite, ex. une valeur chiffrée (voir Simulateur de champ) — `texts` garde toute la largeur restante quand elle est absente, rétrocompatible avec les usages existants.
- **`ObjectCardLite` :** ligne d'objet observé, avec trois pastilles (oculaire, photo, dessin) et un bouton de suppression. `onPress`, `onRemove` et l'action de chaque pastille sont facultatifs : sans eux, la ligne est en lecture seule, avec des pastilles qui ne servent que d'indicateurs et sans bouton de suppression (exemple : `SessionDetails`).
- **Toutes ces cartes :** sans `onPress`, elles ne réagissent pas au toucher. Les textes arrivent déjà formatés et traduits par l'appelant.

### `LocationMapCard` (`src/components/cards/LocationMapCard/`)

- **Rôle :** carte d'un lieu. Elle montre une mini-carte centrée sur le point (`MapTargetMarker`), la latitude et la longitude en DMS, l'altitude, et deux boutons : « Copier » (les coordonnées) et « Itinéraire » (Plans sur iOS, Google Maps ailleurs). Elle sert dans `ObservatoryDetails` et `SessionDetails`.
- **Props :** `latitude`, `longitude` et `elevation`. Une altitude nulle ou absente s'affiche « Inconnue » ; 0 m reste une vraie valeur.
- **Recentrage :** `initialRegion` de `MapView` n'agit qu'au premier rendu. Le composant recentre donc la carte (`animateToRegion`) quand les coordonnées changent, par exemple au retour sur la fiche d'un observatoire qu'on vient de modifier.
- **Traductions :** `common`, clé `locationMapCard`.

### Journal d'observation : enregistrement d'une session (`AddSession`)

- **Store :** `addAstronomySession(session)` ajoute la session à `statistics.astronomySessions` (`src/store/userData.store.ts`). Type : `AstronomySession` (`src/types/statistics/AstronomySession.ts`).
- **Objets observés :** `observedObjects: SessionObservedObject[]`, c'est-à-dire l'objet du catalogue (`/v3/objects`) et trois bascules : oculaire, photo, dessin. `astrophotos` et `drawings` en sont déduits.
  - **Suggestions « Récemment observés »** (tant que le champ de recherche est vide) :
    `getRecentlyObservedObjects(sessions, limit)` (`helpers/journal/sessions.ts`) renvoie les objets
    distincts les plus récents, toutes sessions confondues — uniquement depuis les sessions, jamais
    `objectsObserved` (son résumé catalogue en cache n'a pas tous les champs d'un `CatalogObjectSummary`
    valide). Un objet déjà ajouté à la session en cours est filtré de la liste.
- **Lieu :** un observatoire choisi dans la liste (l'observatoire actif est présélectionné) ou la position GPS lue par `LocationContext`. C'est la seule condition pour enregistrer.
  - Pour un observatoire, la session garde une **copie sans l'image** (`location`), plus `observatoryId`. La copie reste lisible si l'observatoire change ou disparaît, et la photo en base64 n'est pas recopiée dans chaque session.
- **Setups :** seuls leurs ids sont gardés pendant la saisie. Les vrais `Setup` sont retrouvés dans le store au moment d'enregistrer, donc à jour.
- **Notes de ciel :** 0 (aucune étoile touchée) est enregistré comme `null`. Les champs `observations`
  (météores, comètes, éclipses, transits, occultations) se cochent dans leur propre section du
  formulaire (`CheckboxCard`, indépendante des objets du catalogue) — comptés par `getSessionEventCounts`
  (`helpers/journal/statistics.ts`, voir §2 Statistiques détaillées).
- **Affichage d'une session enregistrée** (écran Journal, `SetupDetails`, `SessionDetails`) : horaires avec `formatDate(...).format("HH:mm")`, durée avec `formatCompactDuration(getSessionMinutes(session))` (`src/helpers/journal/sessions.ts`), lieu avec `formatLocationLabel` (§2). Une note `null` s'affiche comme 0.
- **Écran Journal :** ses libellés sont traduits (`tools/journal`, fr, en, it). La carte « Dernière
  session » (ou un repli texte seul, fond `primary.main`, si aucune session), les trois sessions
  récentes, le seeing moyen (`getAverageSeeing`, ignore les sessions sans note plutôt que de les
  compter 0), le dernier objet observé (ou son propre repli texte), les stats d'objets et le résumé
  des succès viennent tous du store. Restent factices, en dur : lieux visités, nombres du raccourci
  Matériel (voir §2 Favoris/Messier/Succès pour le reste).

### Journal d'observation : fiche d'une session (`SessionDetails`)

- **Route :** `/tools/journal/sessions/[id]`. On y arrive depuis l'écran Journal (dernière session, sessions récentes) et depuis la fiche d'un setup.
- **Contenu :** `SessionCard` en résumé (date complète en surtitre), compteurs d'objets (observés, photographiés, dessinés), `LocationMapCard`, objets observés en lecture seule (`ObjectCardLite`), setups utilisés, notes, bouton de suppression.
- **Données d'origine :** le lieu et les setups affichés sont les copies enregistrées avec la session. Le lien « Voir l'observatoire » (en-tête de la section Lieu) et le lien de chaque setup n'apparaissent que si l'élément existe encore dans le store.
- **Suppression :** `removeAstronomySession(id)`, sans confirmation, comme les fiches du matériel. La sortie de l'écran se fait dans un `useEffect`, quand la session a disparu : `router.back()`, ou `router.replace("/tools/journal")` s'il n'y a pas d'historique.
- **Pas de bouton Modifier :** `AddSession` ne sait pas encore se préremplir à partir d'une session existante (§6).
- **Traductions :** `tools/journal/sessions/details`.

### Journal : favoris, catalogue Messier et succès

Trois écrans atteints depuis la section « Vos observations & succès » de `Journal.tsx`, tous dérivés
du même store (sessions + `objectsObserved`, voir `getObservedObjects` plus haut) — aucun n'appelle
l'API catalogue pour autre chose qu'une fiche objet déjà identifiée par son id.

- **Favoris** (`src/screens/Tools/Journal/Favorites/FavoritesScreen.tsx`, route
  `/tools/journal/favorites`) : liste les ids avec `favorite: true` dans `objectsObserved`, résolus en
  fiches complètes (`getObjectById`, en parallèle) pour les afficher avec `SearchResultRow`. Le store
  ne garde que des ids (voir plus haut) : pas d'autre moyen d'avoir titre/catégorie à afficher.
- **Catalogue Messier** (`.../Messier/MessierScreen.tsx`, route `/tools/journal/messier`) : grille des
  110 objets (`M{n}`, numéro extrait par regex de `primary`), case cliquable (vers la fiche) si
  observée via `getObservedObjects`, sinon en pointillés — pas d'appel API, tout vient du store déjà
  en mémoire. Carte de progression en tête (jauge + « prochain palier »), voir Succès ci-dessous pour
  la source de ce palier.
- **Succès** (`.../Achievements/AchievementsScreen.tsx`, route `/tools/journal/achievements`) :
  - **`src/helpers/journal/achievements.config.ts`** — la liste à éditer pour ajouter/modifier un
    succès : `{ id, category, titleKey, descriptionKey?, condition }`. 7 types de `condition`
    (`messier`, `messierPhotographed`, `messierSketched`, `category`, `notes`, `magnitude`,
    `observed`) couvrent tous les succès actuels ; en ajouter un nouveau TYPE de condition demande
    aussi une branche dans `achievementProgress.ts`.
  - **`achievementStats.ts`** calcule les agrégats une fois depuis `getObservedObjects` (+ nombre de
    sessions notées) ; **`achievementProgress.ts`** confronte chaque condition à ces agrégats
    (`{ current, target, unlocked }`) — seul endroit avec de la logique, très court par design.
  - **Page :** jauge circulaire (`CircularGauge`) + onglets (`TabSwitch` dans un `ScrollView`
    horizontal) Tous/Messier/Exploration/Système solaire/Défis. Les succès "liste" (Messier,
    Exploration, Défis) utilisent `AchievementCard` (`src/components/cards/AchievementCard/`, 3
    états : débloqué fond sombre, en cours fond clair + barre de progression, verrouillé pointillés +
    icône cadenas). Le système solaire est une grille d'icônes (réutilise `CatalogObjectIcon`,
    §2 Illustrations de catégorie) plutôt qu'une liste, un succès par corps (`condition: "observed"`,
    id catalogue `"SS-*"`).
  - **Écarts assumés par rapport à la première maquette, pour rester simple** : pas de date de
    déblocage affichée (il faudrait dater chaque succès au moment précis où il se débloque, pas
    suivi) ; le succès "Planificateur" (recherches dans le simulateur de champ) n'existe pas, rien ne
    compte ces recherches aujourd'hui.
  - **Teaser sur l'écran Journal :** carte réelle (`{{unlocked}}/{{total}} succès débloqués`), mène à
    cette page — plus de succès/palier fictif affiché en dur.

### Journal : statistiques détaillées (`.../Statistics/Statistics.tsx`, route `/tools/journal/statistics`)

Agrégats par session/lieu/setup/objet, tous dans `src/helpers/journal/statistics.ts` (fonctions pures,
chacune prend déjà les sessions filtrées par période) sauf `getAverageGrade` (généralise l'ancien
`getAverageSeeing` à seeing/transparence/noirceur, reste dans `sessions.ts` — aussi utilisé par
`Journal.tsx`).

- **Sections regroupées :** « Vos sessions » (compteurs + graphique « Sessions par mois » + ciel
  moyen), « Objets du ciel » (graphique « Objets observés par mois » + résumé global
  observés/photographiés/dessinés/Messier), puis lieux/matériel/activités/favoris/radar par type —
  namespace i18n restructuré en conséquence (`sessions.monthlyChart.*`/`sessions.averageSkyChart.*`,
  `objects.monthlyChart.*`/`objects.summaryCard.*`, au lieu des anciennes clés plates
  `monthly`/`objectsMonthly`/`sky`/`objects`).
- **Bascule de période (année en cours/depuis le début) :** filtre les sessions une fois
  (`periodSessions`). **« Vos objets » (totaux cumulés + mini barre Catalogue Messier) et le radar
  « Par type d'objet » restent volontairement sur toute la durée** (`observedAllTime`), pour afficher
  un vrai cumul plutôt qu'un sous-ensemble arbitraire. **Le classement « objets favoris », lui,
  respecte la période choisie** : sessions ET compteurs rapides y sont tous les deux scopés sur
  l'année en cours quand elle est sélectionnée (`getObservedObjects(periodSessions, objectsObserved,
  year)`, via les timestamps par compteur — voir Suivi personnel d'un objet) — un objet suivi
  seulement depuis sa fiche, jamais ajouté à une session, y apparaît donc aussi.
- **Rang à égalité (« objets favoris ») :** `topObjectRanks` calcule un rang « sportif » (1, 1, 3…)
  plutôt que la position dans la liste (1, 2, 3…) — deux objets à égalité sur le compteur affiché
  partagent le même rang, au lieu d'un ordre arbitraire entre eux qui suggérerait un sens.
- **`ObservedObject`** (`sessions.ts`, retour de `getObservedObjects`) garde maintenant de vrais
  compteurs (`observedCount`/`photographedCount`/`sketchedCount`), pas juste des booléens — nécessaire
  ici pour classer les objets favoris par nombre d'apparitions. `getObjectObservationStats`/
  `achievementStats.ts` (§2 Succès) ont été adaptés en conséquence (`count > 0` remplace les anciens
  booléens).
- **Lieux/setups :** déduplication par id d'observatoire sinon coordonnées GPS arrondies (même clé que
  `getVisitedPlacesCount`, voir Journal §2 enregistrement d'une session) ; un setup garde le nom qu'il
  avait au moment de la session (copie, voir `AddSession`), pas celui du store actuel.
- **Deux graphiques en barres** (« Sessions par mois », « Objets observés par mois ») : même
  composant réutilisable `BarChart` (§4), mois à égalité au maximum surlignés (`accent.main`) et
  listés dans la légende via `joinWithAnd` (`helpers/journal/statistics.ts`) — jointure localisée
  "a, b et c" écrite à la main, PAS `Intl.ListFormat` : absent de Hermes (le moteur JS de React
  Native), `new Intl.ListFormat(...)` y plante en prod (pas détecté par `tsc`) avec "undefined cannot
  be used as a constructor". Le second graphique compte les objets DISTINCTS vus dans le mois
  (`getObjectsPerMonth(sessions, objectsObserved, year)`, `session.observedObjects` quelle que soit
  la bascule cochée, PLUS les compteurs rapides dont un timestamp de l'année tombe dans ce mois —
  sinon un objet jamais ajouté à une session restait à 0 sur ce graphique malgré une vraie activité).
- **Radar « Par type d'objet » :** composant réutilisable `RadarChart` (§4), 6 axes fixes et toujours
  dans le même ordre (`CATEGORY_ORDER` dans `Statistics.tsx` : galaxie, amas, nébuleuse, étoile,
  système solaire, autre), catégorie absente de la période affichée à 0 — pour que la forme reste
  comparable d'une période à l'autre plutôt que de changer de nombre d'axes.
- **Traductions :** `tools/journal/statistics` (+ `tools/journal/sessions/add` réutilisé pour les
  libellés de catégorie — même clés que partout ailleurs dans l'app, voir `getCatalogObjectSubtitle`).

### Observatoires : ajout et modification (`AddNewObservatoryScreen` / `StepOne`)

- **Un seul écran pour les deux :** malgré son nom et `StepTwo.tsx` encore présent, le flux à deux étapes n'est pas actif (`currentFormStep` est commenté dans `AddNewObservatoryScreen.tsx`) — `StepOne.tsx` porte tout le formulaire (lieu, type, équipements, tags, notes, image). `StepTwo.tsx` ne sert plus qu'à fournir ses styles (`addNewObservatoryStepTwoStyles`, image picker) à `StepOne`.
- **Modification :** même principe que les formulaires de matériel (Gear) — `?id=` en query param (lu dans `AddNewObservatoryScreen.tsx` pour le titre, dans `StepOne.tsx` pour le reste). `StepOne` préremplit tous ses champs locaux par lazy `useState`, et initialise `newObservatory` (le `Context`) par un `useEffect` au montage, qui recentre aussi la carte (`animateToRegion`) — `initialRegion` de `MapView` n'agit qu'au tout premier rendu, insuffisant si le store se réhydrate après coup.
- **Enregistrement :** `id`/`createdAt`/`shared` sont conservés en modification (`updateObservatory`), régénérés en création (`addObservatory`). Retour à l'écran précédent (`router.back()`) en modification, vers la liste (`router.replace`) en création.
- **Bouton Modifier** (`ObservatoryDetails.tsx`) : pousse vers `/settings/observatories/addNewObservatory?id=...`. Il pointait vers la liste des observatoires avant correction.

### `WeatherRadarMap` (`src/components/weather/WeatherRadarMap/`)

Carte radar de l'outil Météo (`react-native-maps`, fournisseur Google). Elle a deux couches de tuiles
`UrlTile`, chargées directement depuis les fournisseurs : les précipitations, animées, et les nuages.
Une version plein écran est affichée dans une `Modal`.

- **Données :** `GET /v3/weather/radar` (`src/helpers/api/weather/radar.ts`, jeton Firebase en `Bearer`),
  lu via `WeatherDataContext`. Le type est dans `src/types/weather/Radar.ts`.
  - Précipitations : fournisseur **LibreWXR** (remplaçant compatible de l'API RainViewer v2). Une frame
    toutes les 10 min, triées chronologiquement : environ 2 h d'historique observé
    (`is_forecast: false`), puis environ 1 h de prévision (`is_forecast: true`). La prévision est
    expérimentale, sans garantie de service, et **peut être vide**.
  - Nuages : OpenWeatherMap, **vue instantanée uniquement**, ni historique ni prévision. Leur URL contient
    une clé en clair, ce qui est voulu : c'est la raison pour laquelle la route est protégée.
- **Règle :** ne suppose jamais un nombre fixe de frames. Seul `is_forecast` sépare l'observé de la prévision.
- **« Maintenant » :** c'est la dernière frame observée. La carte s'ouvre et revient en pause sur elle
  après chaque actualisation, et non sur la dernière frame de la liste, qui serait une prévision.
- **Piste de lecture :** un repère « maintenant », une zone prévision teintée, et la mention
  « Observé » ou « Prévision » sous l'heure. Ces éléments n'apparaissent que s'il y a des prévisions.
  Le bloc de l'heure a une largeur fixe dans ce cas, pour que la piste ne change pas de largeur
  pendant le glissé.
- **Nuages suspendus** (`cloudsSuspended`) : ils sont masqués pendant toute l'animation, et à l'arrêt sur
  une frame de prévision. Ils sont affichés seulement à l'arrêt sur une frame observée. Le bouton
  nuages garde le choix de l'utilisateur et apparaît grisé (style `suspended`).
- **Piège, l'opacité de `UrlTile` :** elle sert à masquer les nuages sans retélécharger les tuiles.
  react-native-maps l'implémente sur Android, mais **pas pour Google Maps sur iOS**
  (`AIRGoogleMapUrlTile`). Sur iOS, la couche est donc retirée, puis remontée.
- **Piège, `key` d'une `UrlTile` :** un changement de `urlTemplate` sur une `UrlTile` déjà affichée n'est
  pas toujours redessiné, à cause du cache natif. D'où le `key` égal à l'URL de la tuile.
- **Zoom maximal :** plafonné à 12 (`MAX_MAP_ZOOM_LEVEL`), sur la carte comme sur les tuiles.
- **Traductions :** `tools/weather`, en français seulement pour l'instant.

### `LockedFeatureCard` (`src/components/cards/LockedFeatureCard/`)

- **Rôle :** carte générique pour une fonctionnalité réservée aux comptes PRO (icône, titre,
  description, bouton d'action). Généralisée depuis le TODO laissé dans `SpaceWeatherScreen.tsx` à
  l'occasion de la section « Mes satellites » de l'écran Satellites — à réutiliser pour toute future
  zone verrouillée, plutôt que d'en refaire une par écran.
- **Condition d'affichage :** toujours testée côté appelant via `isProUser(authUser)`, jamais dans le
  composant lui-même.
- **CTA :** pousse vers `/tools/pro` (écran Astroshare PRO) dans `ProfileScreen`, `SatellitesScreen`
  et chaque carte verrouillée de `SpaceWeatherScreen` — voir §2 « Abonnement Astroshare PRO ».
- **`LockedFeatureScreen`** (`src/components/layout/LockedFeatureScreen/`, nouveau) : normalise le
  bloc « écran entier verrouillé » (`ScreenHeader` + `LockedFeatureCard`, même CTA) pour les écrans
  qui gatent la totalité de leur contenu plutôt qu'une seule carte — `LightPollutionMapScreen`,
  `EclipsesScreen`, `ConjunctionsScreen`. Pour gater une seule carte au sein d'un écran qui reste par
  ailleurs accessible (ex: « Mes satellites », les 4 cartes PRO de Météo spatiale), utiliser
  `LockedFeatureCard` directement, pas ce composant.

### `SatelliteGroundTrackMap` (`src/components/charts/SatelliteGroundTrackMap/`)

- **Rôle :** carte du monde en pointillés (continents en `<Pattern>` de points SVG, projection
  équirectangulaire), avec la trace au sol d'un satellite (passé en trait blanc pointillé, futur en
  trait jaune plein), la position de l'observateur et la position courante du satellite.
- **Antiméridien :** la trace est coupée en plusieurs `<Path>` dès qu'un saut de longitude dépasse
  180° entre deux points consécutifs, pour éviter un trait horizontal parasite traversant toute la
  carte.
- **Données terrestres :** `src/helpers/satellites/worldLandPath.ts`, généré une fois depuis Natural
  Earth 1:110m (domaine public) — voir le commentaire du fichier pour régénérer si besoin.

### `PassArcChart` (`src/components/charts/PassArcChart/`)

- **Rôle :** arc d'élévation d'un passage de satellite (début → pic → fin), dessiné avec deux courbes
  de Bézier quadratiques se rejoignant exactement au point de pic connu — pas de bibliothèque de
  lissage, dans le même esprit que `AltitudeChart`/`CircularGauge` (mesure de largeur par `onLayout`,
  `Svg`/`Path`/`SvgText` à la main).

---

## 5. Rendu 3D de la Lune : `MoonPhase`

Fichier : `src/components/rendering/MoonPhase/MoonPhase.tsx`. Calculs : `src/helpers/astrometry/moon/orientation.ts`.

### 5.1 Rôle et utilisation

Rendu 3D local de la Lune pour une date, sans appel réseau. Il remplace les images que servait
l'ancienne API Astroshare (endpoint `/moon/illustration`, voir l'historique git avant le commit
`01b5fb5`). Ces images venaient très probablement de la NASA (« Moon Phase and Libration », SVS /
Dial-A-Moon) : PNG 730×730, nord céleste en haut. Ce sont elles qui ont servi de référence visuelle.

```tsx
<MoonPhase date={new Date()} size={150} />                                    // nord céleste en haut
<MoonPhase date={new Date()} size={150} observer={{ latitude, longitude }} /> // vue du ciel de l'observateur, à l'instant
<MoonPhase date={phaseDate} size={64} observer={obs} skyOrientationTime="meridian" />
```

| Prop | Rôle |
|---|---|
| `date` | Instant représenté (libration, phase, orientation) |
| `size` | Côté du carré en points (défaut 100) |
| `style` | Style du conteneur |
| `observer?` | `GeographicCoordinate` (`@observerly/astrometry`). Si présent, l'image pivote pour mettre le zénith en haut (Lune retournée vue de l'hémisphère Sud). Sinon : nord céleste en haut |
| `skyOrientationTime?` | `"instant"` (défaut) : orientation à `date`, le disque tourne au fil de la nuit. `"meridian"` : orientation au passage au méridien, pour une vue qui représente un jour ou une phase sans heure d'observation précise |

Appels actuels :

| Endroit | Réglage |
|---|---|
| `TonightView` (grande lune) | `observer` + `"instant"` |
| `TonightView` (4 prochaines phases) | `observer` + `"meridian"` |
| `DayDetailModal` | `observer` + `"meridian"` |
| `DayCell` (grille du mois) | **Pas** de 3D : une instance par cellule ouvrirait jusqu'à 42 contextes GL. Il utilise le badge et `MoonPhaseIcon` (SVG 2D) |

**Coût :** chaque instance crée **son propre contexte GL**. Textures envoyées à la carte graphique,
shaders compilés : rien n'est partagé entre instances. Le coût est donc proportionnel au nombre
d'instances. Cinq instances simultanées (`TonightView`) donnent des performances jugées suffisantes
par l'utilisateur. N'en ajoute pas davantage sur un même écran sans en mesurer l'effet.

### 5.2 Déroulé du rendu

1. **Mise en page :** le `GLView` n'est monté qu'après le premier `onLayout` (`isLaidOut`). Monté trop tôt dans un parent flex en cours de calcul, il garderait une taille transitoire pour toujours.
2. **Préchargement :** `loadMoonTextures()` est lancé dès le montage du composant. La promesse est mise en cache au niveau du module et partagée entre instances.
3. **`onContextCreate`** :
   - neutralise les appels `gl.pixelStorei` non gérés (§5.3) ;
   - attend les textures, puis met `colorSpace = SRGBColorSpace` sur la texture de couleur, qu'expo-three ne règle pas lui-même ;
   - crée le `Renderer` d'expo-three (`pixelRatio: PixelRatio.get()`) et une caméra **orthographique** (`CAMERA_FRAME_HALF_SIZE = 1.15`, le disque occupe environ 87 % du cadre) placée en +Z ;
   - ajoute une `AmbientLight` à 0,06 et une `DirectionalLight` à `LIGHT_INTENSITY` (5) ;
   - crée une sphère de 64×64 segments avec `createMoonMaterial` (Lambert, éclairage Lommel-Seeliger, §5.5) ;
   - appelle `applyOrientation(sphere, light, camera, inputs)` (§5.4) ;
   - dessine **une seule image** (`renderer.render` + `gl.endFrameEXP()`). Pas de boucle `requestAnimationFrame` : la scène est statique, et une boucle à 60 images par seconde par instance saturait le thread JS.
4. **Mises à jour :** un effet sur `[date, observer?.latitude, observer?.longitude, skyOrientationTime]` réapplique `applyOrientation`, puis redessine via `renderFrameRef`. Toute nouvelle modification de la scène doit se terminer par un appel à `renderFrameRef.current?.()`, sinon rien ne s'affiche.
5. **Valeurs à jour :** `onContextCreate` est asynchrone. Il lit donc les props les plus récentes dans `orientationInputsRef`, pas dans sa closure.

### 5.3 Pièges spécifiques à expo-gl, expo-three et three

- **Patch three** (`patches/three+0.185.1.patch`, appliqué par `postinstall: patch-package`) :
  - Il désactive le contrôle « WebGL 1 is not supported since r163 ». Le contexte expo-gl hérite d'une classe de base de type WebGL 1 même quand il est compatible WebGL 2, donc ce contrôle se déclenche à tort.
  - Il protège `onFirstUse` de `WebGLProgram` (`&& program`).
  - Le patch modifie `build/three.cjs` (le fichier réellement chargé par Metro, §1) et `src/`, pas `three.module.js`. À chaque montée de version de three, il faut régénérer ce patch.
- **Log `EXGL: gl.pixelStorei() doesn't support this parameter yet!`** : expo-gl ne gère que `UNPACK_FLIP_Y_WEBGL` et `UNPACK_ALIGNMENT`, et affiche ce message pour tous les autres paramètres que three envoie. C'est un `console.log` natif, que LogBox ne peut pas filtrer.
  - **Correction :** `filterUnsupportedPixelStorei` pose une fonction enveloppe sur l'instance `gl`.
  - **À respecter :** la méthode d'origine doit être appelée **avec `gl` en `this`** (`pixelStorei.call(gl, …)`), car le natif retrouve son contexte via `this`. C'est le même procédé que les enveloppes de log d'expo-gl (`GLUtils`).
- **Textures avec expo-three :** `TextureLoader` (expo-three) produit une « data texture » qui contient `{ localUri, width, height }`. L'image JPEG est décodée nativement lors de l'envoi à la carte graphique, **une fois par contexte GL**. Le résoudre via `Asset.fromModule(…).downloadAsync()` puis l'URI locale est plus fiable que de laisser expo-three résoudre le `require()` (voir `loadTexture`).
- **Pas de `@react-three/fiber` :** sa version native plantait à l'import avec React 19. La scène est gérée à la main.
- **`MeshLambertMaterial` plutôt que `MeshStandardMaterial` :** il compile beaucoup plus vite, et chaque instance recompile. Il gère la carte de normales depuis r151.
- **Patch expo-gl** (`patches/expo-gl+57.0.2.patch`, appliqué par `postinstall: patch-package`) : course
  native/JS connue de la lib — le contexte natif n'est pas toujours encore enregistré dans
  `global.__EXGLContexts` au moment où l'évènement `onSurfaceCreate` arrive côté JS (surtout lors
  d'un remount rapide de la `GLView`, ex: un changement de `key` — voir le Planétarium 3D en §2, dont
  le retour de focus force justement ce genre de remount), ce qui plantait `GLUtils.configureLogging`
  (`gl.__expoSetLogging = ...` sur un `gl` `undefined`) avec un `TypeError` répété à chaque fois que
  la course se produisait. Le patch fait simplement un retour anticipé si `gl` est manquant ; côté
  app, `ExploreScreen.onContextCreate` détecte ce cas et relance la création (`setGlKey`) plutôt que
  de laisser planter `buildScene` plus loin sur un `gl` manquant. Comme pour `three`, à régénérer à
  chaque montée de version d'`expo-gl`.

### 5.4 Géométrie et orientation (`applyOrientation`)

Repère de la caméra : x vers la droite (ouest du ciel), y vers le haut (nord céleste), z vers l'observateur.

- **Placement de la texture :** `SphereGeometry` place le milieu de la texture (u = 0,5, longitude sélénographique 0) sur l'axe +X. `TEXTURE_ROTATION_Y = -π/2` l'amène face à la caméra. Résultat : l'est sélénographique (côté Mare Crisium) est à droite de l'écran, le nord en haut. La rangée du haut de l'image correspond au pôle Nord (`flipY` par défaut).
- **Rotation de la sphère :** `sphere.rotation.set(b, TEXTURE_ROTATION_Y − l, P, "ZXY")`. L'ordre d'Euler `"ZXY"` donne la matrice Rz·Rx·Ry, qui applique donc d'abord Y (libration en longitude l, signe moins car un point à l'est est à droite), puis X (libration en latitude b), puis Z (inclinaison de l'axe P, comptée vers l'est, donc vers la gauche).
- **Direction de la lumière :** avec i l'angle de phase et χ l'angle de position du bord éclairé, la lumière vaut `(−sin χ·sin i, cos χ·sin i, cos i)`. Le `−sin χ` vient du fait que l'est est à gauche.
- **Rotation dans le ciel :** si `observer` est fourni, `camera.rotation.z = q`, avec q l'angle parallactique. Faire pivoter la caméra de q fait tourner l'image de −q, et le zénith arrive en haut. La Lune et sa lumière tournent ensemble.
- **Caméra orthographique, pas perspective :** une caméra perspective à d rayons ne montre qu'une calotte de `arccos(1/d)` degrés autour du centre. À d = 3, c'était 70,5°, et toute la bande du bord, où la libration se voit, était coupée. Depuis la Terre (environ 60 rayons lunaires), on voit la demi-sphère presque entière : l'orthographique est la bonne approximation.

### 5.5 Éclairage (`createMoonMaterial`)

- **Modèle :** le régolithe lunaire n'est pas lambertien. On applique **Lommel-Seeliger**, `2·cos(i) / (cos(i) + cos(e))`. Le disque reste uniforme à la pleine lune, sans bord assombri, et la ligne jour/nuit est nette, comme sur les images de la NASA.
- **Implémentation :** `onBeforeCompile` remplace la seule ligne `vec3 irradiance = dotNL * directLight.color;` de `ShaderChunk.lights_lambert_pars_fragment`. Si une version de three change ce morceau de shader, un garde-fou conserve l'éclairage de Lambert et affiche un avertissement en `__DEV__`.
- **`LIGHT_INTENSITY = 5` :** c'est la valeur qui donne la même luminosité moyenne que les images de la NASA à la pleine lune, sans saturation. À 6, le bord devenait blanc.

### 5.6 Calculs astronomiques (`orientation.ts`)

Tous les angles sont en degrés. Méthodes de Meeus, *Astronomical Algorithms* (chapitres 47, 48 et 53).

| Fonction | Résultat | Vérification |
|---|---|---|
| `getLunarLibration(date)` | Libration optique géocentrique `{ longitude, latitude }` (l > 0 : vers l'est ; b > 0 : vers le nord) | Meeus 53.a : l = −1,02° / b = +4,22° pour −1,21° / +4,19° attendus. Sur 2026 : l de −8,4° à +7,0°, b ±6,7° |
| `getLunarAxisPositionAngle(date, b?)` | Angle de position P de l'axe (environ ±25°, compté du nord vers l'est) | Meeus 53.a : 15,12° pour 15,08°. Sur 2026 : ±22,3° |
| `getLunarBrightLimbPositionAngle(date)` | Angle χ du milieu du bord éclairé (0–360°, 270° = ouest, à droite) | Meeus 48.a : 285,07° pour 285,0° |
| `getLunarSkyRotation(date, observer, time)` | Angle parallactique q (`"instant"`), ou 0 / 180° au méridien (`"meridian"` : 0 si la déclinaison est inférieure à la latitude) | Signe : −35° quand la Lune est à l'est, 0 au méridien, +35° à l'ouest, 180° dans l'hémisphère Sud |
| `getLunarOrientation(date)` | `{ libration, axisPositionAngle, brightLimbPositionAngle, phaseAngle }` | — |

Précision : environ 0,2 à 0,5°, limitée par la longitude de la Lune que donne la bibliothèque (environ 0,2° d'écart avec Meeus). C'est invisible aux tailles affichées.

**Pièges de `@observerly/astrometry` :**
- **`getLunarArgumentOfLatitude` :** **ne pas l'utiliser pour la libration.** Malgré son nom, c'est le F des calculs de phases et d'éclipses (Meeus, chapitre 49), arrondi à la lunaison la plus proche. Le F instantané est calculé dans `getMeanLunarArgumentOfLatitude` (Meeus, éq. 47.5).
- **`getObliquityOfTheEcliptic` :** il renvoie l'obliquité **moyenne**. Ajoute `getNutation().Δε` pour l'obliquité vraie.
- **`getParallacticAngle(date, observer, target)` :** il renvoie l'angle de position du zénith, avec la convention ci-dessus (vérifiée).
- **Fonctions de la bibliothèque à jour :** les coordonnées équatoriales de la Lune et du Soleil, l'angle de phase et la nutation correspondent aux exemples de Meeus.

### 5.7 Textures

- **Utilisées :** `assets/images/textures/1k_moon.jpg` (169 Ko) et `1k_moon_normal.jpg` (291 Ko), en 1024×512 et JPEG standard (non progressif). Même la lune de 150 points n'occupe qu'environ 450 pixels réels et ne montre que la moitié de la texture.
- **Sources haute résolution :** `2k_moon.jpg` et `2k_moon_normal.jpg` (2048×1024, 1 Mo et 5 Mo) ne sont plus chargées par l'app, mais **ne doivent pas être supprimées** : elles serviront à la future carte lunaire (§6). Les versions 1K en ont été tirées avec PIL (LANCZOS, qualité 88 pour la couleur, 92 pour la carte de normales).

### 5.8 Vérifier sans appareil

On ne peut pas lancer l'app depuis un agent. Méthodes utilisées jusqu'ici :

- **Typecheck :** `npx tsc --noEmit -p .`
- **Calculs dans Node :** le Node local n'a pas le support TypeScript intégré. Transpile le fichier avec le compilateur du projet, en redirigeant l'import de la bibliothèque vers son build :

  ```js
  const ts = require("typescript");
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
    .replace('"@observerly/astrometry"', `"${process.cwd()}/node_modules/@observerly/astrometry/dist/index.js"`);
  ```

  Écris le résultat en `.mjs` dans un dossier temporaire, puis compare aux valeurs du tableau du §5.6.
- **Contrôle visuel :** un petit moteur de rendu Python (PIL, numpy non installé) qui reproduit la géométrie. Placement de `SphereGeometry` : `x = −cos φ · sin θ`, `y = cos θ`, `z = sin φ · sin θ`, avec u = φ/2π et la rangée de l'image = θ/π. Rotations `ZXY` inversées pour retrouver le point de la texture, caméra orthographique, lumière et éclairage ci-dessus. Compare avec des images Dial-A-Moon de la NASA aux mêmes dates.
- **Dates utiles :** plus de pôle Nord visible le 10/11/2026 (b ≈ +6,7°). Presque pleine lune le 24/11/2026 (idéal pour juger libration et inclinaison). Mare Crisium collée au bord le 18/12/2026 (l ≈ −8,3°), ou décollée le 29/12/2026 (l ≈ +6,8°).
- **Côté utilisateur :** après relance de l'app, le rendu a été jugé proche de Dial-A-Moon (orientation, libration, ligne jour/nuit).

### 5.9 Limites actuelles

- **Pas de lumière cendrée :** la partie non éclairée reste noire, alors que la NASA l'éclaire faiblement.
- **Pas de libration diurne** (environ ±1°, dépend du lieu d'observation).
- **Libration physique négligée** (±0,04°).
- **Pas de parallaxe pour la rotation du ciel :** calcul géocentrique, moins de 1° d'écart.
- **Pas de rotation continue de la sphère :** elle désynchroniserait la texture de l'éclairage calculé.

---

## 6. Évolutions envisagées

- **Carte lunaire 3D interactive** (prévue, à rediscuter avec l'utilisateur avant de commencer) :
  - Elle demande des textures haute résolution : garder les `2k_*`, et prévoir probablement plus, par exemple le *CGI Moon Kit* de la NASA, issu de LRO, disponible en très haute résolution.
  - Ce sera un composant distinct de `MoonPhase` (zoom, rotation, caméra perspective possible).
  - Il pourra réutiliser `orientation.ts`.
- **Lumière cendrée** sur la partie sombre, pour se rapprocher de Dial-A-Moon.
- **Libration diurne**, à partir de `observer`.
- **Images fixes pour les 4 petites phases de `TonightView`** (5 contextes GL ramenés à 1) : jugé inutile pour l'instant, les performances suffisent.
- **`SelectInput` :** un message « aucun résultat » dans le panneau de recherche, qui demande une prop de texte traduit.
- **Fond de modale :** le fond assombri de `SelectInput` et de `DayDetailModal` monte avec le panneau (`animationType="slide"`). Un fondu séparé serait plus soigné.
- **Modifier une session :** `AddSession` en mode modification (`?id=`, comme les formulaires de matériel), puis un bouton Modifier dans `SessionDetails`.
- **Confirmation avant suppression** d'une session ou d'un matériel : aujourd'hui, la suppression est immédiate.
- **Planétarium — rendu 3D texturé des planètes** (phase 8 du plan, voir §2 "Planétarium 3D") :
  sphère + texture + inclinaison axiale + rotation réelle, conditionné à la fourniture des textures des
  7 planètes par l'utilisateur (en attente). Les éléments de rotation (inclinaison axiale, période
  sidérale, méridien central à une époque de référence) n'existent pas dans `@observerly/astrometry`
  (seulement les éléments orbitaux) : à coder en dur (valeurs IAU standard).
- **Planétarium — mode "suivre" un objet en continu** (la caméra reste centrée sur l'objet sélectionné
  pendant que l'horloge avance) : seul un vol de caméra ponctuel (`animateTo`) existe pour l'instant.
- **Planétarium — horloge de simulation simplifiée** : pas +/- heure/jour, retour à "maintenant" ; pas
  de curseur de défilement secondes→années ni de recherche "zone" (comparer à `main`, qui a les deux).
- **Gestion d'un abonnement Stripe (web) dans l'app :** `ProfileScreen` n'a d'action de gestion
  (annulation) que pour les abonnements `metadata.source === "revenuecat"`. Le portail
  `SubscriptionManagement`/`SubscriptionDetails` de la branche `main` (annulation/réactivation
  Stripe, historique des paiements, changement de moyen de paiement) n'a pas été porté — voir §2
  « Abonnement Astroshare PRO ».
- **Lien « Conditions » sur l'écran Astroshare PRO :** pas encore d'URL réelle de CGU/politique de
  confidentialité dans le code pour le pointer.
- **Diagramme périgée/apogée illustré :** la fiche satellite affiche aujourd'hui ces deux valeurs en
  tuiles chiffrées + une phrase d'écart, pas l'ellipse schématique de la maquette.
- **États d'éclipse d'un passage** (« entre dans l'ombre », etc., visibles sur la maquette) : pas dans
  la réponse documentée de `/v3/satellite/passes`, remplacés par le champ réel `quality`
  (excellent/visible/faible) plutôt que fabriqués.
- **Transits de satellites : recherche « zone » et autres satellites.** Soleil/Lune/les deux et
  ISS/Tiangong couverts (voir §2) — un autre satellite quelconque (Hubble, Starlink...) suivrait le
  même principe (`TRANSIT_SATELLITES` à compléter, `scanBodyTransits` déjà générique). Recherche par
  lieu différent de la position courante déjà possible (sélection sur la carte), mais pas de requête
  « transits visibles depuis une zone » façon transit-finder.com (une seule position à la fois).
- **Conjonctions : altitude minimale fixe (10°), pas réglable** — seul le seuil de séparation
  angulaire l'est, comme demandé. À revoir si besoin d'un réglage plus fin.
- **Liaison session anonyme → compte réel** (`linkWithCredential`) à l'inscription/connexion, pour
  qu'un utilisateur ayant déjà utilisé l'app sans compte garde ses données au moment de créer un
  compte — pas demandé pour l'instant (voir §2 « Authentification »).
- **Éclipses : diagramme de trajectoire animé/comparatif** (`astronomia`, déjà ajoutée en dépendance
  mais pas encore utilisée, voir §2) — simulation continue de la position topocentrique Soleil/Lune
  (ou comparaison entre plusieurs villes), distincte des diagrammes statiques actuels
  (`MoonPathDiagram`/`MoonShadowDiagram`, qui n'en ont pas besoin). Relief/horizon et export PDF :
  explicitement abandonnés (voir §2), ne pas les remettre sur la liste sans que l'utilisateur le
  redemande.
- **Éclipses : bouton secondaire de la fiche détail** (bookmark solaire, calendrier+ lunaire) — ajout
  au calendrier natif (nécessite `expo-calendar`, nouvelle dépendance native → reconstruction du dev
  client) et/ou lieu favori (nécessite un petit store de lieux favoris, pas encore défini dans ce
  projet). Resté façade pour l'instant (voir §2 Éclipses), l'utilisateur a choisi de ne traiter que
  les rappels « M'alerter » dans un premier temps.

---

## 7. Problèmes connus, non corrigés

| Fichier | Problème |
|---|---|
| `src/screens/Settings/Observatories/AddNewObservatory/StepOne/StepOne.tsx` | `t("stepOne.lightPollution.noSource")` : la clé existe sous `stepOne.noSource` |
| `src/screens/Settings/Observatories/ObservatoryDetails/ObservatoryDetails.tsx` | `t('common.errors.unknown')` : la clé n'existe nulle part |
| `src/helpers/observatories/observatories.ts` | Libellés traduits à l'import, donc figés dans la langue du démarrage (§3) |
| `src/types/observatory.ts` | `ObservatoryEquipment` (`wifi`, `toilet`, `bedding`) ne correspond pas aux `id` de `observatoriesEquipments` (`internet`, `bathroom`, `kitchen`). Les données enregistrées utilisent les `id` de la liste |
| Formulaires d'ajout de matériel (`src/screens/Tools/Journal/Gear/**/Add*`), sauf `AddMount` et `AddSetup` | Le bouton `Button` d'enregistrement est `disabled` quand un champ requis manque, sans aucun message : rien ne se passe au clic, sans explication. `AddSetup` affiche une erreur sur le champ nom à la place de `disabled` (voir §4 `Button`) ; les autres formulaires de matériel ne le sont pas encore |
| `src/i18n/locales/{en,it}/tools/journal/gear/setups/details.json` | `pieceCount_one`/`pieceCount_other` contiennent encore `{{count}}`, alors que `SetupDetails` les appelle sans `count` (le nombre est affiché à part, comme dans le fichier `fr`) : « {{count}} pieces of gear » s'affiche tel quel en anglais et en italien |
| `src/components/cards/ObjectCardLite/ObjectCardLite.tsx` | Libellé d'accessibilité du bouton de suppression écrit en dur en français (« Retirer de la liste ») |
| `src/i18n/locales/{en,it}/common.json` | Le bloc `lightPollution` (`indicators`, `indicatorDescriptions`, `sqm.numeric`, `limitingMagnitude`) n'existe que dans `fr` : en/it retombent silencieusement sur le français pour tout texte lié à l'échelle de Bortle (`ObservatoryDetails`, `StepTwo`, `LightPollutionMapScreen`) |
| `src/i18n/locales/{en,it}/auth/profile.json` | `screen.title`/`infos.role` complétés (en/it), mais lacunes encore importantes au-delà : `it` n'a toujours que `screen`/`recap.sessions`/`infos.role`/`infos.subscription`, `en` n'a pas `observations.*` — ProfileScreen retombe silencieusement sur le français pour tout le reste en `en`/`it` |
| `src/components/overlays/Toast/Toast.tsx` | Composant non terminé (texte en dur « Je suis un toast »), jamais monté ni câblé à un déclencheur nulle part dans l'app — tout retour utilisateur passe pour l'instant par `Alert.alert` natif |

Quand l'un de ces problèmes est corrigé, retire sa ligne et note la correction au journal (§8).

---

## 8. Journal des changements

Changements réalisés par des agents, approuvés et commités par l'utilisateur. Ajoute chaque nouvelle
entrée **en haut** de la liste, en une à trois lignes.

Format : `- **AAAA-MM-JJ** — commit court — ce qui a changé et pourquoi, en termes de comportement —
sections de ce document mises à jour.` Si l'entrée est commitée en même temps que le changement, un
commit ne pouvant pas contenir son propre identifiant, écris « même commit » : il se retrouve avec
`git log -- docs/agents-reference.md`.

Le détail technique reste dans les sections concernées et dans le message de commit : le journal sert
à retrouver *quand* et *où* quelque chose a changé.

- **2026-12-21** — même commit — Visionneuse 3D : modèle Hubble (URL NASA, plus un placeholder) ;
  clé `voyager-1` renommée en `voyager` dans les 3 langues (`id` du modèle l'utilisait déjà),
  description mise à jour pour les deux sondes Voyager plutôt que la seule Voyager 1 — pas de
  section dédiée à cet outil dans ce document.
- **2026-12-21** — même commit — Ressources : nouvel encadré `::: suggestion` (icône Lucide +
  route expo-router facultatives) rendu avec la `SuggestionCard` existante ; sa `description`
  devient optionnelle — §2 Ressources.
- **2026-12-21** — même commit — Widgets de l'accueil : nouvelle grille mixte (4 tailles,
  bin-packing) de petits widgets dérivés des outils existants (score d'observabilité, lune, viseur
  polaire, météo, Kp, satellites, lancements, APOD, horloges), activables/désactivables/retaillables/
  réordonnables (glisser-déposer) depuis un nouvel écran de réglages ; `MiniPolarScopeReticle` dédié
  au format widget (révèle que nord et sud utilisent deux formules différentes pour la même donnée,
  voir §2 Pièges) — §2 Widgets de l'accueil, Pièges (gesture-handler déjà installé, `ScrollView`
  `contentContainerStyle` avec `flex:1`, `ImageSourcePropType`/`number`), Arborescence.
- **2026-12-21** — même commit — Accueil : « À voir ce soir » affiche enfin de vraies suggestions
  (`getTonightPicks`, restreint aux galaxies/nébuleuses/amas) au lieu d'un encart vide — §2 Accueil.

Le journal commence avec le commit `8527e2f`. Les changements antérieurs, comme la restructuration
i18n, `SelectInput` ou `ImageHeaderScrollView`, sont décrits dans les sections ci-dessus mais n'ont pas
d'entrée datée.

- **2026-12-20** — `02f51774` — Ressources traduites : chaque appel `/resources` envoie
  `?lang=<langue app>`, l'API choisit la version servie et renvoie `language` (jamais calculé côté
  app, absent sur une API pas encore à jour → traité comme `'fr'` à un seul endroit) ; langue dans la
  clé de cache react-query (recharge auto au changement de langue) ; bandeau « pas encore traduite »
  sur `ResourceDetailScreen` ; la sync hors ligne se redéclenche aussi sur un changement de langue à
  révision égale — §2 Ressources (Traductions).
- **2026-12-20** — `38233aa4` — Image markdown (`::: image`) pleine largeur dans sa carte (coins
  arrondis en haut seulement), légende avec son propre padding, toujours alignée à gauche quel que
  soit l'alignement du bloc — §2 Ressources.
- **2026-12-20** — `ca63a5af` — Ressources : nouvelle fonctionnalité complète (catégories, détail
  d'une ressource, rendu markdown-it maison avec encadrés `bref`/`essai`/`image`/`espace` et tableaux
  sans en-tête, téléchargement hors ligne, écran d'accueil à la une/catégories/récemment ajoutées,
  hero partagé `HeroImageOverlay`) — §2 Ressources, Pièges (SVG qui ne suit pas une hauteur dérivée
  du contenu, `position: absolute` doublé dans une `SafeAreaView`).
- **2026-12-19** — même commit — Verrouillage PRO : Météo de l'espace (indice Kp, champ magnétique,
  vent solaire, évènements récents verrouillés par carte ; échelles NOAA et prévision d'aurores
  restent gratuites), Éclipses et Conjonctions (écran entier, nouveau composant `LockedFeatureScreen`
  réutilisé aussi par la carte de pollution lumineuse) ; `tools.ts`/`tools/pro.json` corrigés pour
  Conjonctions (accès total plutôt que « Planètes » en gratuit, qui contredisait la demande) — §2
  Météo spatiale, Conjonctions, Carte de pollution lumineuse, §4 `LockedFeatureCard`.
- **2026-12-19** — même commit — Éclipses : les boutons « M'alerter » programment un rappel local au
  moment du maximum (même principe que le rappel APOD) ; `InfoTooltip` gagne un lien optionnel vers
  une entrée du glossaire (`glossaryTermId`), câblé sur le vent solaire ; `GlossaryScreen` s'ouvre
  maintenant directement sur un terme via `?term=<id>` — §2 Éclipses, Glossaire, §4 `InfoTooltip`.
- **2026-12-19** — même commit — Nettoyage de TODOs : simulateur de champ branché aux photos réelles
  du catalogue quand disponibles, recherche insensible aux accents (`ToolsScreen`), zoom sur l'image
  APOD, avertissement « date estimée » sur les fenêtres de lancement imprécises, réinitialisation de
  mot de passe enfin fonctionnelle (`AuthContext.resetPassword`), bouton de debug des Réglages limité
  à `__DEV__`, écran mort `SetNewPasswordScreen` supprimé (jamais routé, sans équivalent sur `main`),
  condition PRO inversée corrigée sur « Mes satellites » — §2 Simulateur de champ, Authentification,
  Suivi de satellites.
- **2026-12-19** — même commit — Suivi de satellites : illustrations réelles (ISS, CSS/Tiangong) sur
  les cartes station ; `satelliteIllustrations` typé `Record<number, ImageSourcePropType>` (un
  littéral à clés fixes n'a pas de signature d'index) — §2 Suivi de satellites.
- **2026-12-18** — même commit — Notifications push : enregistrement de l'appareil par channel
  (`POST`/`DELETE /push/devices`, `GET /push/channels`), `usePushNotifications`, écran Réglages
  `NotificationsScreen` (un interrupteur par channel), activation automatique de tous les channels
  (avec demande de permission OS) au tout premier démarrage de l'app ; rappels locaux câblés sur
  `LaunchDetailsScreen` (choix unique parmi 24h/1h/10min) et `FutureApodScreen` (rappel à l'heure de
  publication) — §2 Notifications push, §2 Pièges (double préfixe `/v3/`).
- **2026-12-17** — même commit — Profil utilisateur : écran `EditProfileScreen` (route `/profile/edit`,
  parité avec `PersonnalInfosScreen` de `main`) pour changer l'image de profil, le prénom/nom, le nom
  d'utilisateur, la bio et la date de naissance (nouveau composant `DateField`) ; `AuthContext` gagne
  `updateUserProfile` (PATCH `/auth/profile/update` + `refreshAuthUser`) ; `getUserProfilePicture`
  répond maintenant le placeholder par défaut au lieu de `undefined` sans image choisie — §2 Profil
  utilisateur, §4 `DateField`.
- **2026-12-17** — même commit — `ScrollHeader` (renommé depuis `ImageHeaderScrollView`) : accepte
  un fond uni (`backgroundColor`) en plus d'une photo (répercuté côté `ScreenHeader` : `heroColor` à
  côté de `image`), nouveau prop `disableFade` (coupure nette sans les effets de bord de
  `roundedBottom`), et sans aucun hero (ni image ni couleur) la barre pleine prend désormais la hauteur
  exacte de la barre compacte (plus `HERO_HEADER_HEIGHT` fixe) — §4 `ScrollHeader`/`ScreenHeader`.
- **2026-12-17** — même commit — Authentification : `loginUser` envoie enfin `{ email, password }` en
  corps de requête à `/auth/login` et vérifie la réponse avant `setAuthUser` (corrige une redirection
  silencieuse vers l'accueil sur identifiants invalides) ; `firebaseConfig.ts` ne traite plus que
  `auth/already-initialized` comme bénin dans le `catch` d'`initializeAuth` (toute autre erreur
  loggée, au lieu de retomber en silence sur une persistance mémoire uniquement) ; `getUserRole`
  préfixe ses clés par le namespace `common:` (3 langues complétées) ; `ProfileScreen` protège l'accès
  à `authUser.createdAt`/`updatedAt`, absents pour certains comptes — §2 Authentification, Profil
  utilisateur.
- **2026-12-17** — même commit — Tableau « Gratuit ou PRO » (`src/helpers/tools/proComparisonTable.ts`,
  `tools/pro:comparison.access`) : texte libre par outil (ex: « ISS/CSS » → « Illimité ») au lieu d'être
  dérivé du niveau d'accès générique — §2 Abonnement Astroshare PRO.
- **2026-12-07** — `14864dbc` — Écran Astroshare PRO (`src/screens/Tools/Pro/ProScreen.tsx`, route
  `/tools/pro`) : badge/titre/offres RevenueCat, « Inclus dans PRO », tableau « Gratuit ou PRO »
  piloté par `src/helpers/tools/proComparisonTable.ts` + `toolsList`, FAQ ; `LockedFeatureCard` de
  `ProfileScreen`/`LightPollutionMapScreen`/`SatellitesScreen` et bouton d'annulation de
  `ProfileScreen` câblés en conséquence — §2 « Abonnement Astroshare PRO », §4 `LockedFeatureCard`,
  §6, §7.
- **2026-12-07** — `777939e8` — Intégration de RevenueCat (`react-native-purchases`, nouvelle
  dépendance native) : `src/helpers/revenuecat/` (configure/login/logout/offerings/achat/
  restauration/réglages du store), câblé dans `app/_layout.tsx` et `AuthContext`
  (`loginRevenueCat`/`logoutRevenueCat`/`refreshAuthUser`, nouveau) — §1 Stack, §2 Authentification.
- **2026-12-07** — `ba4040c8` — `LockedFeatureCard` passe à une image de fond assombrie (`m42.jpg`)
  plutôt qu'une carte jaune plate ; quelques espacements resserrés (`globalStyles`, écran Journal) —
  §4 `LockedFeatureCard`.
- **2026-12-07** — `678993a7` — Authentification : `loginUser`/`registerUser` repropagent leur erreur
  au lieu de l'avaler (mauvais mot de passe → redirection silencieuse vers l'accueil, corrigée) ;
  `LoginScreen`/`RegisterScreen` affichent un message mappé (`getAuthErrorKey`/`getRegisterErrorKey`,
  nouveau fichier `src/helpers/auth/authErrors.ts`) ; `RegisterScreen`, jusqu'ici non câblé, appelle
  maintenant réellement `registerUser` — §2 Authentification.
- **2026-12-07** — `d4f346a0` — Accueil : titre du `ScreenHeader` dynamique selon le score
  d'observabilité et le jour/nuit, avec repli personnalisé/générique (`src/helpers/home/greeting.ts`,
  nouveau) — §2 Accueil (nouvelle sous-section).
- **2026-12-07** — `19f46ff6` — `InputWithIcon` : bouton croix pour vider le champ quand il n'est pas
  vide — §4 `InputWithIcon`.
- **2026-12-07** — `54cffb26` — Recherche : `TonightPickCard` redessinée (`CatalogObjectIcon`) +
  indicateur de chargement pendant le calcul des picks du soir ; virgule finale invalide corrigée dans
  `search.json` (fr).
- **2026-12-07** — `7020bc56` — `BarChart` : piste des barres et rangée de libellés séparées en deux
  vues (une barre proche du maximum débordait par-dessus le titre) — §4 `BarChart`/`RadarChart`.
- **2026-12-07** — `50664490` — Journal : Statistiques — classement « objets favoris » et radar « par
  type d'objet » basés sur les données globales/correctement scopées par année (plus seulement les
  objets des sessions), rang à égalité pour les objets ex æquo, écran regroupé en sections « Vos
  sessions »/« Objets du ciel », namespace i18n restructuré en conséquence (+ virgules finales
  invalides corrigées en fr, traductions en/it mises à jour) — §2 Statistiques détaillées.
- **2026-12-07** — `dec3c448` — Suivi personnel d'un objet : « objet le plus observé » cumule
  maintenant les trois compteurs (plus seulement « observé à l'oculaire ») ; chaque compteur rapide
  gagne un tableau de timestamps individuels, utilisés par `getObservedObjects(..., year)` pour scoper
  un objet non ajouté en session sur une année choisie — §2 Suivi personnel d'un objet.
- **2026-12-07** — `ae20e62e` — Navigation : chaque Stack d'onglet (et sous-Stack imbriqué) déclare
  maintenant `unstable_settings.initialRouteName`, et tout `router.push` inter-onglets passe
  `withAnchor: true` — sans ça, pousser depuis un autre onglet vers une route profonde construisait
  une pile sans l'écran racine, cassant le retour et le changement d'onglet — §2 Pièges React Native
  déjà rencontrés (nouvelle entrée).
- **2026-12-02** — même commit — Journal : `AddSession` propose des suggestions « récemment
  observés » (`getRecentlyObservedObjects`) et une section « autres observations » (météores, comètes,
  éclipses, transits, occultations, `CheckboxCard`) câblée dans Statistiques ; `ObjectDetailsScreen`
  lit ses compteurs de suivi via `getObservedObjects` (sessions + compteurs rapides fusionnés, plus de
  double-comptage) ; Statistiques gagne un second graphique en barres (objets distincts observés par
  mois, `getObjectsPerMonth`) et un radar 6 axes pour la répartition par type d'objet, tous deux
  construits sur deux nouveaux composants réutilisables `BarChart`/`RadarChart` — §2 enregistrement
  d'une session, Suivi personnel d'un objet, Statistiques détaillées ; §4 `BarChart`/`RadarChart`.
- **2026-12-02** — même commit — Journal : écran Statistiques détaillées (sessions par mois, ciel
  moyen, lieux/setups classés, évènements de session, objets favoris, répartition par type) —
  `helpers/journal/statistics.ts` ; `ObservedObject` (`sessions.ts`) passe de booléens à de vrais
  compteurs (`observedCount`/`photographedCount`/`sketchedCount`), `getAverageSeeing` généralisé en
  `getAverageGrade` — §2 Statistiques détaillées, Suivi personnel d'un objet.
- **2026-12-02** — même commit — Journal : écrans Favoris, catalogue Messier et Succès (nouveau
  fichier de config `achievements.config.ts` + moteur `achievementStats.ts`/`achievementProgress.ts`),
  seeing moyen et cartes « dernière session »/« dernier objet observé » câblés sur le store (repli
  texte si vide, plus de données d'exemple) — §2 Favoris/catalogue Messier/succès, §4 Cartes du
  Journal, §2 enregistrement d'une session.
- **2026-12-02** — même commit — `ObjectDetailsScreen` : consulter une fiche objet met à jour le
  store (`recordObjectViewed`, avec un résumé catalogue en cache) ; les stats/succès dérivés
  fusionnent désormais sessions et compteurs rapides (`getObservedObjects`) au lieu des seules
  sessions. `ImageHeaderScrollView` gagne `roundedImageBottom`/`roundedImageFadeColor` (coupure nette
  arrondie plutôt qu'un fondu, utilisé par la fiche objet avec photo) — §2 Suivi personnel d'un objet,
  §4 `ImageHeaderScrollView`.
- **2026-12-02** — `f55b1103` — Planétarium : les DSO calés sur le ciel (`image.sky`) affichent leur
  vraie photo à la place du point générique (fondu de bord/crépuscule, indicateur de chargement
  discret en bas à droite, corrige au passage une inversion verticale de l'image et un scintillement
  des étoiles voisines par z-fighting) ; zoom-pincement recentré sur l'objet sélectionné (le pan
  simultané sur le même contact et le tremblement naturel d'un pincement le faisaient dériver hors
  champ) ; LOD par magnitude selon le FOV (étoiles/DSO/photos de DSO s'estompent progressivement
  dézoomé plutôt que de noyer l'écran, seuils déjà réajustés une fois sur retour utilisateur) ;
  priorité étoile/DSO à la sélection dépendante du FOV (un DSO visé se faisait voler par une étoile
  voisine dézoomé) ; et correction de la taille réelle du cadre du simulateur de champ (mauvaise
  formule de perspective + bordure qui grossissait avec le zoom) — §2 Planétarium 3D (plusieurs
  sous-sections, dont une nouvelle pour les photos de DSO).
- **2026-12-02** — `623786ed` — Schéma d'image du catalogue (`CatalogObjectImage`/
  `CatalogObjectImageSky`, V3 alpha.12) câblé dans `ObservationCard` et dans le héros
  d'`ObjectDetailsScreen`, qui passe sur `ImageHeaderScrollView` (photo plein cadre jusqu'en haut de
  l'écran) quand l'objet en a une, au lieu du bloc fusionné + icône de catégorie — §2 Catalogue
  d'objets (nouvelle sous-section), §2 Illustrations de catégorie, §4 `ImageHeaderScrollView`.
- **2026-12-02** — même commit — Suivi personnel d'un objet (bouton favori dans le header, compteurs
  observé/dessiné/photographié, notes personnelles) : `statistics.objectsObserved`, nouveau
  `trailingElement` sur `ScreenHeader`, `ObservationCard` revue pour résoudre elle-même sa fiche à
  partir d'un `objectId`. Stats du Journal (objets observés, Messier, objet le plus observé) et
  "dernier objet observé" branchés en conséquence — §2 (nouvelle sous-section « Suivi personnel d'un
  objet », `ObservationCard` mise à jour), §4 (`ScreenHeader`).
- **2026-12-01** — même commit — Illustrations de catégorie (pastilles bitmap sur fond `primary.main`
  en repli quand `content.images` est vide) câblées dans la recherche, la fiche objet, la sélection
  du planétarium, les conjonctions et le sélecteur d'objet ; mapping `(category, type)`/id système
  solaire centralisé dans `catalogIllustrations.config.ts` — §2 Illustrations de catégorie.
- **2026-12-01** — même commit — Planétarium 3D : atlas de police bitmap régénéré en ZTNature-Bold
  (au lieu de Regular, plus lisible en petite taille sur le ciel) — §2 Planétarium 3D.
- **2026-12-01** — même commit — Planétarium 3D : fichier de config centralisé
  `planetariumConfig.ts` (tailles de police min/max par type d'étiquette, couleurs, épaisseurs/tirets
  de trait, couleurs/seuils DSO, fondu voie lactée) ; plafond de largeur des étiquettes de DSO
  longues avec repli sur la désignation courte du catalogue (`primary`, ex. "NGC 7000") au lieu de
  rétrécir le nom complet — §2 Planétarium 3D.
- **2026-12-01** — même commit — Planétarium 3D : atlas de police bitmap régénéré depuis la vraie
  police de l'app (ZTNature, via un nouveau script `scripts/generate-planetarium-font-atlas.py`) au
  lieu de celui porté de `main` ; correction d'un bug de génération (ancre de dessin/mesure
  incohérente, texte illisible) ; bornes min/max d'échelle des étiquettes (grossissaient trop en
  zoomant, surtout les DSO qui n'avaient encore aucune compensation de zoom) — §2 Planétarium 3D.
- **2026-12-01** — même commit — Planétarium 3D : lignes/noms/limites de constellation en 3 bascules
  indépendantes (au lieu d'un seul interrupteur couplant lignes et noms) ; nouveau mode par défaut
  "constellation centrée" (n'affiche que celle pointée par le centre de la caméra, via
  `getConstellation()`) remplaçant les 88 constellations à la fois — §2 Planétarium 3D.
- **2026-12-01** — même commit — Planétarium 3D : ellipse + nom pour les DSO brillants (mag < 4) ou
  de grand champ apparent (> 1°, liste de grandes nébuleuses faibles tenue à la main et revérifiée
  contre la vraie taille catalogue), colorés par catégorie ; fond "voie lactée" porté depuis `main` ;
  étoiles/DSO/voie lactée toujours visibles quelle que soit l'heure — c'est la couche "atmosphère",
  pas leur propre seuil de crépuscule, qui simule leur disparition de jour (avant, la désactiver ne
  changeait rien) — §2 Planétarium 3D.
- **2026-12-01** — même commit — Planétarium 3D : les étiquettes de grille/constellations/boussole
  migrées d'un recouvrement `<Text>` React Native (saccadé pendant un pan/pinch, surtout avec un
  panneau ouvert, retour utilisateur) vers du texte bitmap 3D dans la scène GL, exactement le
  mécanisme de `main` (nouveaux `utils/BitmapText.ts`, `layers/GridLabelsLayer.ts`,
  `layers/CompassLayer.ts`, assets `font-atlas.png`/`font-metrics.json` portés depuis `main`) — plus
  aucun `setState` React par frame pour ces trois catégories. Seuls les noms Soleil/Lune/planètes
  restent en `<Text>` (atlas de police ASCII, incompatible avec des noms traduits accentués). Grille
  remise à son pas de 10° ; chaque ligne peut désormais poser une étiquette à chaque traversée de bord
  d'écran (pas une seule par ligne) — §2 Planétarium 3D.
- **2026-12-01** — même commit — `LayerSettingsPanel` repensé en grille d'icônes façon Stellarium
  (icône + libellé, opacité réduite si désactivé) au lieu d'une liste à `SwitchButton` ; grille
  azimutale recolorée en ambre (au lieu de violet), par la même analogie. Corrige aussi un bug de
  positionnement : un panneau flottant (calques/champ) démarrait à la même hauteur que son bouton
  déclencheur (resté seul visible), qui se retrouvait entièrement recouvert et donc impossible à
  re-taper pour refermer — le panneau s'ouvre maintenant juste sous ce bouton — §2 Planétarium 3D.
- **2026-11-30** — même commit — Conjonctions : recherche de lieu par nom de ville, calquée sur
  celle des transits de satellites (recherche + recentrage de la carte, bouton `LocateFixed` plutôt
  qu'un lien texte) — §2.
- **2026-11-30** — même commit — Planétarium 3D : nouveau patch `expo-gl+57.0.2.patch` corrigeant
  un crash répété (`TypeError` sur `gl.__expoSetLogging` d'un `gl` `undefined`) dû à une course
  native/JS connue de la lib, déclenchée par le remount de la `GLView` au retour de focus —
  `onContextCreate` relance la création plutôt que de laisser planter la suite sur un `gl` manquant
  — §5.3 (nouveau piège).
- **2026-11-30** — même commit — `dayjs.tz(date, fuseauIANA)` corrigé : son plugin `timezone`
  retombe silencieusement sur un offset 0 pour tout fuseau non-UTC sur Hermes (repéré sur l'outil
  Horloges, plusieurs villes affichaient toutes la même heure). Nouveau `dayjsInTimezone`
  (`src/helpers/timezones.ts`, calcule l'offset via `Intl.DateTimeFormat` puis l'applique via
  `.utcOffset()`) remplace les deux usages de `dayjs.tz()` du projet : `useAppUnits.ts` (`formatDate`,
  fuseau explicite choisi dans Réglages) et `WorldClockRow.tsx` — §2 (nouveau piège), §2 Horloges.
- **2026-11-30** — même commit — outil Horloges : suggestions de ville pendant la saisie de
  « Ajouter une horloge », depuis une liste statique embarquée (~180 villes, `src/data/worldCities.ts`,
  récupérée de l'outil Éclipses où elle était orpheline) plutôt qu'un appel réseau — la recherche
  libre existante reste le filet de secours pour une ville absente de la liste — §2 Horloges, §2
  Éclipses (note sur le fichier déplacé).
- **2026-11-30** — même commit — l'app reste utilisable à 100 % sans compte : `AuthContext` lance une
  session Firebase anonyme (`signInAnonymously`) dès qu'aucune session n'existe, pour que les routes
  API qui exigent un token Firebase (`getWeather`/`getAstroConditions`/`getWeatherRadar`, gardées
  ainsi pour limiter l'abus de clés tierces payantes, pas pour restreindre aux comptes réels) ne
  répondent plus 401 à un utilisateur non connecté. `authUser` reste `null` pour une session anonyme
  (même état « non connecté » côté UI) — §2 (nouvelle sous-section « Authentification »), §6 (liaison
  anonyme → compte réel, pas faite).
- **2026-11-30** — même commit — nouvel outil Horloges (`/tools/clocks`, déjà pré-enregistré dans
  `tools.ts`) : temps sidéral local (cadran + encart « objets au méridien », catalogue par bbox RA),
  UTC/heure locale/jour julien/nuit noire, « Mes fuseaux » (horloges du monde ajoutées par recherche
  libre de ville, fuseau résolu via `getWeather` faute de route dédiée). Bug de layout corrigé après
  plusieurs fausses pistes (timing de l'`autoFocus`, interval d'horloge) : le vrai problème était le
  prop `fill` d'`InputWithIcon` (`flex:1`) posé sur un champ seul dans une feuille à hauteur "auto" —
  §2 (nouvelle sous-section), §4 (`InputWithIcon`).
- **2026-11-30** — même commit — fiche Transits de satellites : l'encart « Qu'est-ce qu'un transit ? »
  renvoie désormais vers le glossaire (`InfoCard` gagne un lien interne vers `/tools/astro-glossary`)
  plutôt que de répéter l'explication. Corrige au passage une virgule finale illégale dans
  `tools/astroGlossary.json` (fr) et des traductions `en`/`it` manquantes pour la catégorie
  « spaceflight » du glossaire (clé jamais ajoutée dans ces deux langues depuis sa création).
- **2026-11-28** — même commit — nouvelle fonctionnalité majeure : Planétarium 3D (onglet « Explorer »,
  `/explore`, aussi accessible depuis l'outil éponyme de `ToolsScreen`). Reconstruit de zéro (pas porté)
  par rapport à la version sur `main`, contre l'API catalogue `/v3/objects` : moteur de scène
  expo-gl/expo-three/three (un seul contexte GL), sol/horizon/atmosphère, étoiles et DSO en points
  colorés par magnitude/catégorie, constellations + grilles équatoriale/azimutale avec étiquettes de
  coordonnées en bordure, Soleil/Lune/7 planètes + horloge de simulation, sélection par tap (vol de
  caméra + fiche résumée), recherche d'objet, bascules de couches, simulateur de champ intégré (réutilise
  l'outil existant). Plusieurs bugs réels corrigés en cours de route (détaillés en §2 « Planétarium 3D ») :
  écran noir (montage du `GLView` avant mise en page, puis perte du contexte GL au retour de focus),
  étiquettes jamais affichées (sentinel `NaN` au lieu de `Infinity`), effet « élastique » pendant
  l'inertie (`matrixWorld` pas rafraîchi avant projection), saccades pendant une sélection (props non
  mémoïsées). UI des menus reconstruite une seconde fois après un premier essai (dock flottant animé)
  jugé « moche » par l'utilisateur, sur le modèle du style « verre sombre » de `main` — §2 (nouvelle
  sous-section), §6 (mis à jour).
- **2026-11-27** — même commit — Transits de satellites : recherche d'un lieu par nom de ville
  (`InputWithIcon`, `fetchLocation`), en plus du choix sur la carte — carte recentrée (`animateToRegion`)
  après une recherche réussie ou un retour à la position courante — §2.
- **2026-11-26** — même commit — nouvel outil Glossaire (`/tools/astro-glossary`, déjà pré-enregistré
  dans `tools.ts`) : recherche, mot du jour déterministe (pas aléatoire), filtre par catégorie, liste
  alphabétique avec index A-Z sticky (lettre courante surlignée), fiches dépliables (une seule à la
  fois) avec illustration polymorphe (composant React/image/gif) et termes liés. Fichier de config
  unique pour les entrées (`src/data/glossary/entries.ts`, aucun texte dedans — i18n à part).
  Optimisé pour ~90+ entrées (`React.memo` + callbacks stables + `relatedTerms` précalculé, la liste
  entière se re-rendait sinon à chaque dépli) — §2 (nouvelle sous-section).
- **2026-11-26** — même commit — `ProfileScreen` : le bloc « Votre abonnement » affiche maintenant le
  vrai statut (`authUser.subscription.status` : `active`/`canceled`/`expired`/`past_due`, nouvelles
  clés `infos.subscription.statusValues.*`, repli sur `unknown`) et la vraie date du prochain paiement
  (`subscription.current_period_end`) au lieu d'un texte générique abonné/pas abonné et d'une date en
  dur. Bouton « Annuler » affiché seulement si le statut est `active`. Utilisateur non abonné :
  `LockedFeatureCard` (même composant que « Mes satellites », §4) plutôt qu'une ligne de texte —
  §3 (complété les clés `en`/`it` de ce bloc, qui n'existaient pas encore dans ces deux langues ;
  `auth/profile.json` a par ailleurs de grosses lacunes en-dehors de ce bloc en `en`/`it`, non
  comblées ici, voir §7).
- **2026-11-26** — même commit — nouvel outil Éclipses (`/tools/eclipses`, déjà pré-enregistré dans
  `tools.ts`), port de l'outil web `astroshare-public-tools` (eclipses.astroshare.fr) : liste par
  année + filtre + carte « à ne pas manquer », fiche détail solaire/lunaire avec carte de visibilité
  (react-native-maps), circonstances locales (API pour le solaire, calcul RA/DEC→altitude maison pour
  le lunaire, l'API renvoyant les mêmes circonstances partout), diagrammes de trajectoire animés,
  météo au moment de l'éclipse, recherche du point visible le plus proche. Relief/horizon (bloqué par
  une incompatibilité `fast-png`/Hermes) et export PDF abandonnés ; fonctionnalité « villes suivies »
  construite puis retirée sur demande. Nouvelle dépendance `astronomia`, pas encore utilisée (réservée
  à un futur diagramme animé, voir §6). Détail complet, pièges et décisions explicites — §2 (nouvelle
  sous-section), §6.
- **2026-11-26** — même commit — espacement entre titre de section et contenu harmonisé via `gap`
  plutôt que des `marginTop`/`marginBottom` ponctuels : `SectionHeader`, `ToolsSection`, Journal
  (`Gear`, `Journal`, `AddSession`) et la section « Mes satellites » de `SatellitesScreen`.
- **2026-11-26** — même commit — `SearchScreen`/`ToolsScreen` passés en en-tête secondaire sans
  bouton retour (`ScreenHeader` : `disableBackButton`/`main={false}`) — ce sont des écrans racine
  d'onglet, pas de retour possible.
- **2026-11-26** — même commit — `UserRoles` (`src/types/auth/UserRoles.ts`) converti d'un type
  objet en véritable constante runtime (`export const UserRoles = {...} as const` + type dérivé) :
  `isProUser` (`src/helpers/auth/subscription.ts`) compare désormais contre ces constantes et prend un
  vrai `User` en paramètre, plus un `{role?: string}` de contournement — §7 (ligne retirée).
- **2026-11-25** — même commit — généralisation de l'outil Transits (ex-ISS) : corps visé réglable
  (Soleil/Lune/les deux) et satellite réglable (ISS/Tiangong), route et i18n renommés
  `/tools/iss-transits` → `/tools/satellite-transits`. Cœur de recherche (`solarTransits.ts` →
  `transits.ts`) et ligne de visibilité au sol (`transitGroundPath.ts`) paramétrés par corps/satellite
  plutôt qu'écrits en dur pour l'ISS × Soleil ; mode « les deux » = une recherche par corps fusionnée
  et triée par date, pas une recherche unique. Avertissement de sécurité oculaire masqué pour un
  transit lunaire — §2 (section renommée), §6 (limitation résolue).
- **2026-11-25** — même commit — nouvel outil Conjonctions (`/tools/conjunctions-calculator`, déjà
  pré-enregistré dans `tools.ts`) : conjonctions entre deux objets quelconques du catalogue
  (planète, Lune, Soleil, étoile, DSO — sélection par simple recherche catalogue, le Soleil/la
  Lune/les planètes y apparaissant déjà naturellement), période personnalisée ou « prochaine
  conjonction », seuil de séparation angulaire réglable, lieu + altitude minimale (10°, fixe) comme
  les transits ISS. Recherche écrite spécifiquement pour l'app (les fonctions de conjonction
  d'Observerly ne conviennent pas, voir §2) : deux bugs réels corrigés avant intégration (pas grossier
  trop large qui ratait des rapprochements, puis quasi-doublons sur un même évènement), validés
  contre un scan indépendant. Fiche détail avec `SkyPreview` à deux repères. Extraction au passage de
  `getObjectEquatorialCoordinateResolver` (depuis `ObjectDetailsScreen`) et de `DateRangeField`
  (depuis les transits ISS), et ajout du support multi-cibles à `SkyPreview` — §2 (nouvelle
  sous-section, note sur le catalogue), §4 (`DateRangeField`, `SkyPreview`), §6.
- **2026-11-24** — même commit — nouvel outil Transits de l'ISS (`/tools/iss-transits`, déjà
  pré-enregistré dans `tools.ts`) :
  - recherche de transits ISS × Soleil (4 étapes, du scan grossier à l'affinage fin) avec seuil
    d'altitude minimal, période personnalisée (dates début/fin) et bouton « trouver le prochain
    transit » (arrêt au premier trouvé, jusqu'à 180 jours) ;
  - sélection du lieu d'observation sur la carte (altitude saisie à part), sinon position effective
    de l'app, transmise à la fiche détail en query params pour réaffiner le même transit ;
  - fiche détail : schéma à l'échelle orienté selon la vraie géométrie du passage (direction de
    déplacement + position signée au rapprochement minimal), ligne de visibilité au sol (intersection
    avec l'ellipsoïde WGS84, pas une sphère — écart constaté de 30-40 km à 1 km selon le bon choix),
    avertissement de sécurité oculaire ;
  - carte explicative tant qu'aucune recherche n'a été lancée ;
  - `LocationBanner` généralisé (prop `message`) et relocalisé depuis `SatelliteTracker/components/`
    vers `src/components/layout/` (partagé) ;
  - nouveaux exports `getTopocentricPosition`/`getEciPosition`/`eciPositionToGeodetic` dans
    `propagation.ts` — §2 (nouvelle sous-section « Transits de l'ISS »), §6.
- **2026-11-20** — même commit — nouvel outil Checklists (`/tools/checklists`, déjà pré-enregistré
  dans `tools.ts`/`tools.json`) : grille de listes à cocher (cartes compactes + carte de vue
  d'ensemble agrégée), création (nom + description facultative), fiche d'une liste (header fusionné
  coloré, sections « à cocher »/« cochés », suppression via le nouveau `ConfirmModal`). Store
  `checklists: Checklist[]` dans `userData.store.ts` avec une liste pré-remplie à l'installation.
  i18n éclatée par composant (`tools/checklists/{screen,card,createModal,detail,itemRow}`), pas par
  écran, à la demande explicite de l'utilisateur — §2 (nouvelle sous-section), §3, §4.
- **2026-11-20** — même commit — nouvel outil Simulateur de champ (`/tools/field-simulator`, déjà
  pré-enregistré dans `tools.ts`/`tools.json`, seule la route manquait) : champ réel d'un oculaire ou
  d'un capteur dessiné à l'échelle autour d'un objet choisi, un setup à la fois ou jusqu'à 4 en
  comparaison. Setups enregistrés mis à plat en combinaisons instrument+oculaire/caméra
  (`getFieldSimulatorCombos`), formules de champ dupliquées du registre Calculs astronomiques,
  nouvelle table de secours pour les tailles angulaires du système solaire hors Lune
  (`solarSystemAngularSizes.ts`, volontairement approximative). `CheckboxCard` gagne une prop
  `trailing` optionnelle. Deux corrections après premiers tests : recherche figée faute de
  `keyboardShouldPersistTaps="handled"` sur le `ScrollView` de l'écran (piège déjà documenté en §4,
  oublié ici), et champ de recherche qui réaffichait tout seul le dernier objet choisi (retiré le
  repli `searchQuery || <titre>`, plus rien n'est présélectionné par défaut) — §2 (nouvelle
  sous-section), §4.
- **2026-11-19** — même commit — Météo spatiale : migration du contrat API (`label` traduits côté
  serveur remplacés par des identifiants stables sur `/kpi`, `/wind`, `/imf`, `/scales`, `/flares`,
  `/sun`, `/outlook`, avec dictionnaire de traduction fr/en/it correspondant), deux nouvelles routes
  (`/solarweather/aurora`, `/solarweather/outlook`), `SpaceWeatherScreen.tsx` scindé en 9 cartes
  autonomes sous `components/`, et bloc « chez vous » d'`AuroraForecastCard` adapté à la position
  effective (observatoire actif ou GPS) au lieu d'un badge fixe « Chez vous » — §2 (nouvelle
  sous-section).
- **2026-11-19** — même commit — Carte de pollution lumineuse retouchée après premiers tests sur
  appareil : carte sombre (`customMapStyle`), carte de résultat refaite en blanc au plus proche d'une
  maquette retravaillée (badge, échelle Bortle en dégradé, pastilles Voie lactée/magnitude limite),
  sélection vide par défaut avec bouton de fermeture, tuiles corrigées (`maximumNativeZ` au lieu de
  `maximumZ`, qui faisait disparaître la couche en zoomant), couleur du marqueur qui ne suivait pas
  les changements (`key` sur `MapTargetMarker`), opacité des tuiles réglable (`OpacitySlider`, piste
  maison comme `WeatherRadarMap`, pas de dépendance ajoutée) — §2, §4, §7. Corrige au passage un build
  Android cassé par `satellite.js` (import profond au lieu du point d'entrée du paquet, qui traînait
  une branche WASM pensée pour Node) — §1, §2.
- **2026-11-18** — même commit — nouvel outil Carte de pollution lumineuse (`/tools/light-pollution-map`,
  déjà pré-enregistré dans `tools.ts`/`tools.json`, seule la route manquait) : carte plein écran façon
  `WeatherRadarMap`, recherche d'une ville par nom ou sélection directe par appui sur la carte
  (réutilise `LocationContext.fetchLocation`, aucun nouvel appel API), tuiles de l'atlas World Atlas
  2015 en overlay (`UrlTile`, `flipY` pour une pyramide TMS — nouveau piège §2), marqueur coloré par
  niveau Bortle (`MapTargetMarker` gagne une prop `color`), écran entier verrouillé PRO — §2, §4, §7
  (bug d'accès PRO inversé repéré au passage dans `SatellitesScreen`, non corrigé).
- **2026-11-18** — même commit — clavier qui cachait un champ, corrigé à plusieurs endroits
  (`KeyboardAvoidingView`, cf. nouveau piège §2) : `SelectInput` (modale), `AddSession` et tous les
  formulaires d'ajout de matériel (Gear, 8 écrans) + `AddNewObservatory`, et les 3 écrans d'auth
  (Login/Register/ForgotPassword, qui gagnent aussi un `ScrollView` qu'ils n'avaient pas). Recherche
  par nom paginée côté serveur pour `AddSatelliteModal` (`searchNoradSatellites`,
  `useSatelliteNameSearch`) : seuls les résultats affichés sont téléchargés, plutôt que plus de
  13 000 d'un coup. Liste de suggestions d'`InputWithIcon` passée en `FlatList` (virtualisée, hauteur plafonnée)
  pour le même genre de recherche à beaucoup de résultats — §2, §4.
- **2026-11-18** — même commit — fiche satellite (`SatelliteDetailsScreen`) retouchée après retour
  utilisateur sur les maquettes : header fusionné avec le bloc titre/carte (même fond `primary.main`,
  un seul arrondi en bas), valeurs lat/long/altitude/vitesse déplacées sous la carte, point de
  position agrandi avec un halo animé en boucle. `ScreenHeader` gagne au passage un sous-titre
  utilisable en `main`, une prop `compact` (titre réduit sur fond sombre) et une prop
  `backgroundColor`, et câble enfin sa prop `customElement` (déclarée depuis longtemps, jamais
  utilisée) — §2, §4.
- **2026-11-18** — même commit — nouvel outil Suivi de satellites : écrans liste et fiche détaillée
  (position live et trace au sol calculées localement en SGP4 via `satellite.js`, carte du monde en
  pointillés dessinée en SVG à partir de données Natural Earth, passages visibles, orbite, fiche
  d'identité), section « Mes satellites » réservée aux comptes PRO (`isProUser`, `LockedFeatureCard`
  généralisé depuis le TODO de `SpaceWeatherScreen`), satellites mis en avant résolus par recherche de
  nom plutôt que par id codé en dur — §1, §2 (nouvelle sous-section), §4, §6, §7.
- **2026-11-16** — même commit — catalogue d'objets préparé pour le système solaire : `kind`/`category` `"solar_system"`, `position` nullable, bloc `solar_system` de la fiche (éphémérides, faits), catégorie traduite en fr, en et it, libellés NGC/IC réservés aux désignations numérotées — §2, §3, §6.
- **2026-11-16** — `5c33f04` (documenté après coup, le même jour) — fiche d'une session (`SessionDetails`), action `removeAstronomySession`, composant `LocationMapCard` extrait d'`ObservatoryDetails` (avec recentrage de la carte et altitude 0 m affichée), `ObjectCardLite` utilisable en lecture seule, Journal relié à la fiche — §3, §4, §6, §7.
- **2026-11-15** — même commit —
  - modification d'un observatoire (même principe que le matériel, `?id=`), bouton Modifier d'`ObservatoryDetails` corrigé — §4 « Observatoires : ajout et modification » ;
  - `updateObservatory` ajouté au store ;
  - namespaces `en`/`it` manquants créés en entier : `suggestionsCards`, `tools/apod`, `tools/polarScope`, `tools/spaceWeather`, `tools/weather` — §3 ;
  - 4 fichiers JSON `fr` invalides (virgule finale illégale avant `}`) corrigés : `moon.json`, `settings.json`, `tools/3dviewer.json`, `settings/addObservatory.json` ;
  - composant `InfoTooltip`, branché sur les icônes Info sans action de `SpaceWeatherScreen` (champ magnétique, vent solaire) — §4 ;
  - `ToolsScreen` : recherche et filtre de catégorie câblés sur `ToolsSection` (ils ne l'étaient pas), qui accepte maintenant la liste déjà filtrée en prop ; `Badge` : texte rogné en bas corrigé (`lineHeight` manquant à cette taille de police) ;
  - `src/components/` réorganisé en sous-dossiers par type (`buttons/`, `inputs/`, `overlays/`, `layout/`, `charts/`, `rendering/`, `media/`), `ObservabilityScoreCard` et `UsefulNightCard` déplacés dans `cards/` (déjà la convention pour tout composant `*Card`) — §1.
- **2026-11-15** — même commit — composant `Button` (`src/components/buttons/Button/`), variantes `color`/`danger`/`info`, props `loading` et `iconPosition` ; remplace les boutons écrits à la main dans Profile, Auth (Login/Register/ForgotPassword), Observatories (`ObservatoryDetails`, `AddNewObservatory`), Journal et tout l'écran Matériel (7 formulaires d'ajout + 8 écrans de détail). Les boutons « Supprimer » du Matériel, en rouge atténué (red.light/red.main), repassent au rouge plein déjà utilisé ailleurs (déconnexion du profil) — §4, §7.
- **2026-11-13** — même commit — durées des sessions corrigées sur l'écran Journal (millisecondes passées à `formatDuration`, qui attend des secondes) et passées sur `formatCompactDuration`, comme `SetupDetails` ; lieu d'un observatoire affiché par son nom (`formatLocationLabel`) ; namespace `tools/journal` traduit en en et it, avec les libellés de l'écran Journal — §2, §3, §4.
- **2026-11-12** — même commit — Journal :
  - enregistrement des sessions dans le store (`addAstronomySession`, objets observés, lieu sélectionnable, bouton d'enregistrement) ;
  - nouvelle `CheckboxCard`, avec la sélection multiple des setups ;
  - suggestions d'`InputWithIcon` corrigées ;
  - `formatCompactDuration` et traductions du formulaire en fr, en et it ;
  - sections §2, §3 et §4.
- **2026-11-08** — `5440321` et `26d2ed4` (documentés après coup, le 2026-11-12) — cartes `IconButtonCard`, `ObservationCard` et `SessionCard`, helper `formatShortMonth`, namespace `tools/journal/sessions/add` — §2, §3, §4. Le namespace `tools/3dviewer` (`70d2ebf`, 2026-11-03) suit la convention de la §3.
- **2026-10-31** — même commit — carte radar adaptée à la nouvelle API (LibreWXR, frames de prévision
  `is_forecast`) : ouverture sur « maintenant » au lieu de la dernière frame, repère « maintenant », zone
  prévision et mention observé/prévision, nuages (instantanés) suspendus pendant l'animation et sur
  la prévision — §4 `WeatherRadarMap`.
- **2026-10-31** — `30704d2` — création de ce document et de `CLAUDE.md`. `docs/` est retiré de
  `.gitignore` pour être versionné. Règle : documenter ici tout changement d'agent approuvé et commité —
  §8, `CLAUDE.md`.
- **2026-10-31** — `8527e2f` — rendu 3D de la Lune :
  - libration, inclinaison de l'axe et direction du bord éclairé calculées (`orientation.ts`) ;
  - caméra orthographique, rotation selon le ciel de l'observateur (`observer`, `skyOrientationTime`) ;
  - éclairage de Lommel-Seeliger ;
  - performances : textures 1K, une seule image par rendu, `MeshLambertMaterial` ;
  - suppression du log `pixelStorei` ;
  - sections §5.1 à §5.9.
