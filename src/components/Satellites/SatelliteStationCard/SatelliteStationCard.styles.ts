import { app_colors, radius, spacing, withOpacity } from "../../../helpers/variables";

export const satelliteStationCardStyles = {
  card: {
    backgroundColor: app_colors.primary.main,
    borderRadius: radius.heroCard,
    display: "flex" as const,
    flexDirection: "row" as const,
    gap: 10,

    image: {
      width: "30%" as const,
      height: "100%" as const,
      borderTopLeftRadius: radius.heroCard,
      borderBottomLeftRadius: radius.heroCard,
      resizeMode: "cover" as const,
    },

    infos: {
      flex: 1,
      display: "flex" as const,
      flexDirection: "column" as const,
      justifyContent: "center" as const,
      gap: 5,
      paddingVertical: 10,
      paddingHorizontal: 5,

      header: {
        display: "flex" as const,
        flexDirection: "row" as const,
        gap: 10,
        alignItems: "center" as const,

        title: {
          fontSize: 18,
          fontFamily: "ZTNatureBold",
          color: app_colors.white,
        }
      },

      content: {
        display: "flex" as const,
        flexDirection: "column" as const,
        alignItems: "flex-start" as const,
        marginTop: 10,
        gap: 5,

        nextPass: {
          title: {
            fontSize: 10,
            fontFamily: "DMMonoMedium",
            color: withOpacity(app_colors.white, 0.7),
          },

          value: {
            backgroundColor: withOpacity(app_colors.white, 0.2),
            paddingVertical: 5,
            paddingHorizontal: 8,
            borderRadius: radius.heroCard,
            fontSize: 12,
            fontFamily: "ZTNatureRegular",
            color: app_colors.white,
          }
        }
      }
    }
  }
};
