import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native"
import { forgotPasswordScreenStyles } from "./ForgotPassword.styles"
import { SafeAreaView } from "react-native-safe-area-context"
import { useEffect, useState } from "react"
import { StatusBar } from "expo-status-bar"
import { KeyRoundIcon, MailCheck } from "lucide-react-native"
import { InputWithIcon } from "../../../components/inputs/InputWithIcon/InputWithIcon"
import { useTranslation } from "react-i18next"
import { router } from "expo-router"
import { app_colors } from "../../../helpers/variables"
import InfoCard from "../../../components/cards/InfoCard/InfoCard"
import Button from "../../../components/buttons/Button/Button"
import { useAuth } from "../../../context/AuthContext"

const ForgotPasswordScreen = () => {

  const { t } = useTranslation("auth/forgotPassword");
  const { resetPassword, authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Confirmation affichée seulement après un envoi réussi, pas en permanence : avant ça, l'écran
  // ne doit pas laisser croire qu'un email est déjà parti.
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    StatusBar.setStyle("dark")
  }, [])

  const handleSubmit = async () => {
    if (email.trim() === "") {
      setErrorMessage(t("validation.email.required"));
      return;
    }

    setErrorMessage(null);
    try {
      await resetPassword(email);
      setSubmitted(true);
    } catch (error) {
      console.error("[ForgotPasswordScreen] Error requesting password reset:", error);
      setErrorMessage(t("errors.unknown"));
    }
  }

  return (
    <SafeAreaView style={forgotPasswordScreenStyles.screen}>
      {/* Aucun ScrollView à l'origine — par cohérence avec Login/Register, même si le formulaire
          est court. */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={forgotPasswordScreenStyles.screen.logoContainer}>
        <View style={forgotPasswordScreenStyles.screen.logoContainer.iconContainer}>
          <KeyRoundIcon size={32} color={app_colors.primary.main} />
        </View>
        <Text style={forgotPasswordScreenStyles.screen.logoContainer.title}>{t("title")}</Text>
        <Text style={forgotPasswordScreenStyles.screen.logoContainer.subtitle}>{t("subtitle")}</Text>
      </View>

      <View style={forgotPasswordScreenStyles.screen.formContainer}>
        <InputWithIcon
          label={t("form.email.label")}
          placeholder={t("form.email.placeholder")}
          value={email}
          onChangeText={(text) => { setEmail(text); setErrorMessage(null); }}
          action={handleSubmit}
          additionnalInputStyles={{paddingVertical: 5}}
        />
        {errorMessage && <Text style={forgotPasswordScreenStyles.screen.errorText}>{errorMessage}</Text>}
      </View>

      <Button label={t("submitButton")} onPress={handleSubmit} loading={authLoading} style={{ marginTop: 20 }} />

      {submitted && (
        <View style={{marginTop: 20}}>
          <InfoCard
            title={t("confirmation.title")}
            description={t("confirmation.description", {email})}
            icon={MailCheck}
            variant="light"
            additionnalDescriptionStyle={{fontFamily: "DMMonoRegular"}}
          />
        </View>
      )}


      <View style={forgotPasswordScreenStyles.screen.bottomContainer}>
        <TouchableOpacity onPress={() => router.push("/auth/login")}>
          <Text style={forgotPasswordScreenStyles.screen.bottomContainer.backToLoginText.link}>{t("loginLink")}</Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default ForgotPasswordScreen