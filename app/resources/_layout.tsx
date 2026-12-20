import { Stack } from "expo-router";

// Même raison que app/tools/_layout.tsx : sans ça, un push direct vers /resources/[id] ou
// /resources/category/[categoryId] construit une pile sans son propre "index" dessous.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function ResourcesStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
