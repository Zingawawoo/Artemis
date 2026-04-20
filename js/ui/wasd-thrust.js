export const setupWasdThrustInput = () => {
  const state = {
    x: 0,
    z: 0,
    active: false
  };

  const keys = {
    KeyW: false,
    KeyA: false,
    KeyS: false,
    KeyD: false
  };

  const refreshState = () => {
    const rawX = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const rawZ = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    let x = rawX;
    let z = rawZ;
    const length = Math.hypot(x, z);

    if (length > 1) {
      x /= length;
      z /= length;
    }

    state.x = x;
    state.z = z;
    state.active = length > 0;
  };

  const onKeyDown = (event) => {
    if (!(event.code in keys)) {
      return;
    }
    keys[event.code] = true;
    refreshState();
    event.preventDefault();
  };

  const onKeyUp = (event) => {
    if (!(event.code in keys)) {
      return;
    }
    keys[event.code] = false;
    refreshState();
    event.preventDefault();
  };

  const onBlur = () => {
    keys.KeyW = false;
    keys.KeyA = false;
    keys.KeyS = false;
    keys.KeyD = false;
    refreshState();
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  window.addEventListener("beforeunload", () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  });

  refreshState();
  return state;
};
