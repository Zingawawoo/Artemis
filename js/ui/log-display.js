// Typewriter log sequence display.
// Caller provides an array of { speaker, text }. Resolves onComplete.

const TYPE_SPEED_CHARS_PER_SEC = 48;
const GAP_BETWEEN_LINES_MS = 420;

export class LogSequence {
  constructor() {
    this.root = document.getElementById("logPanel");
    this.speakerEl = document.getElementById("logSpeaker");
    this.textEl = document.getElementById("logText");
    this.hintEl = document.getElementById("logHint");
    this.active = false;
    this.queue = [];
    this.onComplete = null;
    this.typing = false;
    this.currentLine = null;
    this.frame = null;
    this.lineStartAt = 0;
    this.charsShown = 0;
    this.waitAfter = 0;

    this.onKey = this.handleKey.bind(this);
    window.addEventListener("keydown", this.onKey);
    if (this.root) {
      this.root.addEventListener("click", () => this.skipOrAdvance());
    }
  }

  play(lines, onComplete) {
    if (!this.root || !this.speakerEl || !this.textEl) {
      if (typeof onComplete === "function") onComplete();
      return;
    }
    this.queue = Array.isArray(lines) ? lines.slice() : [];
    this.onComplete = onComplete || null;
    this.active = true;
    this.root.classList.add("is-visible");
    this.root.setAttribute("aria-hidden", "false");
    this.showNextLine();
  }

  hide() {
    if (!this.root) return;
    this.root.classList.remove("is-visible");
    this.root.setAttribute("aria-hidden", "true");
    this.active = false;
  }

  handleKey(event) {
    if (!this.active) return;
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      this.skipOrAdvance();
    }
  }

  skipOrAdvance() {
    if (!this.active) return;
    if (this.typing && this.currentLine) {
      // Finish typing instantly.
      this.charsShown = this.currentLine.text.length;
      this.textEl.textContent = this.currentLine.text;
      this.typing = false;
      this.waitAfter = 0;
      return;
    }
    // Advance to next line.
    this.cancelFrame();
    this.showNextLine();
  }

  cancelFrame() {
    if (this.frame) {
      window.cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }

  showNextLine() {
    this.cancelFrame();
    if (!this.queue.length) {
      this.finish();
      return;
    }
    const line = this.queue.shift();
    this.currentLine = line;
    this.speakerEl.textContent = line.speaker || "";
    this.speakerEl.dataset.speaker = (line.speaker || "system").toLowerCase();
    this.textEl.textContent = "";
    this.charsShown = 0;
    this.typing = true;
    this.lineStartAt = performance.now();
    this.tick = this.tick.bind(this);
    this.frame = window.requestAnimationFrame(this.tick);

    if (this.hintEl) {
      this.hintEl.textContent = this.queue.length > 0 ? "SPACE / CLICK" : "SPACE TO CONTINUE";
    }
  }

  tick(now) {
    if (!this.typing || !this.currentLine) {
      this.frame = null;
      return;
    }
    const elapsedSec = (now - this.lineStartAt) / 1000;
    const target = Math.min(this.currentLine.text.length, Math.floor(elapsedSec * TYPE_SPEED_CHARS_PER_SEC));
    if (target !== this.charsShown) {
      this.charsShown = target;
      this.textEl.textContent = this.currentLine.text.slice(0, target);
    }
    if (target >= this.currentLine.text.length) {
      this.typing = false;
      this.waitAfter = GAP_BETWEEN_LINES_MS;
      this.frame = null;
      return;
    }
    this.frame = window.requestAnimationFrame(this.tick);
  }

  finish() {
    this.hide();
    this.currentLine = null;
    this.queue = [];
    if (typeof this.onComplete === "function") {
      const cb = this.onComplete;
      this.onComplete = null;
      cb();
    }
  }
}

let instance = null;
export const getLogSequence = () => {
  if (!instance) {
    instance = new LogSequence();
  }
  return instance;
};
