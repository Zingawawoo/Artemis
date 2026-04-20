import { VIEW_STATE_STORAGE_KEY } from "../config.js";
import { GAME_FLOW } from "../state/game-flow.js";

export const setupDebugRestartButton = () => {
  const button = document.getElementById("debugRestart");
  if (!button) {
    return;
  }

  button.addEventListener("click", () => {
    GAME_FLOW.resetting = true;
    try {
      window.localStorage.removeItem(VIEW_STATE_STORAGE_KEY);
    } catch (error) {
      // Ignore storage errors in debug flow.
    }
    window.location.reload();
  });
};
