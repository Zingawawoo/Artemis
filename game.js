import { setupDebugRestartButton } from "./js/ui/debug-restart.js";
import { SpaceScene } from "./js/scenes/space-scene.js";
import { runtimeState } from "./js/state/runtime.js";
import { GAME_FLOW } from "./js/state/game-flow.js";
import { updateViewportScale } from "./js/ui/viewport.js";
import { setupWasdThrustInput } from "./js/ui/wasd-thrust.js";
import { setupTitleScreen } from "./js/ui/title-screen.js";
import { STORY_STATE } from "./js/story/story-state.js";
import { fadeAmbienceTo } from "./js/audio/audio-manager.js";

if (typeof Phaser === "undefined") {
  throw new Error("Phaser must be loaded before game.js");
}

document.body.classList.add("game-started");
setupDebugRestartButton();
runtimeState.flightInput = setupWasdThrustInput();

const config = {
  type: Phaser.AUTO,
  parent: "game",
  width: window.innerWidth,
  height: window.innerHeight,
  scene: [SpaceScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  render: {
    antialias: true,
    pixelArt: false,
    transparent: true
  }
};

updateViewportScale();
const game = new Phaser.Game(config);
runtimeState.phaserGame = game;

fadeAmbienceTo(0);

setupTitleScreen(() => {
  GAME_FLOW.started = true;
  const tryStart = () => {
    if (runtimeState.chapterRunner && STORY_STATE.chapter) {
      runtimeState.chapterRunner.beginChapter(STORY_STATE.chapter);
      return true;
    }
    return false;
  };
  if (!tryStart()) {
    const poll = window.setInterval(() => {
      if (tryStart()) {
        window.clearInterval(poll);
      }
    }, 50);
  }
});
