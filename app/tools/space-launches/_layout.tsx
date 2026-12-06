import { Stack } from "expo-router";
import { SpaceLaunchesProvider } from "../../../src/context/SpaceLaunchesContext";

// Même raison que app/tools/_layout.tsx, un niveau plus profond : sans ça, un push direct vers
// /tools/space-launches/[id] (ou agency/launcher/pad/[id]) construit une pile sans son propre
// "index" dessous.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function SpaceLaunchesStackLayout() {
  return (
    <SpaceLaunchesProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SpaceLaunchesProvider>
  );
}
