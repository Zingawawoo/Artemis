// Renders the active chapter waypoint in 3D world space using the scene's
// existing camera projection. Produces a glowing marker appropriate to the
// waypoint kind (beacon, wreck, anomaly, planet-orbit, final).

export class WaypointRenderer {
  constructor(scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(4);
    this.time = 0;
    this.visible = false;
    this.worldPosition = { x: 0, y: 0, z: 0 };
    this.kind = "beacon";
    this.colorInt = 0x7ec8ff;
    this.label = "";
  }

  setWaypoint(world, kind, colorInt, label) {
    this.worldPosition.x = world.x;
    this.worldPosition.y = world.y;
    this.worldPosition.z = world.z;
    this.kind = kind || "beacon";
    this.colorInt = typeof colorInt === "number" ? colorInt : 0x7ec8ff;
    this.label = label || "";
    this.visible = true;
  }

  clear() {
    this.visible = false;
    this.graphics.clear();
  }

  draw(dt) {
    this.time += dt;
    const g = this.graphics;
    g.clear();
    if (!this.visible) return null;

    const projected = this.scene.projectWorldPointToScreenOffset(this.worldPosition);
    const distanceKm = projected.distance;
    const cx = this.scene.centerX + projected.x;
    const cy = this.scene.centerY + projected.y;

    const minDim = Math.min(this.scene.gameWidth, this.scene.gameHeight);
    const proximity = Math.max(0, 1 - Math.min(1, distanceKm / 12000));
    const baseRadius = Math.max(14, minDim * 0.018 + proximity * minDim * 0.08);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.2);

    const onScreen =
      cx > -baseRadius * 3 &&
      cx < this.scene.gameWidth + baseRadius * 3 &&
      cy > -baseRadius * 3 &&
      cy < this.scene.gameHeight + baseRadius * 3;

    if (onScreen) {
      this.drawKind(cx, cy, baseRadius, pulse, proximity);
    }

    return {
      distanceKm,
      screenOffsetX: projected.x,
      screenOffsetY: projected.y,
      onScreen
    };
  }

  drawKind(cx, cy, baseRadius, pulse, proximity) {
    const g = this.graphics;
    const color = this.colorInt;

    // Outer halo.
    g.fillStyle(color, 0.06 + pulse * 0.05);
    g.fillCircle(cx, cy, baseRadius * (3.2 + pulse * 0.6));

    // Mid halo.
    g.fillStyle(color, 0.12 + pulse * 0.08);
    g.fillCircle(cx, cy, baseRadius * (1.9 + pulse * 0.25));

    if (this.kind === "wreck") {
      // Scattered debris: draw a few small lines.
      const debrisSeed = Math.floor(this.time * 0.25);
      for (let i = 0; i < 12; i += 1) {
        const t = i / 12 + (debrisSeed % 7) * 0.031;
        const ang = t * Math.PI * 2 + Math.sin(this.time * 0.3 + i) * 0.2;
        const r = baseRadius * (1.2 + ((i * 37) % 10) / 10 * 1.8);
        const lx = cx + Math.cos(ang) * r;
        const ly = cy + Math.sin(ang) * r;
        g.lineStyle(1.5, color, 0.55 + pulse * 0.2);
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(lx + Math.cos(ang + 1.2) * baseRadius * 0.35, ly + Math.sin(ang + 1.2) * baseRadius * 0.35);
        g.strokePath();
      }
    } else if (this.kind === "anomaly") {
      // Concentric wobbly rings.
      for (let i = 0; i < 4; i += 1) {
        const r = baseRadius * (0.7 + i * 0.55 + Math.sin(this.time * 1.4 + i) * 0.08);
        g.lineStyle(1.3, color, 0.45 - i * 0.08 + pulse * 0.12);
        g.strokeCircle(cx, cy, r);
      }
    } else if (this.kind === "planet-orbit" || this.kind === "final") {
      // Orbit reticle: crosshair and ring.
      g.lineStyle(1.4, color, 0.6 + pulse * 0.2);
      g.strokeCircle(cx, cy, baseRadius * 1.6);
      g.strokeCircle(cx, cy, baseRadius * 2.3);
      const tick = baseRadius * 0.4;
      g.beginPath();
      g.moveTo(cx - baseRadius * 2.6, cy);
      g.lineTo(cx - baseRadius * 2.2, cy);
      g.moveTo(cx + baseRadius * 2.2, cy);
      g.lineTo(cx + baseRadius * 2.6, cy);
      g.moveTo(cx, cy - baseRadius * 2.6);
      g.lineTo(cx, cy - baseRadius * 2.2);
      g.moveTo(cx, cy + baseRadius * 2.2);
      g.lineTo(cx, cy + baseRadius * 2.6);
      g.strokePath();
      g.lineStyle(1, color, 0.4);
      g.beginPath();
      g.moveTo(cx - tick, cy);
      g.lineTo(cx + tick, cy);
      g.moveTo(cx, cy - tick);
      g.lineTo(cx, cy + tick);
      g.strokePath();
    } else {
      // Default beacon: diamond + ring.
      g.lineStyle(1.6, color, 0.75 + pulse * 0.18);
      g.strokeCircle(cx, cy, baseRadius);
      g.lineStyle(1.2, color, 0.4);
      g.strokeCircle(cx, cy, baseRadius * 1.6 + pulse * 3);
      const d = baseRadius * 0.58;
      g.lineStyle(1.4, color, 0.85);
      g.beginPath();
      g.moveTo(cx, cy - d);
      g.lineTo(cx + d, cy);
      g.lineTo(cx, cy + d);
      g.lineTo(cx - d, cy);
      g.closePath();
      g.strokePath();
    }

    // Bright core.
    g.fillStyle(0xffffff, 0.65 + pulse * 0.3);
    g.fillCircle(cx, cy, Math.max(1.5, baseRadius * 0.18));
    g.fillStyle(color, 0.85);
    g.fillCircle(cx, cy, Math.max(2.5, baseRadius * 0.3));
  }
}
