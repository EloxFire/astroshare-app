export const draggableWidgetRowStyles = {
  handle: {
    width: 26,
    height: 26,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },

  // zIndex seul ne suffit pas sur Android (elevation prime) ; les deux ensemble pour que la ligne
  // glissée passe bien au-dessus des autres pendant le drag.
  dragging: {
    zIndex: 10,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
};
