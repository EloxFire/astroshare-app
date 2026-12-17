import { UserRoles } from "../../../types/auth/UserRoles";

export const getUserRole = (role: UserRoles, t: (key: string) => string): string => {

  switch (role) {
    case UserRoles.ADMIN:
      return t("common:utils.user_types.admin");
    case UserRoles.MEMBER:
      return t("common:utils.user_types.member");
    case UserRoles.SUBSCRIBER:
      return t("common:utils.user_types.subscriber");
    default:
      return t("common:utils.user_types.unknown");
  }
}