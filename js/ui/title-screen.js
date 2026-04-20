import { beginStory, STORY_STATE } from "../story/story-state.js";
import { fadeAmbienceTo, unlockAudio } from "../audio/audio-manager.js";
import { VIEW_STATE_STORAGE_KEY } from "../config.js";

export const setupTitleScreen = (onStart) => {
  const overlay = document.getElementById("titleScreen");
  const startBtn = document.getElementById("titleStartBtn");
  const resumeBtn = document.getElementById("titleResumeBtn");

  if (!overlay || !startBtn) {
    return;
  }

  const show = () => {
    overlay.classList.remove("is-hidden");
    overlay.setAttribute("aria-hidden", "false");
  };

  const hide = () => {
    overlay.classList.add("is-hidden");
    overlay.setAttribute("aria-hidden", "true");
  };

  const beginNew = () => {
    // Fresh run: wipe any persisted flight state so the ship starts at origin.
    try {
      window.localStorage.removeItem(VIEW_STATE_STORAGE_KEY);
    } catch (err) {
      // Ignore storage errors.
    }
    unlockAudio();
    fadeAmbienceTo(0.45);
    hide();
    beginStory();
    if (typeof onStart === "function") {
      onStart({ resumed: false });
    }
  };

  const resumeExisting = () => {
    unlockAudio();
    fadeAmbienceTo(0.45);
    hide();
    if (typeof onStart === "function") {
      onStart({ resumed: true });
    }
  };

  startBtn.addEventListener("click", beginNew);
  if (resumeBtn) {
    resumeBtn.addEventListener("click", resumeExisting);
  }

  const onKey = (event) => {
    if (STORY_STATE.phase !== "title") {
      return;
    }
    if (event.code === "Enter" || event.code === "Space") {
      event.preventDefault();
      beginNew();
    }
  };
  window.addEventListener("keydown", onKey);

  show();
};
