import { Stack } from "expo-router";
import { CalculationGearProvider } from "../../../src/context/CalculationGearContext";

// Même raison que app/tools/_layout.tsx, un niveau plus profond : sans ça, un push direct vers
// /tools/astro-calculations/[id] construit une pile sans son propre "index" dessous.
export const unstable_settings = {
  initialRouteName: "index",
};

export default function AstroCalculationsLayout() {
  return (
    <CalculationGearProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </CalculationGearProvider>
  );
}
