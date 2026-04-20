// Objective HUD: chapter title, current objective, distance to waypoint,
// off-screen directional arrow, and chapter intro overlay.

import { STORY_STATE } from "../story/story-state.js";

const fmtKm = (km) => {
  if (!Number.isFinite(km)) return "--";
  if (km >= 1000) return `${(km / 1000).toFixed(1)}k km`;
  return `${Math.max(0, Math.round(km))} km`;
};

const fmtKps = (kps) => {
  if (!Number.isFinite(kps)) return "--";
  return `${kps.toFixed(1)} km/s`;
};

export class ObjectiveHud {
  constructor() {
    this.root = document.getElementById("objectiveHud");
    this.chapterNum = document.getElementById("chapterNumber");
    this.chapterTitle = document.getElementById("chapterTitle");
    this.objectiveText = document.getElementById("objectiveText");
    this.distanceText = document.getElementById("objectiveDistance");
    this.speedText = document.getElementById("objectiveSpeed");
    this.arrow = document.getElementById("objectiveArrow");
    this.overlay = document.getElementById("chapterOverlay");
    this.overlayNum = document.getElementById("chapterOverlayNumber");
    this.overlayTitle = document.getElementById("chapterOverlayTitle");
    this.overlaySub = document.getElementById("chapterOverlaySub");
    this.fuelGauge = document.getElementById("fuelGauge");
    this.fuelFill = document.getElementById("fuelGaugeFill");
    this.fuelValue = document.getElementById("fuelGaugeValue");
    this.fuelCritical = document.getElementById("fuelGaugeCritical");
    this.fuelFailOverlay = document.getElementById("fuelFailOverlay");
  }

  showFuelFailure() {
    if (this.fuelFailOverlay) {
      this.fuelFailOverlay.classList.add("is-visible");
      this.fuelFailOverlay.setAttribute("aria-hidden", "false");
    }
  }

  hideFuelFailure() {
    if (this.fuelFailOverlay) {
      this.fuelFailOverlay.classList.remove("is-visible");
      this.fuelFailOverlay.setAttribute("aria-hidden", "true");
    }
  }

  show() {
    if (this.root) this.root.classList.add("is-visible");
  }

  hide() {
    if (this.root) this.root.classList.remove("is-visible");
  }

  setChapter(chapter) {
    if (!chapter) return;
    if (this.chapterNum) this.chapterNum.textContent = `CH ${String(chapter.index).padStart(2, "0")}`;
    if (this.chapterTitle) this.chapterTitle.textContent = chapter.title;
    if (this.objectiveText) this.objectiveText.textContent = chapter.objective;
    const accent = chapter.accentColor || "#7ec8ff";
    document.documentElement.style.setProperty("--chapter-accent", accent);
    document.documentElement.style.setProperty("--chapter-tint", chapter.ambientTint || "rgba(32,60,92,0.22)");
    if (typeof chapter.hue === "number") {
      document.documentElement.style.setProperty("--chapter-hue", `${chapter.hue}`);
    }
  }

  playChapterIntro(chapter, durationMs, onDone) {
    if (!this.overlay) {
      if (onDone) onDone();
      return;
    }
    if (this.overlayNum) this.overlayNum.textContent = `CHAPTER ${chapter.index}`;
    if (this.overlayTitle) this.overlayTitle.textContent = chapter.title;
    if (this.overlaySub) this.overlaySub.textContent = chapter.subtitle || "";
    this.overlay.classList.remove("is-exit");
    this.overlay.classList.add("is-visible");
    window.setTimeout(() => {
      this.overlay.classList.add("is-exit");
      window.setTimeout(() => {
        this.overlay.classList.remove("is-visible");
        this.overlay.classList.remove("is-exit");
        if (typeof onDone === "function") onDone();
      }, 700);
    }, durationMs);
  }

  update({ distanceKm, speedKps, screenOffsetX, screenOffsetY, screenWidth, screenHeight, onScreen, arrived, fuelPercent, fuelDepleted }) {
    if (!STORY_STATE.chapter) return;

    if (this.distanceText) this.distanceText.textContent = fmtKm(distanceKm);
    if (this.speedText) this.speedText.textContent = fmtKps(speedKps);

    if (this.root) {
      this.root.classList.toggle("is-arrived", !!arrived);
      this.root.classList.toggle("is-close", !arrived && distanceKm < 2800);
    }

    const pct = Number.isFinite(fuelPercent) ? Math.max(0, Math.min(1, fuelPercent)) : 1;
    if (this.fuelFill) {
      this.fuelFill.style.setProperty("--fuel-pct", pct.toFixed(4));
    }
    if (this.fuelValue) {
      this.fuelValue.textContent = `${Math.round(pct * 100)}%`;
    }
    if (this.fuelGauge) {
      this.fuelGauge.classList.toggle("is-critical", pct < 0.2 && !fuelDepleted);
      this.fuelGauge.classList.toggle("is-depleted", !!fuelDepleted);
    }
    if (this.fuelCritical) {
      this.fuelCritical.classList.toggle("is-visible", pct < 0.2);
    }

    if (this.arrow) {
      // Compute a position along the screen edge pointing toward the waypoint.
      const cx = screenWidth * 0.5;
      const cy = screenHeight * 0.5;
      const tx = cx + screenOffsetX;
      const ty = cy + screenOffsetY;
      const dx = tx - cx;
      const dy = ty - cy;
      const angle = Math.atan2(dy, dx);
      const edgeMargin = 110;
      const maxX = cx - edgeMargin;
      const maxY = cy - edgeMargin;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const scale = Math.min(
        Math.abs(maxX / (cos || 0.0001)),
        Math.abs(maxY / (sin || 0.0001))
      );
      const ex = cx + cos * scale;
      const ey = cy + sin * scale;

      if (onScreen) {
        this.arrow.classList.add("is-onscreen");
        this.arrow.style.setProperty("--arrow-x", `${tx.toFixed(1)}px`);
        this.arrow.style.setProperty("--arrow-y", `${ty.toFixed(1)}px`);
        this.arrow.style.setProperty("--arrow-rot", `${((angle * 180) / Math.PI).toFixed(1)}deg`);
      } else {
        this.arrow.classList.remove("is-onscreen");
        this.arrow.style.setProperty("--arrow-x", `${ex.toFixed(1)}px`);
        this.arrow.style.setProperty("--arrow-y", `${ey.toFixed(1)}px`);
        this.arrow.style.setProperty("--arrow-rot", `${((angle * 180) / Math.PI).toFixed(1)}deg`);
      }
    }
  }
}
