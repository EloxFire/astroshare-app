import { app_colors, withOpacity } from "../../../../../helpers/variables";

// Piste sur fond sombre (voir NightRangeSlider.tsx) — aucun geste, seulement deux poignées
// tapables qui ouvrent un DateTimePicker.
export const nightRangeSliderStyles = {
  boundsRow: {
    display: "flex" as const,
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    marginBottom: 8,

    text: {
      fontFamily: "DMMonoRegular",
      fontSize: 10.5,
      color: withOpacity(app_colors.white, 0.55),
    },
  },

  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: withOpacity(app_colors.white, 0.15),
    position: "relative" as const,
    marginVertical: 10,
  },

  fill: {
    position: "absolute" as const,
    height: 6,
    borderRadius: 3,
    backgroundColor: app_colors.yellow.main,
  },

  edgeDot: {
    position: "absolute" as const,
    top: -7,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: app_colors.yellow.main,
    borderWidth: 2,
    borderColor: app_colors.white,
    transform: [{ translateX: -10 }],
  },

  moonsetMarker: {
    position: "absolute" as const,
    top: -6,
    width: 2,
    height: 18,
    backgroundColor: withOpacity(app_colors.white, 0.6),
    transform: [{ translateX: -1 }],
  },

  moonsetCaption: {
    fontFamily: "DMMonoMedium",
    fontSize: 11,
    color: withOpacity(app_colors.white, 0.75),
    textAlign: "center" as const,
  },
};
