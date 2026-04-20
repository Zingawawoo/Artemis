// Lightweight audio manager for Ambience (loop) and Ascension (one-shot climax).
// Browsers require a user gesture before audio can play; we lazily unlock.

const state = {
  ambience: null,
  ascension: null,
  unlocked: false,
  ambienceTargetVolume: 0,
  ambienceCurrentVolume: 0,
  ascensionTargetVolume: 0,
  ascensionCurrentVolume: 0,
  rafId: 0
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const ensureElements = () => {
  if (state.ambience) {
    return;
  }
  state.ambience = new Audio("assets/Ambience.mp3");
  state.ambience.loop = true;
  state.ambience.volume = 0;
  state.ambience.preload = "auto";

  state.ascension = new Audio("assets/Ascension.wav");
  state.ascension.loop = false;
  state.ascension.volume = 0;
  state.ascension.preload = "auto";
};

const tick = () => {
  const lerp = 0.04;
  if (state.ambience) {
    state.ambienceCurrentVolume += (state.ambienceTargetVolume - state.ambienceCurrentVolume) * lerp;
    state.ambience.volume = clamp(state.ambienceCurrentVolume, 0, 1);
    if (state.ambienceTargetVolume <= 0.001 && state.ambienceCurrentVolume < 0.002 && !state.ambience.paused) {
      state.ambience.pause();
    }
  }
  if (state.ascension) {
    state.ascensionCurrentVolume += (state.ascensionTargetVolume - state.ascensionCurrentVolume) * lerp;
    state.ascension.volume = clamp(state.ascensionCurrentVolume, 0, 1);
  }
  state.rafId = window.requestAnimationFrame(tick);
};

export const unlockAudio = () => {
  if (state.unlocked) {
    return;
  }
  state.unlocked = true;
  ensureElements();
  // A tiny silent play/pause primes the audio element on user gesture.
  state.ambience.play().catch(() => {});
  state.ambience.pause();
  state.ascension.play().catch(() => {});
  state.ascension.pause();
  if (!state.rafId) {
    state.rafId = window.requestAnimationFrame(tick);
  }
};

export const fadeAmbienceTo = (target) => {
  ensureElements();
  state.ambienceTargetVolume = clamp(target, 0, 1);
  if (target > 0 && state.ambience.paused) {
    state.ambience.play().catch(() => {});
  }
};

export const playAscension = (targetVolume = 0.85) => {
  ensureElements();
  try {
    state.ascension.currentTime = 0;
  } catch (err) {
    // Safari sometimes throws before metadata is loaded.
  }
  state.ascension.play().catch(() => {});
  state.ascensionTargetVolume = clamp(targetVolume, 0, 1);
};

export const fadeAscensionTo = (target) => {
  ensureElements();
  state.ascensionTargetVolume = clamp(target, 0, 1);
};

export const stopAll = () => {
  if (state.ambience) {
    state.ambience.pause();
    state.ambienceTargetVolume = 0;
    state.ambienceCurrentVolume = 0;
    state.ambience.volume = 0;
  }
  if (state.ascension) {
    state.ascension.pause();
    state.ascensionTargetVolume = 0;
    state.ascensionCurrentVolume = 0;
    state.ascension.volume = 0;
  }
};
