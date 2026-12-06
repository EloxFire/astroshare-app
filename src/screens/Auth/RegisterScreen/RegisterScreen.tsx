import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native"
import { registerScreenStyles } from "./RegisterScreen.styles"
import { SafeAreaView } from "react-native-safe-area-context"
import { InputWithIcon } from "../../../components/inputs/InputWithIcon/InputWithIcon"
import { app_colors } from "../../../helpers/variables"
import { useEffect, useState } from "react"
import { router } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { Trans, useTranslation } from "react-i18next"
import { PasswordRequirementsChecklist } from "../../../components/inputs/PasswordRequirementsChecklist/PasswordRequirementsChecklist"
import Checkbox from "../../../components/inputs/Checkbox/Checkbox"
import Button from "../../../components/buttons/Button/Button"
import { useAuth } from "../../../context/AuthContext"
import { getRegisterErrorKey } from "../../../helpers/auth/authErrors"

const RegisterScreen = () => {
  const { registerUser, authLoading } = useAuth();
  const { t } = useTranslation("auth/register");

  // Saisi mais non envoyé à l'API : /auth/register ne prend que email/password (voir AuthContext,
  // registerUser) — pas de champ username côté serveur pour l'instant.
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    StatusBar.setStyle("dark")
  }, [])

  const handleSubmit = async () => {
    if(username.trim() === "" || email.trim() === "" || password.trim() === "") {
      setErrorMessage(t("errors.emptyFields"));
      return;
    }

    if(!acceptedTerms) {
      setErrorMessage(t("errors.termsRequired"));
      return;
    }

    setErrorMessage(null);
    try {
      await registerUser(email, password);
      router.push("/");
    } catch (error) {
      console.error("[RegisterScreen] Error during registration:", error);
      setErrorMessage(t(`errors.${getRegisterErrorKey(error)}`));
    }
  }

  return (
    <SafeAreaView style={registerScreenStyles.screen}>
      {/* Aucun ScrollView à l'origine : avec 3 champs + checklist + case à cocher, c'est le
          formulaire le plus exposé des 3 écrans d'auth. flexGrow:1 garde la mise en page
          (bottomContainer en flex:1 poussé en bas) identique tant que tout tient à l'écran. */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={registerScreenStyles.screen.logoContainer}>
        <Image
          source={require("../../../../assets/icons/icon_primary.png")}
          style={{ width: 70, height: 70 }}
        />
        <Text style={registerScreenStyles.screen.logoContainer.title}>{t("title")}</Text>
        <Text style={registerScreenStyles.screen.logoContainer.subtitle}>{t("subtitle")}</Text>
      </View>

      <View style={registerScreenStyles.screen.formContainer}>
        <InputWithIcon
          label={t("form.username.label")}
          placeholder={t("form.username.placeholder")}
          value={username}
          onChangeText={(text) => { setUsername(text); setErrorMessage(null); }}
          action={() => console.log("Username submitted")}
          additionnalInputStyles={{paddingVertical: 5}}
        />

        <InputWithIcon
          label={t("form.email.label")}
          placeholder={t("form.email.placeholder")}
          value={email}
          onChangeText={(text) => { setEmail(text); setErrorMessage(null); }}
          action={() => console.log("Email submitted")}
          additionnalInputStyles={{paddingVertical: 5}}
        />

        <InputWithIcon
          label={t("form.password.label")}
          placeholder={t("form.password.placeholder")}
          value={password}
          onChangeText={(text) => { setPassword(text); setErrorMessage(null); }}
          action={() => console.log("Password submitted")}
          additionnalInputStyles={{paddingVertical: 5}}
          password
        />

        <PasswordRequirementsChecklist
          password={password}
          style={{ width: "100%", alignSelf: "flex-start" }}
          requirements={[
            { label: t("form.password.requirements.minLength"), test: (value) => value.length >= 8 },
            { label: t("form.password.requirements.uppercase"), test: (value) => /[A-Z]/.test(value) },
            { label: t("form.password.requirements.digit"), test: (value) => /[0-9]/.test(value) },
          ]}
        />

        {errorMessage && <Text style={registerScreenStyles.screen.errorText}>{errorMessage}</Text>}
      </View>

      <View style={registerScreenStyles.screen.termsRow}>
        <Checkbox checked={acceptedTerms} onChange={setAcceptedTerms} />
        <Text style={registerScreenStyles.screen.termsRow.text}>
          <Trans i18nKey="terms.accept" ns="auth/register">
            <Text style={registerScreenStyles.screen.termsRow.text.bold} />
            <Text style={registerScreenStyles.screen.termsRow.text.bold} />
          </Trans>
        </Text>
      </View>

      <Button label={t("submitButton")} onPress={handleSubmit} disabled={!acceptedTerms} loading={authLoading} style={{ marginTop: 20 }} />

      <View style={registerScreenStyles.screen.bottomContainer}>
        <Text style={registerScreenStyles.screen.bottomContainer.noAccountText}>
          {t("hasAccount")}
        </Text>
        <TouchableOpacity onPress={() => router.push("/auth/login")}>
          <Text style={registerScreenStyles.screen.bottomContainer.noAccountText.link}>{t("loginLink")}</Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default RegisterScreen
