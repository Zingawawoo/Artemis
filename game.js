import { setupDebugRestartButton } from "./js/ui/debug-restart.js";
import { SpaceScene } from "./js/scenes/space-scene.js";
import { runtimeState } from "./js/state/runtime.js";
import { updateViewportScale } from "./js/ui/viewport.js";
import { setupWasdThrustInput } from "./js/ui/wasd-thrust.js";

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
new Phaser.Game(config);
