import { ENDING } from "../story/story-content.js";
import { VIEW_STATE_STORAGE_KEY } from "../config.js";

export const showEnding = () => {
  const overlay = document.getElementById("endingScreen");
  const tagline = document.getElementById("endingTagline");
  const line1 = document.getElementById("endingLineOne");
  const line2 = document.getElementById("endingLineTwo");
  const creditsList = document.getElementById("endingCredits");

  if (!overlay || !tagline || !line1 || !line2 || !creditsList) {
    return;
  }

  tagline.textContent = ENDING.tagline;
  line1.textContent = ENDING.lineOne;
  line2.textContent = ENDING.lineTwo;
  creditsList.innerHTML = "";
  ENDING.credits.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    creditsList.appendChild(li);
  });

  overlay.classList.add("is-visible");
  overlay.setAttribute("aria-hidden", "false");

  const onKey = (event) => {
    if (event.code === "KeyR") {
      event.preventDefault();
      try {
        window.localStorage.removeItem(VIEW_STATE_STORAGE_KEY);
      } catch (e) {
        // ignore
      }
      window.location.reload();
    }
  };
  window.addEventListener("keydown", onKey, { once: false });
};
