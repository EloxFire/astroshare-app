import { Modal, Platform, Pressable, Text, TouchableOpacity, View } from "react-native";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker, { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import dayjs from "dayjs";
import { LucideIcon, X } from "lucide-react-native";
import { app_colors, flattenOpacity, spacing } from "../../../helpers/variables";
import { dateFieldStyles } from "./DateField.styles";

interface DateFieldProps {
  label?: string;
  icon?: LucideIcon;
  value: Date | null;
  onChange: (date: Date) => void;
  placeholder: string;
  pickerTitle: string;
  doneLabel: string;
  minimumDate?: Date;
  maximumDate?: Date;
}

/**
 * Champ date seule (pas d'heure), même découpage Android (boîte native)/iOS (panneau maison) que
 * DateRangeField, mais pour une seule valeur (ex: date de naissance) plutôt qu'une période.
 */
const DateField = ({ label, icon: Icon, value, onChange, placeholder, pickerTitle, doneLabel, minimumDate, maximumDate }: DateFieldProps) => {
  const insets = useSafeAreaInsets();
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleChange = (_event: DateTimePickerChangeEvent, selectedDate: Date) => {
    onChange(selectedDate);
    // Android : la boîte de dialogue se ferme déjà seule après sélection, contrairement au panneau
    // iOS (fermé explicitement via son bouton "Valider").
    if (Platform.OS === "android") setPickerOpen(false);
  };

  return (
    <View style={{ display: "flex", flexDirection: "column", gap: 5, width: "100%" }}>
      {label && <Text style={dateFieldStyles.label}>{label}</Text>}
      <TouchableOpacity style={dateFieldStyles.field} onPress={() => setPickerOpen(true)}>
        {Icon && <Icon color={flattenOpacity(app_colors.primary.main, 0.8, app_colors.white)} size={16} />}
        <Text style={dateFieldStyles.field.value}>{value ? dayjs(value).format("LL") : placeholder}</Text>
      </TouchableOpacity>

      {Platform.OS === "android" && pickerOpen && (
        <DateTimePicker
          value={value ?? new Date()}
          mode="date"
          display="default"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={handleChange}
          onDismiss={() => setPickerOpen(false)}
        />
      )}

      {Platform.OS === "ios" && (
        <Modal visible={pickerOpen} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={() => setPickerOpen(false)}>
          <View style={dateFieldStyles.pickerSheet.backdrop}>
            <Pressable style={dateFieldStyles.pickerSheet.dismissArea} onPress={() => setPickerOpen(false)} />

            <View style={[dateFieldStyles.pickerSheet.container, { paddingBottom: spacing.modalSheet.bottom + insets.bottom }]}>
              <View style={dateFieldStyles.pickerSheet.container.header}>
                <Text style={dateFieldStyles.pickerSheet.container.header.title}>{pickerTitle}</Text>
                <TouchableOpacity onPress={() => setPickerOpen(false)} accessibilityRole="button" hitSlop={10}>
                  <X color={app_colors.primary.main} size={20} />
                </TouchableOpacity>
              </View>

              {pickerOpen && (
                <DateTimePicker
                  value={value ?? new Date()}
                  mode="date"
                  display="spinner"
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
                  onValueChange={handleChange}
                />
              )}

              <TouchableOpacity style={dateFieldStyles.pickerSheet.container.doneButton} onPress={() => setPickerOpen(false)}>
                <Text style={dateFieldStyles.pickerSheet.container.doneButton.text}>{doneLabel}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

export default DateField;
