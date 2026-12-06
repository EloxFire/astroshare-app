import { Stack } from "expo-router";

// Sans ça, un router.push direct vers une route imbriquée de cet onglet (depuis un autre onglet,
// ex: le bouton Heart de la HomeScreen vers /tools/journal/favorites) construit une pile sans
// "index" dessous : le retour en arrière sort de l'onglet au lieu d'aller à sa racine, et
// popToTopOnBlur (app/_layout.tsx) n'a rien à "pop to" en revenant sur l'onglet Outils.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function ToolsStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
