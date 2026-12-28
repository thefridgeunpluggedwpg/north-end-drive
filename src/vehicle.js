// Arcade driving: bicycle-model yaw, speed-sensitive steering, lateral grip, simple circle-vs-shape collision.
import * as THREE from 'three';

export const TUNE = {
  maxSpeed: 28.0,        // m/s ~ 101 km/h (sports tune, was 19.5 ~ 70 km/h)
  maxReverse: 6.0,
  accel: 11.5,
  brake: 21.0,
  reverseAccel: 3.5,
  drag: 0.24,
  rolling: 0.6,
  wheelbase: 2.7,
  maxSteer: 0.66,        // rad at low speed (was 0.56)
  steerRate: 5.6,
  grip: 6.6,
};

export class Vehicle {
  constructor(model) {
    this.model = model;
    this.reset(0, -44, 0);
  }
  reset(x, z, heading) {
    this.x = x; this.z = z; this.heading = heading; // heading 0 = facing +Z
    this.vx = 0; this.vz = 0;
    this.steer = 0; this.speed = 0;
    this.wheelSpin = 0;
    this.hit = 0;
    this.sync();
  }
  get forward() { return [Math.sin(this.heading), Math.cos(this.heading)]; }
  update(dt, input, colliders) {
    const T = TUNE;
    const f = this.forward;
    let vf = this.vx * f[0] + this.vz * f[1];
    // longitudinal
    if (input.throttle > 0) {
      const sp = Math.max(0, vf) / T.maxSpeed;
      const launch = 1 + 0.28 * (1 - Math.min(1, sp / 0.35)); // extra shove off the line, gone by ~35% of top speed
      vf += T.accel * launch * input.throttle * dt * (1 - sp * sp * 0.85); // holds pull longer than the old linear taper
    }
    if (input.brake > 0) {
      if (vf > 0.3) vf -= T.brake * input.brake * dt;
      else vf -= T.reverseAccel * input.brake * dt;
    }
    vf -= vf * T.drag * dt + Math.sign(vf) * Math.min(Math.abs(vf), T.rolling * dt);
    vf = THREE.MathUtils.clamp(vf, -T.maxReverse, T.maxSpeed);
    // steering
    const speedFactor = 1 - 0.62 * Math.min(1, Math.abs(vf) / T.maxSpeed);
    const target = -input.steer * T.maxSteer * speedFactor; // input.steer +1 = right
    this.steer += (target - this.steer) * (1 - Math.exp(-T.steerRate * dt * 2.2));
    const yawRate = (vf / T.wheelbase) * Math.tan(this.steer);
    this.heading += yawRate * dt;
    // velocity: blend toward heading direction (grip), keep some slip
    const nf = this.forward;
    const lat = [-nf[1], nf[0]];
    let vlat = this.vx * lat[0] + this.vz * lat[1];
    vlat *= Math.exp(-T.grip * dt);
    this.vx = nf[0] * vf + lat[0] * vlat;
    this.vz = nf[1] * vf + lat[1] * vlat;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.speed = vf;
    this.wheelSpin += (vf / 0.368) * dt;
    this.collide(colliders);
    this.sync();
  }
  collide(colliders) {
    // three circles along the car axis
    const f = this.forward;
    const R = 1.02;
    let hitAny = false;
    for (const off of [-1.35, 0, 1.35]) {
      let cx = this.x + f[0] * off, cz = this.z + f[1] * off;
      for (const c of colliders) {
        let nx = 0, nz = 0, pen = 0;
        if (c.type === 'circle') {
          const dx = cx - c.x, dz = cz - c.z, d = Math.hypot(dx, dz), rr = R + c.r;
          if (d < rr) { nx = dx / (d || 1); nz = dz / (d || 1); pen = rr - d; }
        } else {
          const qx = THREE.MathUtils.clamp(cx, c.x - c.hw, c.x + c.hw);
          const qz = THREE.MathUtils.clamp(cz, c.z - c.hd, c.z + c.hd);
          const dx = cx - qx, dz = cz - qz, d = Math.hypot(dx, dz);
          if (d > 1e-6) { if (d < R) { nx = dx / d; nz = dz / d; pen = R - d; } }
          else { // centre inside box: push out along smallest axis
            const px = c.hw - Math.abs(cx - c.x), pz = c.hd - Math.abs(cz - c.z);
            if (px < pz) { nx = Math.sign(cx - c.x) || 1; pen = px + R; } else { nz = Math.sign(cz - c.z) || 1; pen = pz + R; }
          }
        }
        if (pen > 0) {
          this.x += nx * pen; this.z += nz * pen; cx += nx * pen; cz += nz * pen;
          const vn = this.vx * nx + this.vz * nz;
          if (vn < 0) { this.vx -= 1.25 * vn * nx; this.vz -= 1.25 * vn * nz; if (-vn > 2.5) hitAny = true; }
        }
      }
    }
    if (hitAny) this.hit = 1;
  }
  sync() {
    this.model.position.set(this.x, 0, this.z);
    this.model.rotation.y = this.heading;
    const wheels = this.model.userData.wheels || [];
    for (const w of wheels) {
      w.spin.rotation.x = this.wheelSpin;
      if (w.front) w.pivot.rotation.y = this.steer;
    }
  }
}
