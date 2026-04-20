export const setupHudSelector = () => {
  const selector = document.getElementById("hudSelector");
  if (!selector) {
    return;
  }

  const button = selector.querySelector(".selector-button");
  if (!button) {
    return;
  }

  const onOutsidePointerDown = (event) => {
    const target = event.target;
    if (target instanceof Node && !selector.contains(target)) {
      selector.classList.remove("active");
    }
  };

  button.addEventListener("click", (event) => {
    event.preventDefault();
    selector.classList.toggle("active");
  });

  window.addEventListener("pointerdown", onOutsidePointerDown, { passive: true });
};
