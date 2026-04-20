import { BASE_VIEWPORT_HEIGHT, BASE_VIEWPORT_WIDTH } from "../config.js";

export const updateViewportScale = () => {
  const widthRatio = window.innerWidth / BASE_VIEWPORT_WIDTH;
  const heightRatio = window.innerHeight / BASE_VIEWPORT_HEIGHT;
  const scale = Phaser.Math.Clamp(Math.min(widthRatio, heightRatio), 0.45, 1);
  document.documentElement.style.setProperty("--viewport-scale", scale.toFixed(4));
};
