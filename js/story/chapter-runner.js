// Drives chapter transitions: places waypoints, shows intro/logs,
// detects arrival, and advances to the next chapter.

import {
  STORY_STATE,
  advanceChapter,
  lockInput,
  markObjectiveReached,
  setPhase,
  setWaypointWorld,
  unlockInput
} from "./story-state.js";
import { getLogSequence } from "../ui/log-display.js";
import { fadeAmbienceTo, playAscension } from "../audio/audio-manager.js";
import { showEnding } from "../ui/ending.js";
import { FuelSystem } from "../systems/fuel.js";

const ARRIVAL_THRESHOLD_KM = 420;
const STRANDED_SPEED_KPS = 8;

export class ChapterRunner {
  constructor(scene) {
    this.scene = scene;
    this.logSequence = getLogSequence();
    this.introCompleted = false;
    this.arrivalProcessed = false;
    this.pendingChapter = null;
    this.fuel = new FuelSystem();
    this.fuelFailureActive = false;
    this.firedMidLogs = new Set();
    this.midLogActive = false;
  }

  beginChapter(chapter) {
    if (!chapter) return;
    this.pendingChapter = chapter;
    this.introCompleted = false;
    this.arrivalProcessed = false;
    this.firedMidLogs = new Set();
    this.midLogActive = false;
    this.fuelFailureActive = false;
    this.fuel.configure(chapter.fuelBudget || 150);

    // On chapter 1, reset pilot position so fresh playthroughs start from origin
    // regardless of any stale persistence from prior sessions.
    if (chapter.index === 1) {
      this.scene.playerPosition.x = 0;
      this.scene.playerPosition.y = 0;
      this.scene.playerPosition.z = 0;
      this.scene.currentVelX = 0;
      this.scene.currentVelZ = 0;
      this.scene.targetVelX = 0;
      this.scene.targetVelZ = 0;
      this.scene.currentSpeed = 0;
      this.scene.playerYawRad = 0;
      this.scene.headingTargetRad = 0;
    }

    lockInput();
    setPhase("chapter-intro");
    this.scene.applyChapterTheme(chapter);
    this.scene.hud.setChapter(chapter);
    this.placeWaypointForChapter(chapter);

    // Slight ambience bump during intro.
    fadeAmbienceTo(0.5);

    this.scene.hud.playChapterIntro(chapter, 2200, () => {
      // Play "preLogs" before allowing the pilot to fly.
      this.logSequence.play(chapter.preLogs, () => {
        this.introCompleted = true;
        setPhase("travel");
        unlockInput();
        this.scene.hud.show();
      });
    });
  }

  placeWaypointForChapter(chapter) {
    const scene = this.scene;
    const wp = chapter.waypoint || {};
    const distance = Math.max(1500, wp.distanceKm || 8000);
    const offsetX = wp.offsetX || 0;

    // Place waypoint ahead of player's current position along +Z, with a lateral offset.
    const world = {
      x: scene.playerPosition.x + offsetX,
      y: 0,
      z: scene.playerPosition.z + distance
    };
    setWaypointWorld(world);
    scene.waypointRenderer.setWaypoint(world, wp.kind, wp.color, wp.label);

    // For the final "orbit" and "ascension" chapters, pull the planet into position
    // just beyond the waypoint so it grows dramatically as the player arrives.
    if (wp.kind === "planet-orbit") {
      scene.planetPosition.x = scene.playerPosition.x + offsetX * 0.4;
      scene.planetPosition.y = 0;
      scene.planetPosition.z = scene.playerPosition.z + distance + 4200;
    } else if (wp.kind === "final") {
      scene.planetPosition.x = scene.playerPosition.x + offsetX * 0.2;
      scene.planetPosition.y = 0;
      scene.planetPosition.z = scene.playerPosition.z + distance + 6000;
    } else {
      // Keep planet distant so it stays as a ghostly reference.
      scene.planetPosition.x = scene.playerPosition.x + offsetX * 0.25;
      scene.planetPosition.y = 0;
      scene.planetPosition.z = scene.playerPosition.z + 80000 + Math.random() * 25000;
    }
  }

  handleArrival() {
    if (this.arrivalProcessed) return;
    if (!STORY_STATE.chapter) return;

    this.arrivalProcessed = true;
    markObjectiveReached();
    setPhase("arrival");
    lockInput();
    this.scene.beginArrivalEffect();

    const chapter = STORY_STATE.chapter;
    const isFinal = chapter.isFinal === true;

    // Kick the ascension music on the final chapter.
    if (isFinal) {
      playAscension(0.9);
      fadeAmbienceTo(0.15);
    }

    // Narrative refuel: buoy sync, wreck scavenge, colony resupply, etc.
    this.fuel.refuel();

    this.logSequence.play(chapter.arrivalLogs, () => {
      if (isFinal) {
        this.triggerEnding();
      } else {
        const nextChapter = advanceChapter();
        if (nextChapter) {
          this.beginChapter(nextChapter);
        } else {
          this.triggerEnding();
        }
      }
    });
  }

  checkFuelFailure(distanceKm) {
    if (this.fuelFailureActive) return false;
    if (STORY_STATE.phase !== "travel") return false;
    if (!this.fuel.depleted) return false;
    if (distanceKm <= ARRIVAL_THRESHOLD_KM) return false;
    if (this.scene.currentSpeed > STRANDED_SPEED_KPS) return false;
    this.triggerFuelFailure();
    return true;
  }

  triggerFuelFailure() {
    this.fuelFailureActive = true;
    this.fuel.markFailed();
    setPhase("stranded");
    lockInput();
    const chapter = STORY_STATE.chapter;
    if (this.scene && this.scene.beginStrandedState) {
      this.scene.beginStrandedState();
    }
    if (this.scene && this.scene.hud && this.scene.hud.showFuelFailure) {
      this.scene.hud.showFuelFailure();
    }
    window.setTimeout(() => {
      if (this.scene && this.scene.hud && this.scene.hud.hideFuelFailure) {
        this.scene.hud.hideFuelFailure();
      }
      if (this.scene && this.scene.endStrandedState) {
        this.scene.endStrandedState();
      }
      this.beginChapter(chapter);
    }, 3200);
  }

  triggerEnding() {
    setPhase("ending");
    lockInput();
    this.scene.waypointRenderer.clear();
    this.scene.beginEndingCinematic();

    // Delay ending screen so cinematic plays first.
    window.setTimeout(() => {
      showEnding();
      fadeAmbienceTo(0);
    }, 5400);
  }

  tick() {
    if (!STORY_STATE.chapter || STORY_STATE.phase !== "travel") {
      return null;
    }
    if (!this.introCompleted) {
      return null;
    }

    const scene = this.scene;
    const dx = STORY_STATE.waypointWorld.x - scene.playerPosition.x;
    const dz = STORY_STATE.waypointWorld.z - scene.playerPosition.z;
    const distance = Math.hypot(dx, dz);

    this.maybeFireMidLog(distance);

    if (this.checkFuelFailure(distance)) {
      return distance;
    }

    if (distance < ARRIVAL_THRESHOLD_KM && !this.arrivalProcessed) {
      this.handleArrival();
    }
    return distance;
  }

  maybeFireMidLog(remainingKm) {
    if (this.midLogActive) return;
    const chapter = STORY_STATE.chapter;
    if (!chapter || !Array.isArray(chapter.midLogs)) return;

    for (let i = 0; i < chapter.midLogs.length; i += 1) {
      const entry = chapter.midLogs[i];
      if (this.firedMidLogs.has(i)) continue;
      if (remainingKm <= entry.atRemainingKm) {
        this.firedMidLogs.add(i);
        this.midLogActive = true;
        lockInput();
        this.logSequence.play(entry.lines, () => {
          this.midLogActive = false;
          if (STORY_STATE.phase === "travel") {
            unlockInput();
          }
        });
        return;
      }
    }
  }

  getArrivalThresholdKm() {
    return ARRIVAL_THRESHOLD_KM;
  }
}
