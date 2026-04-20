import { GAME_FLOW } from "../state/game-flow.js";

export const setupHudFlightControl = () => {
  const stickCard = document.getElementById("mapCard");
  const stickZone = document.getElementById("controlZone");
  const throttleCard = document.getElementById("throttleCard");
  const throttleZone = document.getElementById("throttleZone");
  const throttleReadout = document.getElementById("throttleReadout");
  const state = {
    x: 0,
    y: 0,
    throttle: 0,
    boost: false,
    stickActive: false,
    throttleActive: false
  };

  if (!stickCard || !stickZone || !throttleCard || !throttleZone) {
    return state;
  }

  let stickPointerId = null;
  let stickRangeX = 26;
  let stickRangeY = 22;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  let targetRX = 0;
  let targetRY = 0;
  let currentRX = 0;
  let currentRY = 0;
  let targetTX = 0;
  let targetTY = 0;
  let currentTX = 0;
  let currentTY = 0;

  let targetThrottle = 0;
  let currentThrottle = 0;
  let rafId = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const refreshStickRange = () => {
    const rect = stickZone.getBoundingClientRect();
    stickRangeX = Math.max(20, rect.width * 0.22);
    stickRangeY = Math.max(18, rect.height * 0.22);
  };

  const updateThrottleReadout = (throttle) => {
    if (!throttleReadout) {
      return;
    }

    if (throttle >= 0.98) {
      throttleReadout.textContent = "MAX";
    } else if (throttle >= 0.66) {
      throttleReadout.textContent = "HIGH";
    } else if (throttle >= 0.33) {
      throttleReadout.textContent = "CRUISE+";
    } else {
      throttleReadout.textContent = "CRUISE";
    }
  };

  const setStickFromClient = (clientX, clientY) => {
    const rect = stickZone.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;

    let nx = relX * 2 - 1;
    let ny = relY * 2 - 1;
    const length = Math.hypot(nx, ny);

    if (length > 1) {
      nx /= length;
      ny /= length;
    }

    nx = clamp(nx, -1, 1);
    ny = clamp(ny, -1, 1);

    targetX = nx;
    targetY = ny;
    targetRX = -ny * 8;
    targetRY = nx * 11;
    targetTX = nx * 2.4;
    targetTY = ny * 1.8;

    stickCard.style.setProperty("--glow-x", `${(relX * 100).toFixed(2)}%`);
    stickCard.style.setProperty("--glow-y", `${(relY * 100).toFixed(2)}%`);
  };

  const neutralizeStick = () => {
    targetX = 0;
    targetY = 0;
    targetRX = 0;
    targetRY = 0;
    targetTX = 0;
    targetTY = 0;
    state.stickActive = false;
    stickCard.style.setProperty("--glow-x", "50%");
    stickCard.style.setProperty("--glow-y", "50%");
  };

  const endStickDrag = (event) => {
    if (stickPointerId === null) {
      return;
    }

    if (event && event.pointerId !== undefined && event.pointerId !== stickPointerId) {
      return;
    }

    stickPointerId = null;
    neutralizeStick();
  };

  let throttleIncreaseHeld = false;
  let previousTickAt = performance.now();

  const onKeyDown = (event) => {
    if (event.code === "KeyW") {
      throttleIncreaseHeld = true;
    }
  };

  const onKeyUp = (event) => {
    if (event.code === "KeyW") {
      throttleIncreaseHeld = false;
    }
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const animate = (now = performance.now()) => {
    const elapsed = Math.min(0.05, Math.max(0, (now - previousTickAt) / 1000));
    previousTickAt = now;

    if (GAME_FLOW.started) {
      if (throttleIncreaseHeld) {
        targetThrottle = clamp(targetThrottle + elapsed * 0.62, 0, 1);
        state.throttleActive = true;
      } else {
        targetThrottle = clamp(targetThrottle - elapsed * 0.24, 0, 1);
        state.throttleActive = false;
      }
    } else {
      targetThrottle = 0;
      state.throttleActive = false;
    }

    currentX += (targetX - currentX) * 0.18;
    currentY += (targetY - currentY) * 0.18;
    currentRX += (targetRX - currentRX) * 0.14;
    currentRY += (targetRY - currentRY) * 0.14;
    currentTX += (targetTX - currentTX) * 0.14;
    currentTY += (targetTY - currentTY) * 0.14;
    currentThrottle += (targetThrottle - currentThrottle) * 0.2;

    state.x = currentX;
    state.y = currentY;
    state.throttle = currentThrottle;
    state.boost = currentThrottle > 0.96;

    stickCard.style.setProperty("--rx", `${currentRX.toFixed(2)}deg`);
    stickCard.style.setProperty("--ry", `${currentRY.toFixed(2)}deg`);
    stickCard.style.setProperty("--tx", `${currentTX.toFixed(2)}px`);
    stickCard.style.setProperty("--ty", `${currentTY.toFixed(2)}px`);
    stickCard.style.setProperty("--stick-x", `${(currentX * stickRangeX).toFixed(2)}px`);
    stickCard.style.setProperty("--stick-y", `${(currentY * stickRangeY).toFixed(2)}px`);
    stickCard.classList.toggle("is-engaged", state.stickActive);

    throttleCard.style.setProperty("--throttle-pos", `${currentThrottle.toFixed(3)}`);
    throttleCard.style.setProperty("--throttle-glow", `${(0.2 + currentThrottle * 0.8).toFixed(3)}`);
    throttleCard.classList.toggle("is-engaged", state.throttleActive || currentThrottle > 0.02);
    updateThrottleReadout(currentThrottle);

    rafId = window.requestAnimationFrame(animate);
  };

  stickZone.addEventListener("pointerdown", (event) => {
    if (!GAME_FLOW.started) {
      return;
    }
    stickPointerId = event.pointerId;
    if (stickZone.setPointerCapture) {
      stickZone.setPointerCapture(event.pointerId);
    }
    state.stickActive = true;
    setStickFromClient(event.clientX, event.clientY);
    event.preventDefault();
  });

  stickZone.addEventListener("pointermove", (event) => {
    if (stickPointerId !== event.pointerId) {
      return;
    }
    setStickFromClient(event.clientX, event.clientY);
  });

  stickZone.addEventListener("pointerup", endStickDrag);
  stickZone.addEventListener("pointercancel", endStickDrag);
  stickZone.addEventListener("lostpointercapture", endStickDrag);

  window.addEventListener("blur", () => {
    throttleIncreaseHeld = false;
    targetThrottle = 0;
    endStickDrag();
  });
  window.addEventListener("resize", refreshStickRange);

  refreshStickRange();
  updateThrottleReadout(currentThrottle);
  animate();

  window.addEventListener("beforeunload", () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
    }
  });

  return state;
};
