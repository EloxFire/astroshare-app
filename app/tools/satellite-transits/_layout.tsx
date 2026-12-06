import { Stack } from "expo-router";

// Même raison que app/tools/_layout.tsx, un niveau plus profond : sans ça, un push direct vers
// /tools/satellite-transits/[id] construit une pile sans son propre "index" dessous.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function SatelliteTransitsStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
