import { useEffect, useState } from "react";
import { Alert, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { UserCircle } from "lucide-react-native";
import { ScreenHeader } from "../../../components/layout/ScreenHeader/ScreenHeader";
import { globalStyles } from "../../../helpers/globalStyles";
import { app_colors } from "../../../helpers/variables";
import { useAuth } from "../../../context/AuthContext";
import { User } from "../../../types/auth/User";
import { availableUserProfilePictures } from "../../../helpers/auth/profile/profilePictures";
import { InputWithIcon } from "../../../components/inputs/InputWithIcon/InputWithIcon";
import DateField from "../../../components/inputs/DateField/DateField";
import Button from "../../../components/buttons/Button/Button";
import { editProfileScreenStyles } from "./EditProfileScreen.styles";

type UserProfile = NonNullable<User["profile"]>;

const MIN_BIRTHDAY = new Date("1900-01-01");

export const EditProfileScreen = () => {
  const { t } = useTranslation("auth/profile/edit");

  const { authUser, updateUserProfile }: { authUser: User | null, updateUserProfile: (profile: Partial<UserProfile>) => Promise<void> } = useAuth();

  const [pseudonym, setPseudonym] = useState(authUser?.profile?.pseudonym ?? "");
  const [firstname, setFirstname] = useState(authUser?.profile?.firstname ?? "");
  const [lastname, setLastname] = useState(authUser?.profile?.lastname ?? "");
  const [bio, setBio] = useState(authUser?.profile?.bio ?? "");
  const [birthday, setBirthday] = useState<Date | null>(authUser?.profile?.birthday ? new Date(authUser.profile.birthday) : null);
  // null = "Aucune" (pas d'image choisie), distinct de "" (pas encore touché) : les deux se
  // traduisent de la même façon côté API (profilePicture vide), mais null est explicite ici.
  const [profilePictureId, setProfilePictureId] = useState<string | null>(authUser?.profile?.profilePicture || null);
  const [saving, setSaving] = useState(false);

  // Fond clair (pas de hero) : ScreenHeader ne force pas la barre de statut (voir withHero), qui
  // peut encore être en "light" si on arrive ici depuis le hero (fond sombre) de ProfileScreen.
  useEffect(() => {
    StatusBar.setStyle("dark");
  }, []);

  // Garde-fou nécessaire (même raison que ProfileScreen) : authUser peut passer à null pendant une
  // déconnexion en cours, le temps que la navigation prenne effet.
  if (!authUser) return null;

  const handleSave = async () => {
    setSaving(true);

    try {
      await updateUserProfile({
        pseudonym,
        firstname,
        lastname,
        bio,
        birthday: birthday ? birthday.toISOString().split("T")[0] : "",
        profilePicture: profilePictureId ?? "",
      });
      router.back();
    } catch (error) {
      console.error("[EditProfileScreen] Error saving profile:", error);
      Alert.alert(t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={globalStyles.screen}>
      <ScreenHeader title={t("title")} main={false} />

      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={globalStyles.content}>
          <View style={editProfileScreenStyles.section}>
            <Text style={globalStyles.categoryTitle}>{t("picture.title")}</Text>
            <Text style={globalStyles.categorySubtitle}>{t("picture.subtitle")}</Text>

            <View style={editProfileScreenStyles.pictureGrid}>
              <TouchableOpacity style={editProfileScreenStyles.pictureGrid.item} onPress={() => setProfilePictureId(null)}>
                <View
                  style={[
                    editProfileScreenStyles.pictureGrid.thumbnail,
                    editProfileScreenStyles.pictureGrid.thumbnail.placeholder,
                    !profilePictureId && editProfileScreenStyles.pictureGrid.thumbnail.selected,
                  ]}
                >
                  <UserCircle color={app_colors.primary.medium} size={28} />
                </View>
                <Text style={editProfileScreenStyles.pictureGrid.label}>{t("picture.none")}</Text>
              </TouchableOpacity>

              {availableUserProfilePictures.map((picture) => (
                <TouchableOpacity key={picture.id} style={editProfileScreenStyles.pictureGrid.item} onPress={() => setProfilePictureId(picture.id)}>
                  <Image
                    source={picture.source}
                    style={[
                      editProfileScreenStyles.pictureGrid.thumbnail,
                      editProfileScreenStyles.pictureGrid.thumbnail.photo,
                      profilePictureId === picture.id && editProfileScreenStyles.pictureGrid.thumbnail.selected,
                    ]}
                  />
                  <Text style={editProfileScreenStyles.pictureGrid.label}>{picture.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={editProfileScreenStyles.section}>
            <Text style={globalStyles.categoryTitle}>{t("fields.title")}</Text>
            <Text style={globalStyles.categorySubtitle}>{t("fields.subtitle")}</Text>

            <InputWithIcon label={t("fields.username")} value={pseudonym} onChangeText={setPseudonym} action={() => {}} />
            <InputWithIcon label={t("fields.firstname")} value={firstname} onChangeText={setFirstname} action={() => {}} />
            <InputWithIcon label={t("fields.lastname")} value={lastname} onChangeText={setLastname} action={() => {}} />

            <DateField
              label={t("fields.birthday")}
              value={birthday}
              onChange={setBirthday}
              placeholder={t("fields.birthdayPlaceholder")}
              pickerTitle={t("fields.birthday")}
              doneLabel={t("fields.datePickerDone")}
              minimumDate={MIN_BIRTHDAY}
              maximumDate={new Date()}
            />

            <InputWithIcon
              label={t("fields.bio")}
              value={bio}
              onChangeText={setBio}
              action={() => {}}
              multiline
              numberOfLines={4}
              additionnalInputStyles={{ minHeight: 80, textAlignVertical: "top" }}
            />
          </View>

          <Button label={t("save")} onPress={handleSave} loading={saving} />
        </View>
      </ScrollView>
    </View>
  );
};
