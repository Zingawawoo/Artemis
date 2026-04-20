const BUTTON_MAP = {
  0: "b",
  1: "a",
  2: "y",
  3: "x",
  4: "l",
  5: "r",
  8: "select",
  9: "start",
  12: "up",
  13: "down",
  14: "left",
  15: "right"
};

export const setupSnesDashboard = () => {
  const dashboard = document.getElementById("snes-gamepad");
  if (!dashboard || !("getGamepads" in navigator)) {
    return;
  }

  const trackedIds = Object.values(BUTTON_MAP);
  let rafId = 0;

  const updateButtons = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gamepad = pads && pads[0];

    for (let i = 0; i < trackedIds.length; i += 1) {
      const element = document.getElementById(trackedIds[i]);
      if (element) {
        element.classList.remove("active");
      }
    }

    if (gamepad && Array.isArray(gamepad.buttons)) {
      for (const buttonIndex in BUTTON_MAP) {
        const idx = Number(buttonIndex);
        const mappedId = BUTTON_MAP[idx];
        const element = document.getElementById(mappedId);
        if (!element) {
          continue;
        }
        const button = gamepad.buttons[idx];
        const isPressed = Boolean(button && (button.pressed || button.value > 0.35));
        element.classList.toggle("active", isPressed);
      }
    }

    rafId = window.requestAnimationFrame(updateButtons);
  };

  updateButtons();

  window.addEventListener("beforeunload", () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
  });
};
