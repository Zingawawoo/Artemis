// Per-chapter reaction-mass budget. Forward thrust is cheap; strafing and
// reverse cost more so overshoot is punished and flight paths matter.

const FORWARD_COST = 1.0;
const REVERSE_COST = 2.0;
const LATERAL_COST = 1.4;

export class FuelSystem {
  constructor() {
    this.capacity = 150;
    this.current = 150;
    this.failed = false;
  }

  configure(capacity) {
    this.capacity = Math.max(1, capacity || 150);
    this.current = this.capacity;
    this.failed = false;
  }

  refuel() {
    this.current = this.capacity;
    this.failed = false;
  }

  tick(dt, thrustX, thrustZ) {
    if (this.current <= 0) {
      this.current = 0;
      return;
    }
    const forward = Math.max(0, thrustZ);
    const reverse = Math.max(0, -thrustZ);
    const lateral = Math.abs(thrustX);
    const cost = forward * FORWARD_COST + reverse * REVERSE_COST + lateral * LATERAL_COST;
    if (cost <= 0) return;
    this.current = Math.max(0, this.current - cost * dt);
  }

  markFailed() {
    this.failed = true;
  }

  get depleted() {
    return this.current <= 0;
  }

  get percent() {
    if (this.capacity <= 0) return 0;
    return Math.max(0, Math.min(1, this.current / this.capacity));
  }
}
