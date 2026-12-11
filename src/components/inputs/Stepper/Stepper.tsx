import { Minus, Plus } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { stepperStyles } from "./Stepper.styles";
import { app_colors } from "../../../helpers/variables";

type StepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  unit?: string;
};

// Réglage numérique à pas fixe (+/-), utilisé par les sections du formulaire du Planificateur de
// nuit (temps par objet, hauteur mini, magnitude max, durée de pose...) — assez générique pour être
// réutilisé ailleurs dans l'app.
const Stepper = ({ label, value, min, max, step = 1, onChange, unit }: StepperProps) => {
  const decrement = () => onChange(Math.max(min, value - step));
  const increment = () => onChange(Math.min(max, value + step));

  return (
    <View style={stepperStyles.container}>
      <Text style={stepperStyles.container.label}>{label}</Text>

      <View style={stepperStyles.container.controls}>
        <TouchableOpacity
          style={[stepperStyles.container.controls.button, value <= min && stepperStyles.container.controls.button.disabled]}
          onPress={decrement}
          disabled={value <= min}
          accessibilityRole="button"
          accessibilityLabel={`${label} -`}
        >
          <Minus size={16} color={app_colors.primary.main} />
        </TouchableOpacity>

        <Text style={stepperStyles.container.controls.value}>{unit ? `${value} ${unit}` : value}</Text>

        <TouchableOpacity
          style={[stepperStyles.container.controls.button, value >= max && stepperStyles.container.controls.button.disabled]}
          onPress={increment}
          disabled={value >= max}
          accessibilityRole="button"
          accessibilityLabel={`${label} +`}
        >
          <Plus size={16} color={app_colors.primary.main} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default Stepper;
