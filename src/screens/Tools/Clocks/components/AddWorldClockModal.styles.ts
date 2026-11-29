import { app_colors, radius, spacing } from "../../../../helpers/variables";

export const addWorldClockModalStyles = {
  backdrop: {
    flex: 1,
    backgroundColor: "#00000066",
    justifyContent: "flex-end" as const,
  },

  dismissArea: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  sheet: {
    backgroundColor: app_colors.white,
    borderTopLeftRadius: radius.modalSheetTop,
    borderTopRightRadius: radius.modalSheetTop,
    paddingTop: spacing.modalSheet.top,
    paddingHorizontal: spacing.modalSheet.horizontal,
    paddingBottom: spacing.modalSheet.bottom,
    display: "flex" as const,
    flexDirection: "column" as const,
    gap: 14,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 18,
    color: app_colors.primary.main,
  },

  notFound: {
    fontFamily: "DMMonoRegular",
    fontSize: 10.5,
    color: app_colors.red.main,
  },

  loader: {
    marginTop: 4,
  },
};
