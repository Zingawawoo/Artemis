import {
  BASE_VIEWPORT_HEIGHT,
  BASE_VIEWPORT_WIDTH,
  BOOST_SPEED,
  MAP_BASE_RANGE_KM,
  MIN_SPEED,
  OVERLAY_STAR_COUNT,
  PLANET_ART_SCALE_BIAS,
  PLANET_COUNTER_SPIN_DPS,
  PLANET_MAX_SCALE,
  PLANET_MIN_SCALE,
  PLANET_RENDER_RADIUS_KM,
  PLANET_START_DISTANCE_KM,
  PLAYER_MAX_PITCH_RAD,
  PLAYER_PITCH_RATE_RAD,
  PLAYER_YAW_RATE_RAD,
  STAR_COUNT
} from "../config.js";
import { writePersistedViewState, readPersistedViewState } from "../persistence/view-state.js";
import { GAME_FLOW } from "../state/game-flow.js";
import { runtimeState } from "../state/runtime.js";
import { updateViewportScale } from "../ui/viewport.js";
import { toFinite } from "../utils/number.js";
import { ObjectiveHud } from "../ui/objective-hud.js";
import { WaypointRenderer } from "../world/waypoint-renderer.js";
import { ChapterRunner } from "../story/chapter-runner.js";
import { STORY_STATE } from "../story/story-state.js";

export class SpaceScene extends Phaser.Scene {
  constructor() {
    super("SpaceScene");

    this.targetYaw = 0;
    this.targetPitch = 0;
    this.currentYaw = 0;
    this.currentPitch = 0;
    this.currentSpeed = MIN_SPEED;
    this.targetSpeed = MIN_SPEED;
    this.currentVelX = 0;
    this.currentVelZ = 0;
    this.targetVelX = 0;
    this.targetVelZ = 0;
    this.boostAmount = 0;
    this.stars = [];
    this.overlayStars = [];
    this.starTime = 0;
    this.field = { x: 900, y: 520, z: 2100 };
    this.fov = 700;
    this.gameWidth = 0;
    this.gameHeight = 0;
    this.centerX = 0;
    this.centerY = 0;
    this.planetBackdrop = null;
    this.orbitalBreakOverlay = null;
    this.spaceParallaxRoot = null;
    this.hudParallaxNodes = [];
    this.coordMapField = null;
    this.coordMapPlayer = null;
    this.coordMapPlanet = null;
    this.coordMapHeading = null;
    this.coordMapReadout = null;
    this.coordMapPaddingPx = 12;
    this.planetCounterSpinDeg = 0;
    this.planetFarDistance = PLANET_START_DISTANCE_KM;
    this.planetNearDistance = 120;
    this.playerPosition = { x: 0, y: 0, z: 0 };
    this.playerYawRad = 0;
    this.playerPitchRad = 0;
    this.headingTargetRad = 0;
    this.planetPosition = { x: 0, y: 0, z: this.planetFarDistance };
    this.planetDistance = this.planetFarDistance;
    this.planetScale = 1;
    this.planetScreenX = 0;
    this.planetScreenY = 0;
    this.prevPlanetProjectedX = 0;
    this.prevPlanetProjectedY = 0;
    this.planetFrameDeltaX = 0;
    this.planetFrameDeltaY = 0;
    this.hasPlanetProjection = false;
    this.lookTargetX = 0;
    this.lookTargetY = 0;
    this.lookCurrentX = 0;
    this.lookCurrentY = 0;
    this.spaceParallaxX = 0;
    this.spaceParallaxY = 0;
    this.spaceParallaxRollDeg = 0;
    this.orbitBreakAmount = 0;
    this.orbitBreakShakeSeed = 0;
    this.persistedState = readPersistedViewState();
    this.lastPersistAt = 0;
    this.persistIntervalMs = 2500;
    this.beforeUnloadHandler = null;
    this.visibilityHandler = null;
    this.windowResizeHandler = null;
    this.pointerMoveHandler = null;
    this.pointerLeaveHandler = null;

    this.hud = null;
    this.waypointRenderer = null;
    this.chapterRunner = null;
    this.arrivalFlashAmount = 0;
    this.endingCinematic = { active: false, t: 0, duration: 5.4 };
    this.chapterAccentRgb = { r: 126, g: 200, b: 255 };
  }

  create() {
    this.graphics = this.add.graphics();
    this.graphics.setDepth(2);

    this.planetBackdrop = document.querySelector(".planet-backdrop");
    this.orbitalBreakOverlay = document.querySelector(".orbital-break-overlay");
    this.spaceParallaxRoot = document.querySelector(".space-parallax");
    this.hudParallaxNodes = Array.from(document.querySelectorAll(".windshield-layer"));
    this.coordMapField = document.getElementById("coordMapField");
    this.coordMapPlayer = document.getElementById("coordMapPlayer");
    this.coordMapPlanet = document.getElementById("coordMapPlanet");
    this.coordMapHeading = document.getElementById("coordMapHeading");
    this.coordMapReadout = document.getElementById("coordMapReadout");

    this.scale.on("resize", this.handleResize, this);
    this.handleResize({ width: this.scale.width, height: this.scale.height });
    this.buildStars();
    this.restorePersistentState();
    this.updateSpaceBackdropParallax(1 / 60, 0, 0, true);
    this.updateOrbitBreakOverlay(1 / 60, 0, this.planetScreenX, this.planetScreenY, true);
    this.updateCoordinateMap();

    this.hud = new ObjectiveHud();
    this.waypointRenderer = new WaypointRenderer(this);
    this.chapterRunner = new ChapterRunner(this);
    runtimeState.chapterRunner = this.chapterRunner;
    runtimeState.spaceScene = this;

    this.beforeUnloadHandler = () => {
      this.persistViewState(true);
    };
    this.visibilityHandler = () => {
      if (document.visibilityState === "hidden") {
        this.persistViewState(true);
      }
    };
    this.windowResizeHandler = () => {
      updateViewportScale();
    };
    this.pointerMoveHandler = null;
    this.pointerLeaveHandler = null;

    window.addEventListener("beforeunload", this.beforeUnloadHandler);
    document.addEventListener("visibilitychange", this.visibilityHandler);
    window.addEventListener("resize", this.windowResizeHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.persistViewState(true);
      if (this.beforeUnloadHandler) {
        window.removeEventListener("beforeunload", this.beforeUnloadHandler);
      }
      if (this.visibilityHandler) {
        document.removeEventListener("visibilitychange", this.visibilityHandler);
      }
      if (this.windowResizeHandler) {
        window.removeEventListener("resize", this.windowResizeHandler);
      }
      if (this.pointerMoveHandler) {
        window.removeEventListener("pointermove", this.pointerMoveHandler);
      }
      if (this.pointerLeaveHandler) {
        window.removeEventListener("pointerleave", this.pointerLeaveHandler);
      }
    });
  }

  handleResize(gameSize) {
    const prevWidth = this.gameWidth || Math.max(1, gameSize.width);
    const prevHeight = this.gameHeight || Math.max(1, gameSize.height);
    const prevFieldX = this.field.x || 1;
    const prevFieldY = this.field.y || 1;

    this.gameWidth = Math.max(1, gameSize.width);
    this.gameHeight = Math.max(1, gameSize.height);
    this.centerX = this.gameWidth * 0.5;
    this.centerY = this.gameHeight * 0.5;
    this.fov = Math.min(this.gameWidth, this.gameHeight) * 0.92;

    this.field.x = this.gameWidth * 0.88;
    this.field.y = this.gameHeight * 0.56;

    const widthScale = this.gameWidth / prevWidth;
    const heightScale = this.gameHeight / prevHeight;
    const fieldScaleX = this.field.x / prevFieldX;
    const fieldScaleY = this.field.y / prevFieldY;

    if (this.stars.length) {
      for (let i = 0; i < this.stars.length; i += 1) {
        const star = this.stars[i];
        star.x *= fieldScaleX;
        star.y *= fieldScaleY;
      }
    }

    if (!this.overlayStars.length) {
      this.buildOverlayStars();
    } else {
      for (let i = 0; i < this.overlayStars.length; i += 1) {
        const star = this.overlayStars[i];
        star.x = Phaser.Math.Clamp(star.x * widthScale, -20, this.gameWidth + 20);
        star.y = Phaser.Math.Clamp(star.y * heightScale, -20, this.gameHeight + 20);
      }
    }
  }

  buildStars() {
    this.stars.length = 0;
    for (let i = 0; i < STAR_COUNT; i += 1) {
      this.stars.push(this.createStar(true));
    }
  }

  buildOverlayStars() {
    this.overlayStars.length = 0;

    for (let i = 0; i < OVERLAY_STAR_COUNT; i += 1) {
      this.overlayStars.push({
        x: Phaser.Math.FloatBetween(0, this.gameWidth),
        y: Phaser.Math.FloatBetween(0, this.gameHeight),
        size: Phaser.Math.FloatBetween(0.45, 1.45),
        alpha: Phaser.Math.FloatBetween(0.25, 0.92),
        speed: Phaser.Math.FloatBetween(0.6, 1.4)
      });
    }
  }

  respawnOverlayStar(star) {
    star.x = Phaser.Math.FloatBetween(0, this.gameWidth);
    star.y = Phaser.Math.FloatBetween(0, this.gameHeight);
  }

  createStar(randomDepth) {
    return {
      x: Phaser.Math.FloatBetween(-this.field.x, this.field.x),
      y: Phaser.Math.FloatBetween(-this.field.y, this.field.y),
      z: randomDepth ? Phaser.Math.FloatBetween(8, this.field.z) : this.field.z,
      speedFactor: Phaser.Math.FloatBetween(0.7, 1.9),
      baseSize: Phaser.Math.FloatBetween(0.5, 1.5),
      r: Phaser.Math.Between(198, 236),
      g: Phaser.Math.Between(215, 248),
      b: 255
    };
  }

  resetStar(star, randomDepth) {
    star.x = Phaser.Math.FloatBetween(-this.field.x, this.field.x);
    star.y = Phaser.Math.FloatBetween(-this.field.y, this.field.y);
    star.z = randomDepth ? Phaser.Math.FloatBetween(8, this.field.z) : this.field.z;
    star.speedFactor = Phaser.Math.FloatBetween(0.7, 1.9);
    star.baseSize = Phaser.Math.FloatBetween(0.5, 1.5);
  }

  getPlanetScaleFromDistance(distance) {
    const focalPx = Math.max(1, this.fov);
    const distanceToCenterKm = Math.max(distance, PLANET_RENDER_RADIUS_KM + 1);
    const ratio = Phaser.Math.Clamp(PLANET_RENDER_RADIUS_KM / distanceToCenterKm, 0, 0.999999);
    const angularRadiusRad = Math.asin(ratio);
    const projectedDiameterPx = 2 * focalPx * Math.tan(angularRadiusRad);
    const baseDiameterPx = 210 * this.getViewportScaleForRender();
    const physicallyBasedScale = (projectedDiameterPx / Math.max(1, baseDiameterPx)) * PLANET_ART_SCALE_BIAS;

    return Phaser.Math.Clamp(physicallyBasedScale, PLANET_MIN_SCALE, PLANET_MAX_SCALE);
  }

  getViewportScaleForRender() {
    const widthRatio = this.gameWidth / BASE_VIEWPORT_WIDTH;
    const heightRatio = this.gameHeight / BASE_VIEWPORT_HEIGHT;
    return Phaser.Math.Clamp(Math.min(widthRatio, heightRatio), 0.45, 1);
  }

  getWorldSpeedPerSecond() {
    return Phaser.Math.Clamp(Math.hypot(this.currentVelX, this.currentVelZ), MIN_SPEED, BOOST_SPEED);
  }

  getCameraBasis() {
    const yaw = this.playerYawRad;
    const pitch = this.playerPitchRad;
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    return {
      forward: {
        x: sinYaw * cosPitch,
        y: sinPitch,
        z: cosYaw * cosPitch
      },
      right: {
        x: cosYaw,
        y: 0,
        z: -sinYaw
      },
      up: {
        x: -sinYaw * sinPitch,
        y: cosPitch,
        z: -cosYaw * sinPitch
      }
    };
  }

  projectWorldPointToScreenOffset(point) {
    const relX = point.x - this.playerPosition.x;
    const relY = point.y - this.playerPosition.y;
    const relZ = point.z - this.playerPosition.z;
    const basis = this.getCameraBasis();

    const camX = relX * basis.right.x + relY * basis.right.y + relZ * basis.right.z;
    const camY = relX * basis.up.x + relY * basis.up.y + relZ * basis.up.z;
    const camZRaw = relX * basis.forward.x + relY * basis.forward.y + relZ * basis.forward.z;
    const camZ = Math.max(1, camZRaw);
    const offsetX = (camX / camZ) * this.fov;
    const offsetY = (-camY / camZ) * this.fov;

    return {
      x: Phaser.Math.Clamp(offsetX, -this.gameWidth * 0.7, this.gameWidth * 0.7),
      y: Phaser.Math.Clamp(offsetY, -this.gameHeight * 0.7, this.gameHeight * 0.7),
      distance: Math.hypot(relX, relY, relZ)
    };
  }

  updatePlayerWorldPosition(dt) {
    if (this.currentSpeed <= 0.001) {
      return;
    }

    this.playerPosition.x += this.currentVelX * dt;
    this.playerPosition.z += this.currentVelZ * dt;
  }

  updateCameraOrientation(dt) {
    const lookPitchLimitRad = PLAYER_MAX_PITCH_RAD * 0.28;
    const targetYaw = Number.isFinite(this.headingTargetRad)
      ? Phaser.Math.Angle.Wrap(this.headingTargetRad)
      : this.playerYawRad;
    const targetPitch = Phaser.Math.Clamp(this.lookCurrentY, -1, 1) * lookPitchLimitRad;
    const yawBlend = Math.min(1, dt * (PLAYER_YAW_RATE_RAD * 48));
    this.playerYawRad = Phaser.Math.Angle.Wrap(
      this.playerYawRad + Phaser.Math.Angle.Wrap(targetYaw - this.playerYawRad) * yawBlend
    );

    const pitchBlend = Math.min(1, dt * (PLAYER_PITCH_RATE_RAD * 38));
    this.playerPitchRad = Phaser.Math.Clamp(
      this.playerPitchRad + (targetPitch - this.playerPitchRad) * pitchBlend,
      -PLAYER_MAX_PITCH_RAD,
      PLAYER_MAX_PITCH_RAD
    );
  }

  wrapParallaxValue(value, span) {
    const safeSpan = Math.max(1, span);
    const half = safeSpan * 0.5;
    return ((((value + half) % safeSpan) + safeSpan) % safeSpan) - half;
  }

  updateSpaceBackdropParallax(dt, yawDelta, pitchDelta, immediate) {
    if (!this.spaceParallaxRoot) {
      return;
    }

    const targetX = Phaser.Math.Clamp(
      -this.wrapParallaxValue(this.playerPosition.x * 0.02, 360) -
        this.playerYawRad * 36 -
        (this.currentVelX / BOOST_SPEED) * 26,
      -200,
      200
    );
    const targetY = Phaser.Math.Clamp(
      this.wrapParallaxValue(this.playerPosition.z * 0.016, 300) +
        this.playerPitchRad * 52 -
        (this.currentVelZ / BOOST_SPEED) * 20,
      -170,
      170
    );
    const targetRollDeg = Phaser.Math.RadToDeg(this.playerYawRad) * 0.36;
    const blend = immediate ? 1 : Math.min(1, dt * 4.8);

    this.spaceParallaxX += (targetX - this.spaceParallaxX) * blend;
    this.spaceParallaxY += (targetY - this.spaceParallaxY) * blend;
    this.spaceParallaxRollDeg += (targetRollDeg - this.spaceParallaxRollDeg) * blend;

    const swayX = Phaser.Math.Clamp(-yawDelta * this.gameWidth * 0.42, -36, 36);
    const swayY = Phaser.Math.Clamp(pitchDelta * this.gameHeight * 0.34, -28, 28);
    const glow = Phaser.Math.Clamp(0.2 + this.boostAmount * 0.68, 0.2, 1);

    this.spaceParallaxRoot.style.setProperty("--space-pan-x", `${this.spaceParallaxX.toFixed(2)}px`);
    this.spaceParallaxRoot.style.setProperty("--space-pan-y", `${this.spaceParallaxY.toFixed(2)}px`);
    this.spaceParallaxRoot.style.setProperty("--space-roll", `${this.spaceParallaxRollDeg.toFixed(2)}deg`);
    this.spaceParallaxRoot.style.setProperty("--space-sway-x", `${swayX.toFixed(2)}px`);
    this.spaceParallaxRoot.style.setProperty("--space-sway-y", `${swayY.toFixed(2)}px`);
    this.spaceParallaxRoot.style.setProperty("--space-boost", glow.toFixed(3));
  }

  getOrbitBreakTarget() {
    const triggerKm = Math.max(this.planetNearDistance + 12000, Math.min(this.planetFarDistance * 0.62, 52000));
    const fullKm = Math.max(this.planetNearDistance + 1800, Math.min(triggerKm - 1400, 8500));
    const t = Phaser.Math.Clamp((triggerKm - this.planetDistance) / Math.max(1, triggerKm - fullKm), 0, 1);
    return t * t * (3 - 2 * t);
  }

  updateOrbitBreakOverlay(dt, time, planetX, planetY, immediate) {
    if (!this.orbitalBreakOverlay) {
      return;
    }

    const speed01 = Phaser.Math.Clamp(this.currentSpeed / BOOST_SPEED, 0, 1);
    const targetBreak = this.getOrbitBreakTarget();
    const blend = immediate ? 1 : Math.min(1, dt * (targetBreak > this.orbitBreakAmount ? 2.8 : 1.6));
    this.orbitBreakAmount += (targetBreak - this.orbitBreakAmount) * blend;
    const breakAmount = Phaser.Math.Clamp(this.orbitBreakAmount, 0, 1);
    const lateralNorm = Math.min(1, Math.abs(this.currentVelX) / BOOST_SPEED);
    const turbulence = breakAmount * (0.28 + speed01 * 0.72 + lateralNorm * 0.25);

    this.orbitBreakShakeSeed += dt * (8.5 + turbulence * 28);
    const shakeX =
      (Math.sin(this.orbitBreakShakeSeed * 2.08) + Math.sin(this.orbitBreakShakeSeed * 3.72 + 1.18) * 0.54) *
      (0.55 + turbulence * 11.2);
    const shakeY =
      (Math.cos(this.orbitBreakShakeSeed * 1.76 + 0.62) + Math.sin(this.orbitBreakShakeSeed * 3.06 + 0.24) * 0.52) *
      (0.42 + turbulence * 8.4);

    const driftX = Phaser.Math.Clamp((-planetX * 0.12) + this.playerYawRad * 22 + (this.currentVelX / BOOST_SPEED) * 18, -120, 120);
    const driftY = Phaser.Math.Clamp((-planetY * 0.1) + this.playerPitchRad * 18 - (this.currentVelZ / BOOST_SPEED) * 14, -110, 110);
    const clutter = Phaser.Math.Clamp(
      breakAmount * (0.56 + speed01 * 0.46) + Math.abs(Math.sin(time * 0.0018 + this.orbitBreakShakeSeed * 0.7)) * breakAmount * 0.16,
      0,
      1
    );

    this.orbitalBreakOverlay.style.setProperty("--orbit-break", breakAmount.toFixed(4));
    this.orbitalBreakOverlay.style.setProperty("--orbit-shake-x", `${shakeX.toFixed(2)}px`);
    this.orbitalBreakOverlay.style.setProperty("--orbit-shake-y", `${shakeY.toFixed(2)}px`);
    this.orbitalBreakOverlay.style.setProperty("--orbit-drift-x", `${driftX.toFixed(2)}px`);
    this.orbitalBreakOverlay.style.setProperty("--orbit-drift-y", `${driftY.toFixed(2)}px`);
    this.orbitalBreakOverlay.style.setProperty("--orbit-clutter", clutter.toFixed(4));
  }

  restorePersistentState() {
    const state = this.persistedState;
    if (!state || typeof state !== "object") {
      return;
    }

    const savedWidth = Math.max(1, toFinite(state.width, this.gameWidth));
    const savedHeight = Math.max(1, toFinite(state.height, this.gameHeight));
    const scaleX = this.gameWidth / savedWidth;
    const scaleY = this.gameHeight / savedHeight;

    if (Array.isArray(state.stars) && state.stars.length > 0) {
      this.stars = state.stars.slice(0, STAR_COUNT).map((star) => {
        return {
          x: Phaser.Math.Clamp(toFinite(star.x), -this.field.x * 2.5, this.field.x * 2.5),
          y: Phaser.Math.Clamp(toFinite(star.y), -this.field.y * 2.5, this.field.y * 2.5),
          z: Phaser.Math.Clamp(toFinite(star.z, this.field.z), 4, this.field.z),
          speedFactor: Phaser.Math.Clamp(toFinite(star.speedFactor, 1), 0.5, 2.3),
          baseSize: Phaser.Math.Clamp(toFinite(star.baseSize, 1), 0.35, 2.4),
          r: Phaser.Math.Clamp(Math.round(toFinite(star.r, 220)), 170, 255),
          g: Phaser.Math.Clamp(Math.round(toFinite(star.g, 235)), 170, 255),
          b: Phaser.Math.Clamp(Math.round(toFinite(star.b, 255)), 190, 255)
        };
      });

      while (this.stars.length < STAR_COUNT) {
        this.stars.push(this.createStar(true));
      }
    }

    if (Array.isArray(state.overlayStars) && state.overlayStars.length > 0) {
      const restored = state.overlayStars
        .slice(0, OVERLAY_STAR_COUNT)
        .map((star) => ({
          x: Phaser.Math.Clamp(toFinite(star.x) * scaleX, -20, this.gameWidth + 20),
          y: Phaser.Math.Clamp(toFinite(star.y) * scaleY, -20, this.gameHeight + 20),
          size: Phaser.Math.Clamp(toFinite(star.size, 0.9), 0.35, 1.75),
          alpha: Phaser.Math.Clamp(toFinite(star.alpha, 0.5), 0.16, 1),
          speed: Phaser.Math.Clamp(toFinite(star.speed, 1), 0.45, 1.8)
        }));

      this.overlayStars = restored;

      while (this.overlayStars.length < OVERLAY_STAR_COUNT) {
        this.overlayStars.push({
          x: Phaser.Math.FloatBetween(0, this.gameWidth),
          y: Phaser.Math.FloatBetween(0, this.gameHeight),
          size: Phaser.Math.FloatBetween(0.45, 1.45),
          alpha: Phaser.Math.FloatBetween(0.25, 0.92),
          speed: Phaser.Math.FloatBetween(0.6, 1.4)
        });
      }
    }

    this.currentSpeed = Phaser.Math.Clamp(toFinite(state.currentSpeed, MIN_SPEED), MIN_SPEED, BOOST_SPEED);
    this.targetSpeed = this.currentSpeed;

    this.currentYaw = Phaser.Math.Clamp(toFinite(state.currentYaw), -1, 1);
    this.currentPitch = Phaser.Math.Clamp(toFinite(state.currentPitch), -1, 1);

    const savedPlanetAngle = toFinite(state.planetAngleDeg, 0);
    const savedPlanetDistance = toFinite(state.planetDistance, this.planetFarDistance);
    this.planetCounterSpinDeg = Phaser.Math.Wrap(savedPlanetAngle, -180, 180);
    this.playerYawRad = Phaser.Math.Angle.Wrap(toFinite(state.playerYawRad, 0));
    this.headingTargetRad = this.playerYawRad;
    this.playerPitchRad = Phaser.Math.Clamp(toFinite(state.playerPitchRad, 0), -PLAYER_MAX_PITCH_RAD, PLAYER_MAX_PITCH_RAD);
    this.playerPosition.x = toFinite(state.playerX, 0);
    this.playerPosition.y = toFinite(state.playerY, 0);
    this.playerPosition.z = toFinite(state.playerZ, 0);

    const hasVelocityState =
      Number.isFinite(Number(state.currentVelX)) &&
      Number.isFinite(Number(state.currentVelZ));

    if (hasVelocityState) {
      this.currentVelX = Phaser.Math.Clamp(toFinite(state.currentVelX, 0), -BOOST_SPEED, BOOST_SPEED);
      this.currentVelZ = Phaser.Math.Clamp(toFinite(state.currentVelZ, 0), -BOOST_SPEED, BOOST_SPEED);
    } else {
      this.currentVelX = Math.sin(this.playerYawRad) * this.currentSpeed;
      this.currentVelZ = Math.cos(this.playerYawRad) * this.currentSpeed;
    }

    const restoredMagnitude = Math.hypot(this.currentVelX, this.currentVelZ);
    if (restoredMagnitude > BOOST_SPEED) {
      const normalize = BOOST_SPEED / restoredMagnitude;
      this.currentVelX *= normalize;
      this.currentVelZ *= normalize;
    }

    this.targetVelX = this.currentVelX;
    this.targetVelZ = this.currentVelZ;

    const hasPlanetWorldState =
      Number.isFinite(Number(state.planetWorldX)) &&
      Number.isFinite(Number(state.planetWorldY)) &&
      Number.isFinite(Number(state.planetWorldZ));

    if (hasPlanetWorldState) {
      this.planetPosition.x = toFinite(state.planetWorldX, 0);
      this.planetPosition.y = toFinite(state.planetWorldY, 0);
      this.planetPosition.z = toFinite(state.planetWorldZ, this.planetFarDistance);
    } else {
      const savedPlanetX = toFinite(state.planetX) * scaleX;
      const savedPlanetY = toFinite(state.planetY) * scaleY;
      const worldDistance = Phaser.Math.Clamp(savedPlanetDistance, this.planetNearDistance, this.planetFarDistance);
      const safeFov = Math.max(1, this.fov);
      this.planetPosition.x = this.playerPosition.x + (savedPlanetX / safeFov) * worldDistance;
      this.planetPosition.y = this.playerPosition.y - (savedPlanetY / safeFov) * worldDistance;
      this.planetPosition.z = this.playerPosition.z + worldDistance;
    }

    const projectedPlanet = this.projectWorldPointToScreenOffset(this.planetPosition);
    this.planetDistance = projectedPlanet.distance;
    this.planetScale = this.getPlanetScaleFromDistance(this.planetDistance);
    this.planetScreenX = projectedPlanet.x;
    this.planetScreenY = projectedPlanet.y;
    this.prevPlanetProjectedX = this.planetScreenX;
    this.prevPlanetProjectedY = this.planetScreenY;
    this.planetFrameDeltaX = 0;
    this.planetFrameDeltaY = 0;
    this.hasPlanetProjection = true;

    if (this.planetBackdrop) {
      this.planetBackdrop.style.setProperty("--planet-x", `${this.planetScreenX.toFixed(2)}px`);
      this.planetBackdrop.style.setProperty("--planet-y", `${this.planetScreenY.toFixed(2)}px`);
      this.planetBackdrop.style.setProperty("--planet-angle", `${this.planetCounterSpinDeg.toFixed(2)}deg`);
      this.planetBackdrop.style.setProperty("--planet-scale", `${this.planetScale.toFixed(4)}`);
    }

    this.updateSpaceBackdropParallax(1 / 60, 0, 0, true);
    this.updateOrbitBreakOverlay(1 / 60, 0, this.planetScreenX, this.planetScreenY, true);
  }

  updateCoordinateMap() {
    if (
      !this.coordMapField ||
      !this.coordMapPlayer ||
      !this.coordMapPlanet ||
      !this.coordMapHeading ||
      !this.coordMapReadout
    ) {
      return;
    }

    const width = this.coordMapField.clientWidth || 220;
    const height = this.coordMapField.clientHeight || 220;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const relX = this.planetPosition.x - this.playerPosition.x;
    const relY = this.planetPosition.z - this.playerPosition.z;
    const distanceKm = Math.hypot(relX, relY);
    const rangeKm = Math.max(MAP_BASE_RANGE_KM, PLANET_START_DISTANCE_KM * 1.08, distanceKm * 1.15);

    const maxX = centerX - this.coordMapPaddingPx;
    const maxY = centerY - this.coordMapPaddingPx;
    const mapX = Phaser.Math.Clamp(
      centerX + (relX / rangeKm) * maxX,
      this.coordMapPaddingPx,
      width - this.coordMapPaddingPx
    );
    const mapY = Phaser.Math.Clamp(
      centerY - (relY / rangeKm) * maxY,
      this.coordMapPaddingPx,
      height - this.coordMapPaddingPx
    );

    this.coordMapPlayer.style.left = `${centerX.toFixed(2)}px`;
    this.coordMapPlayer.style.top = `${centerY.toFixed(2)}px`;
    this.coordMapPlanet.style.left = `${mapX.toFixed(2)}px`;
    this.coordMapPlanet.style.top = `${mapY.toFixed(2)}px`;
    this.coordMapHeading.style.transform = `translate(-50%, -100%) rotate(${Phaser.Math.RadToDeg(this.playerYawRad).toFixed(2)}deg)`;

    const speedKms = this.currentSpeed;
    const etaText = speedKms > 0.05 ? `${(distanceKm / speedKms).toFixed(1)}s` : "--";

    this.coordMapReadout.textContent =
      `P(${this.playerPosition.x.toFixed(1)}, ${this.playerPosition.z.toFixed(1)}) ` +
      `T(${this.planetPosition.x.toFixed(1)}, ${this.planetPosition.z.toFixed(1)}) ` +
      `D ${distanceKm.toFixed(1)}km V ${speedKms.toFixed(1)}km/s ETA ${etaText}`;
  }

  persistViewState(force) {
    if (GAME_FLOW.resetting) {
      return;
    }

    const now = performance.now();
    if (!force && now - this.lastPersistAt < this.persistIntervalMs) {
      return;
    }
    this.lastPersistAt = now;

    if (!this.stars.length || !this.overlayStars.length) {
      return;
    }

    writePersistedViewState({
      savedAt: Date.now(),
      width: this.gameWidth,
      height: this.gameHeight,
      gameStarted: GAME_FLOW.started,
      throttle: this.currentSpeed / BOOST_SPEED,
      thrustX: runtimeState.flightInput ? runtimeState.flightInput.x : 0,
      thrustZ: runtimeState.flightInput ? runtimeState.flightInput.z : 0,
      currentSpeed: this.currentSpeed,
      currentYaw: this.currentYaw,
      currentPitch: this.currentPitch,
      currentVelX: this.currentVelX,
      currentVelZ: this.currentVelZ,
      playerX: this.playerPosition.x,
      playerY: this.playerPosition.y,
      playerZ: this.playerPosition.z,
      playerYawRad: this.playerYawRad,
      playerPitchRad: this.playerPitchRad,
      planetWorldX: this.planetPosition.x,
      planetWorldY: this.planetPosition.y,
      planetWorldZ: this.planetPosition.z,
      planetX: this.planetScreenX,
      planetY: this.planetScreenY,
      planetAngleDeg: this.planetCounterSpinDeg,
      planetDistance: this.planetDistance,
      stars: this.stars.map((star) => ({
        x: star.x,
        y: star.y,
        z: star.z,
        speedFactor: star.speedFactor,
        baseSize: star.baseSize,
        r: star.r,
        g: star.g,
        b: star.b
      })),
      overlayStars: this.overlayStars.map((star) => ({
        x: star.x,
        y: star.y,
        size: star.size,
        alpha: star.alpha,
        speed: star.speed
      }))
    });
  }

  updateShipCockpitParallax(time) {
    this.lookCurrentX += (this.lookTargetX - this.lookCurrentX) * 0.1;
    this.lookCurrentY += (this.lookTargetY - this.lookCurrentY) * 0.08;

    const steerX = Phaser.Math.Clamp(this.currentYaw, -1, 1);
    const steerY = Phaser.Math.Clamp(this.currentPitch, -1, 1);
    const thrustNorm = Phaser.Math.Clamp(this.boostAmount, 0, 1);
    const rumbleX = Math.cos(time * 0.043) * thrustNorm * 0.7;
    const rumbleY = Math.sin(time * 0.051) * thrustNorm * 0.85;

    const offsetX = -steerX * 34 + this.lookCurrentX * 18 + rumbleX;
    const offsetY = -steerY * 18 + this.lookCurrentY * 11 + rumbleY;

    if (!this.hudParallaxNodes.length) {
      return;
    }

    for (let i = 0; i < this.hudParallaxNodes.length; i += 1) {
      const node = this.hudParallaxNodes[i];
      node.style.setProperty("--ship-look-x", `${offsetX.toFixed(2)}px`);
      node.style.setProperty("--ship-look-y", `${offsetY.toFixed(2)}px`);
      node.style.setProperty("--ship-thrust", thrustNorm.toFixed(3));
    }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    const fuel = this.chapterRunner ? this.chapterRunner.fuel : null;
    const fuelDepleted = fuel ? fuel.depleted : false;
    const inputLocked = STORY_STATE.input.locked || !GAME_FLOW.started || this.endingCinematic.active;
    const rawInputX = runtimeState.flightInput ? runtimeState.flightInput.x : 0;
    const rawInputZ = runtimeState.flightInput ? runtimeState.flightInput.z : 0;
    // No fuel → no thrust. Momentum carries the ship; players can still coast.
    const thrustX = inputLocked || fuelDepleted ? 0 : rawInputX;
    const thrustZ = inputLocked || fuelDepleted ? 0 : rawInputZ;
    if (fuel && STORY_STATE.phase === "travel" && !inputLocked) {
      fuel.tick(dt, thrustX, thrustZ);
    }

    this.targetYaw = Phaser.Math.Clamp(thrustX, -1, 1);
    this.targetPitch = 0;

    const response = Math.min(1, dt * 6.2);
    this.currentYaw += (this.targetYaw - this.currentYaw) * response;
    this.currentPitch += (this.targetPitch - this.currentPitch) * response;

    this.updateShipCockpitParallax(time);

    const prevYaw = this.playerYawRad;
    const prevPitch = this.playerPitchRad;
    this.updateCameraOrientation(dt);
    const yawDelta = Phaser.Math.Angle.Wrap(this.playerYawRad - prevYaw);
    const pitchDelta = this.playerPitchRad - prevPitch;

    let localX = thrustX;
    let localZ = thrustZ;
    const localLen = Math.hypot(localX, localZ);
    if (localLen > 1) {
      localX /= localLen;
      localZ /= localLen;
    }

    const sinYaw = Math.sin(this.playerYawRad);
    const cosYaw = Math.cos(this.playerYawRad);
    const desiredVelX = cosYaw * localX + sinYaw * localZ;
    const desiredVelZ = -sinYaw * localX + cosYaw * localZ;

    this.targetVelX = desiredVelX * BOOST_SPEED;
    this.targetVelZ = desiredVelZ * BOOST_SPEED;

    // Space has no drag. While fuel is out we preserve momentum so players
    // can still coast to nearby objectives.
    const velocityResponse = fuelDepleted
      ? Math.min(1, dt * 0.18)
      : Math.min(1, dt * 4.4);
    this.currentVelX += (this.targetVelX - this.currentVelX) * velocityResponse;
    this.currentVelZ += (this.targetVelZ - this.currentVelZ) * velocityResponse;

    const velocityMagnitude = Math.hypot(this.currentVelX, this.currentVelZ);
    if (velocityMagnitude > BOOST_SPEED) {
      const normalize = BOOST_SPEED / velocityMagnitude;
      this.currentVelX *= normalize;
      this.currentVelZ *= normalize;
    }

    if (Math.abs(thrustX) <= 0.001 && Math.abs(thrustZ) <= 0.001) {
      if (Math.abs(this.currentVelX) < 0.08) {
        this.currentVelX = 0;
      }
      if (Math.abs(this.currentVelZ) < 0.08) {
        this.currentVelZ = 0;
      }
    }

    this.currentSpeed = Math.hypot(this.currentVelX, this.currentVelZ);
    this.targetSpeed = this.currentSpeed;

    this.boostAmount = Phaser.Math.Clamp(
      this.currentSpeed / BOOST_SPEED,
      0,
      1
    );

    this.updatePlayerWorldPosition(dt);
    this.starTime += dt;
    this.planetCounterSpinDeg = Phaser.Math.Wrap(
      this.planetCounterSpinDeg + PLANET_COUNTER_SPIN_DPS * dt,
      -180,
      180
    );

    const projectedPlanet = this.projectWorldPointToScreenOffset(this.planetPosition);
    const planetX = projectedPlanet.x;
    const planetY = projectedPlanet.y;

    if (!this.hasPlanetProjection) {
      this.prevPlanetProjectedX = planetX;
      this.prevPlanetProjectedY = planetY;
      this.hasPlanetProjection = true;
    }

    this.planetFrameDeltaX = planetX - this.prevPlanetProjectedX;
    this.planetFrameDeltaY = planetY - this.prevPlanetProjectedY;
    this.prevPlanetProjectedX = planetX;
    this.prevPlanetProjectedY = planetY;

    this.planetDistance = projectedPlanet.distance;
    this.planetScale = this.getPlanetScaleFromDistance(this.planetDistance);
    this.planetScreenX = planetX;
    this.planetScreenY = planetY;

    if (this.planetBackdrop) {
      this.planetBackdrop.style.setProperty("--planet-x", `${planetX.toFixed(2)}px`);
      this.planetBackdrop.style.setProperty("--planet-y", `${planetY.toFixed(2)}px`);
      this.planetBackdrop.style.setProperty("--planet-angle", `${this.planetCounterSpinDeg.toFixed(2)}deg`);
      this.planetBackdrop.style.setProperty("--planet-scale", `${this.planetScale.toFixed(4)}`);
    }

    this.updateSpaceBackdropParallax(dt, yawDelta, pitchDelta, false);
    this.updateOrbitBreakOverlay(dt, time, planetX, planetY, false);
    this.updateCoordinateMap();
    this.drawStars(dt);

    this.updateChapterProgress(dt);
    this.updateArrivalFlash(dt);
    this.updateEndingCinematic(dt);

    this.persistViewState(false);
  }

  updateChapterProgress(dt) {
    if (!this.chapterRunner || !this.waypointRenderer) {
      return;
    }

    const projection = this.waypointRenderer.draw(dt);
    this.chapterRunner.tick();

    if (!this.hud || !projection) {
      return;
    }

    const chapter = STORY_STATE.chapter;
    if (!chapter) {
      this.hud.hide();
      return;
    }

    const dx = STORY_STATE.waypointWorld.x - this.playerPosition.x;
    const dz = STORY_STATE.waypointWorld.z - this.playerPosition.z;
    const distanceKm = Math.hypot(dx, dz);
    const speedKps = this.currentSpeed;
    const arrived = STORY_STATE.phase === "arrival" || STORY_STATE.phase === "ending";

    const fuel = this.chapterRunner.fuel;
    this.hud.show();
    this.hud.update({
      distanceKm,
      speedKps,
      screenOffsetX: projection.screenOffsetX,
      screenOffsetY: projection.screenOffsetY,
      screenWidth: this.gameWidth,
      screenHeight: this.gameHeight,
      onScreen: projection.onScreen,
      arrived,
      fuelPercent: fuel ? fuel.percent : 1,
      fuelDepleted: fuel ? fuel.depleted : false
    });
  }

  applyChapterTheme(chapter) {
    if (!chapter) return;
    const accentHex = chapter.accentColor || "#7ec8ff";
    const rgb = this.parseHexColor(accentHex);
    this.chapterAccentRgb = rgb;
    document.documentElement.style.setProperty("--chapter-accent", accentHex);
    document.documentElement.style.setProperty("--chapter-tint", chapter.ambientTint || "rgba(32,60,92,0.22)");
    if (typeof chapter.hue === "number") {
      document.documentElement.style.setProperty("--chapter-hue", `${chapter.hue}`);
    }
  }

  parseHexColor(hex) {
    const clean = String(hex || "").replace("#", "");
    const full = clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
    return {
      r: parseInt(full.slice(0, 2), 16) || 0,
      g: parseInt(full.slice(2, 4), 16) || 0,
      b: parseInt(full.slice(4, 6), 16) || 0
    };
  }

  beginArrivalEffect() {
    this.arrivalFlashAmount = 1;
  }

  beginStrandedState() {
    // Freeze the ship instantly — fuel ran out, the drift ended here.
    this.currentVelX = 0;
    this.currentVelZ = 0;
    this.targetVelX = 0;
    this.targetVelZ = 0;
    this.currentSpeed = 0;
    this.boostAmount = 0;
  }

  endStrandedState() {
    // No state to clean up — beginChapter will reset positions and fuel.
  }

  updateArrivalFlash(dt) {
    if (this.arrivalFlashAmount <= 0.002) {
      this.arrivalFlashAmount = 0;
      document.documentElement.style.setProperty("--arrival-flash", "0");
      return;
    }
    this.arrivalFlashAmount = Math.max(0, this.arrivalFlashAmount - dt * 0.9);
    document.documentElement.style.setProperty("--arrival-flash", this.arrivalFlashAmount.toFixed(3));
  }

  beginEndingCinematic() {
    this.endingCinematic.active = true;
    this.endingCinematic.t = 0;
    // Slam the player toward the planet dramatically.
    this.currentVelX = 0;
    this.currentVelZ = BOOST_SPEED * 1.1;
    this.currentSpeed = BOOST_SPEED * 1.1;
  }

  updateEndingCinematic(dt) {
    if (!this.endingCinematic.active) return;
    this.endingCinematic.t += dt;
    const t = this.endingCinematic.t;
    const duration = this.endingCinematic.duration;
    const progress = Math.min(1, t / duration);

    // Accelerate toward planet aggressively.
    this.playerPosition.z += BOOST_SPEED * (1 + progress * 2.8) * dt;

    // White-light overlay fade.
    const light = Math.pow(progress, 1.6);
    document.documentElement.style.setProperty("--ending-light", light.toFixed(3));
    this.boostAmount = 1;
  }

  drawStars(dt) {
    const g = this.graphics;
    g.clear();

    const centerX = this.centerX + this.currentYaw * this.gameWidth * 0.05;
    const centerY = this.centerY + this.currentPitch * this.gameHeight * 0.04;

    for (let i = 0; i < this.stars.length; i += 1) {
      const star = this.stars[i];
      const depth = 1 - star.z / this.field.z;
      const zStep = this.currentSpeed * star.speedFactor * dt;

      star.z -= zStep;
      star.x -= this.currentYaw * (55 + depth * 110) * dt;
      star.y -= this.currentPitch * (45 + depth * 95) * dt;

      if (
        star.z < 4 ||
        Math.abs(star.x) > this.field.x * 1.45 ||
        Math.abs(star.y) > this.field.y * 1.45
      ) {
        this.resetStar(star, false);
        continue;
      }

      const prevZ = star.z + zStep;
      const sx = centerX + (star.x / star.z) * this.fov;
      const sy = centerY + (star.y / star.z) * this.fov;
      const px = centerX + (star.x / prevZ) * this.fov;
      const py = centerY + (star.y / prevZ) * this.fov;

      if (
        sx < -120 || sx > this.gameWidth + 120 ||
        sy < -120 || sy > this.gameHeight + 120
      ) {
        this.resetStar(star, false);
        continue;
      }

      const stretch = 0.35 + this.boostAmount * 2.2 + depth * 1.1;
      const width = Math.max(0.2, (star.baseSize * (0.55 + depth * 0.45)) / 2.5);
      const alpha = Math.min(1, 0.12 + depth * 0.75);
      const lx = px + (px - sx) * stretch;
      const ly = py + (py - sy) * stretch;
      const color = Phaser.Display.Color.GetColor(star.r, star.g, star.b);

      g.lineStyle(width, color, alpha);
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(sx, sy);
      g.strokePath();
    }

    const outwardSpeed = 0.23 + this.boostAmount * 0.28;
    const margin = 18;

    for (let i = 0; i < this.overlayStars.length; i += 1) {
      const s = this.overlayStars[i];
      s.x += this.planetFrameDeltaX;
      s.y += this.planetFrameDeltaY;

      const toX = s.x - centerX;
      const toY = s.y - centerY;
      const len = Math.max(1, Math.hypot(toX, toY));
      const ux = toX / len;
      const uy = toY / len;

      s.x += ux * outwardSpeed * s.speed * 120 * dt;
      s.y += uy * outwardSpeed * s.speed * 120 * dt;

      if (s.x < -margin || s.x > this.gameWidth + margin || s.y < -margin || s.y > this.gameHeight + margin) {
        this.respawnOverlayStar(s);
        continue;
      }

      const tail = 0.8 + this.boostAmount * 1.4;
      const tx = s.x - ux * tail;
      const ty = s.y - uy * tail;
      const alpha = Math.min(1, s.alpha + this.boostAmount * 0.12);
      const color = Phaser.Display.Color.GetColor(215, 236, 255);

      g.lineStyle(Math.max(0.35, s.size), color, alpha);
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(s.x, s.y);
      g.strokePath();
    }
  }
}
