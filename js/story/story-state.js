import { CHAPTERS } from "./story-content.js";

const LISTENERS = new Set();

export const STORY_STATE = {
  phase: "title", // "title" | "chapter-intro" | "travel" | "arrival" | "chapter-end" | "ending"
  chapterIndex: 0,
  chapter: null,
  objectiveReached: false,
  waypointWorld: { x: 0, y: 0, z: 0 },
  input: { locked: true }, // locked during logs / transitions
  startedAt: 0
};

export const onStoryChange = (listener) => {
  LISTENERS.add(listener);
  return () => LISTENERS.delete(listener);
};

const emit = (eventName, payload) => {
  LISTENERS.forEach((fn) => {
    try {
      fn(eventName, payload);
    } catch (err) {
      console.error("story listener failed", err);
    }
  });
};

export const getCurrentChapter = () => STORY_STATE.chapter;
export const getTotalChapters = () => CHAPTERS.length;

export const setPhase = (phase) => {
  STORY_STATE.phase = phase;
  emit("phase", phase);
};

export const lockInput = () => {
  STORY_STATE.input.locked = true;
  emit("input", { locked: true });
};

export const unlockInput = () => {
  STORY_STATE.input.locked = false;
  emit("input", { locked: false });
};

export const setWaypointWorld = (position) => {
  STORY_STATE.waypointWorld.x = position.x;
  STORY_STATE.waypointWorld.y = position.y;
  STORY_STATE.waypointWorld.z = position.z;
  STORY_STATE.objectiveReached = false;
  emit("waypoint", position);
};

export const markObjectiveReached = () => {
  if (STORY_STATE.objectiveReached) {
    return;
  }
  STORY_STATE.objectiveReached = true;
  emit("arrival", STORY_STATE.chapter);
};

export const beginStory = () => {
  STORY_STATE.phase = "chapter-intro";
  STORY_STATE.chapterIndex = 0;
  STORY_STATE.chapter = CHAPTERS[0];
  STORY_STATE.startedAt = performance.now();
  emit("start", STORY_STATE.chapter);
};

export const advanceChapter = () => {
  const nextIndex = STORY_STATE.chapterIndex + 1;
  if (nextIndex >= CHAPTERS.length) {
    STORY_STATE.phase = "ending";
    emit("ending");
    return null;
  }
  STORY_STATE.chapterIndex = nextIndex;
  STORY_STATE.chapter = CHAPTERS[nextIndex];
  STORY_STATE.phase = "chapter-intro";
  emit("chapter", STORY_STATE.chapter);
  return STORY_STATE.chapter;
};

export const resetStory = () => {
  STORY_STATE.phase = "title";
  STORY_STATE.chapterIndex = 0;
  STORY_STATE.chapter = null;
  STORY_STATE.objectiveReached = false;
  STORY_STATE.input.locked = true;
  emit("reset");
};
