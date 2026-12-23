// Chase camera: follows the presented car pose, frame-rate independent smoothing, pulls in when blocked.
import * as THREE from 'three';

export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.dist = 7.4; this.height = 2.9; this.lookAhead = 4.5; this.lookHeight = 1.1;
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.yaw = 0; this.initialised = false;
    this.pull = 1;
  }
  snap(v) { this.initialised = false; this.update(1 / 60, v, []); }
  update(dt, v, occluders) {
    // camera yaw follows heading, but when reversing keep the forward-facing chase (no snap)
    const dir = v.speed < -0.5 ? v.heading : v.heading;
    let targetYaw = dir;
    if (!this.initialised) this.yaw = targetYaw;
    let d = targetYaw - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    this.yaw += d * (1 - Math.exp(-4.2 * dt));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const speedPull = Math.min(1.2, Math.abs(v.speed) * 0.06);
    const want = new THREE.Vector3(v.x - fx * (this.dist + speedPull), this.height, v.z - fz * (this.dist + speedPull));
    // occlusion: sample along the segment from car to camera against house boxes
    let frac = 1;
    const from = new THREE.Vector3(v.x, 1.4, v.z);
    for (let s = 0.12; s <= 1.0; s += 0.06) {
      const px = THREE.MathUtils.lerp(from.x, want.x, s), py = THREE.MathUtils.lerp(from.y, want.y, s), pz = THREE.MathUtils.lerp(from.z, want.z, s);
      for (const o of occluders) {
        if (Math.abs(px - o.x) < o.hw + 0.3 && Math.abs(pz - o.z) < o.hd + 0.3 && py < o.h + 0.3) { frac = Math.min(frac, Math.max(0.25, s - 0.06)); break; }
      }
      if (frac < 1) break;
    }
    this.pull += (frac - this.pull) * (1 - Math.exp(-(frac < this.pull ? 14 : 2.5) * dt));
    const goal = from.clone().lerp(want, this.pull);
    goal.y = Math.max(goal.y, 0.6);
    const lookGoal = new THREE.Vector3(v.x + Math.sin(v.heading) * this.lookAhead * 0.6, this.lookHeight, v.z + Math.cos(v.heading) * this.lookAhead * 0.6);
    if (!this.initialised) { this.pos.copy(goal); this.look.copy(lookGoal); this.initialised = true; }
    const kp = 1 - Math.exp(-9 * dt), kl = 1 - Math.exp(-12 * dt);
    this.pos.lerp(goal, kp);
    this.look.lerp(lookGoal, kl);
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
  }
}
