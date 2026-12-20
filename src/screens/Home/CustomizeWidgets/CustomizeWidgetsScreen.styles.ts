import { app_colors, radius } from "../../../helpers/variables";

export const customizeWidgetsScreenStyles = {
  subtitle: {
    fontFamily: "DMMonoRegular",
    fontSize: 12.5,
    color: app_colors.primary.medium,
    marginBottom: 4,
  },

  card: {
    backgroundColor: app_colors.white,
    borderRadius: radius.mediumCard,
    borderWidth: 1,
    borderColor: app_colors.primary.light,
    padding: 12,
    gap: 10,
  },

  row: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },

  rowDisabled: {
    opacity: 0.5,
  },

  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: app_colors.accent.light,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },

  info: {
    flex: 1,
    gap: 2,
  },

  title: {
    fontFamily: "ZTNatureBold",
    fontSize: 14,
    color: app_colors.primary.main,
  },

  sizeLabel: {
    fontFamily: "DMMonoRegular",
    fontSize: 10.5,
    color: app_colors.primary.medium,
  },

  widgetConfig: {
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: app_colors.primary.light,
  },

  widgetConfigLabel: {
    fontFamily: "DMMonoRegular",
    fontSize: 10.5,
    color: app_colors.primary.medium,
  },

  choiceRow: {
    flexDirection: "row" as const,
    gap: 8,
  },

  choiceChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: radius.badge38,
    backgroundColor: app_colors.primary.light,
  },

  choiceChipActive: {
    backgroundColor: app_colors.accent.main,
  },

  choiceChipText: {
    fontFamily: "ZTNatureBold",
    fontSize: 12.5,
    color: app_colors.primary.main,
  },

  choiceChipTextActive: {
    color: app_colors.white,
  },
};
