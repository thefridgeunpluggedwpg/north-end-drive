// Reusable mapping from four 0..100 dials to driving and camera values.
export const DIALS = [
  ['accel', 'Acceleration', 'Easy', 'Punchy'],
  ['steer', 'Steering', 'Calm', 'Sharp'],
  ['drift', 'Drift', 'Mild', 'Wild'],
  ['camera', 'Camera height', 'Low', 'High'],
];
function map(n, low, mid, high) {
  return n <= 50 ? low + (mid-low)*(n/50) : mid + (high-mid)*((n-50)/50);
}
export function applyDrivingDials(state, TUNE, CAMERA) {
  const a=state.accel, s=state.steer, d=state.drift, c=state.camera;
  Object.assign(TUNE, {
    accel: map(a,8.5,18,27), reverseAccel: map(a,6,9.5,12), maxSpeed: map(a,30,36,40),
    keyThrottleRate: map(a,10,40,55), brake: map(a,24,31,37),
    steerRate: map(s,4,11,22), keySteerRate: map(s,8,24,42),
    maxSteer: map(s,.33,.41,.49), steerHighFrac: map(s,.30,.50,.72),
    laneYawAccel: map(s,14,28,44), grip: 32, rollScale: .85,
    driftGrip: map(d,4.2,2.5,1.4), driftYawKick: map(d,.40,.85,1.30),
    maxDriftSlip: map(d,15,30,44)*Math.PI/180, driftDrag: map(d,1.2,1.2,1.15), driftMaxYaw: map(d,1.35,1.9,2.5),
  });
  TUNE.steerReturn=TUNE.steerRate*1.8;
  Object.assign(CAMERA,{height:map(c,3.4,6,9.5),lookAhead:map(c,5,6.5,8),distance:map(c,7.2,9.2,11.5),follow:100,lag:0,stable:false});
}
