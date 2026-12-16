import { MathUtils, Vector3, CatmullRomCurve3, Euler } from 'three';

const { clamp, lerp, damp, degToRad } = MathUtils;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const initial = { x: -3.15, z: 10.64, yaw: 0.205, pitch: -0.043 };
const route = new CatmullRomCurve3(
  [
    [-3.15, 10.64],
    [-3.3, 6.2],
    [-3.5, 2.4],
    [-3.28, -2.5],
    [-3.75, -7.6],
    [-3.22, -10.23],
    [0.21, -9.21],
    [3.65, -9.45],
    [5.66, -10.88],
    [6.78, -9.8],
    [6.72, -5.12],
    [6.55, 0.2],
    [6.63, 5.18],
    [5.63, 9.35],
    [2.85, 11.38],
    [-1.48, 12.49],
  ].map(([x, z]) => new Vector3(x, 0, z)),
  true,
);
route.arcLengthDivisions = 900;
const length = route.getLength();

/** 可恢复的参数基线。 */
export const defaults = {
  sensitivity: 1,
  freedom: 13,
  response: 130,
  motion: 75,
  distortion: true,
  reticle: false,
  curvature: 76,
  lens: 76,
  fov: 82,
  volume: 24,
};
function resolveMove(p, obstacles, radius) {
  for (let k = 0; k < 3; k++)
    for (const wall of obstacles) {
      const dx = p.x - clamp(p.x, wall.x - wall.w, wall.x + wall.w);
      const dz = p.z - clamp(p.z, wall.z - wall.d, wall.z + wall.d);
      const distance = Math.hypot(dx, dz);
      if (distance > 0 && distance < radius) {
        const scale = (radius - distance) / distance;
        p.x += dx * scale;
        p.z += dz * scale;
      }
    }
}
function scriptedPose(s, dt) {
  const distance = s.routeDistance;
  const progress = (distance / length) % 1;
  const pos = route.getPointAt(progress);
  const ahead = route.getPointAt((progress + 0.025) % 1);
  const yaw = Math.atan2(ahead.x - pos.x, pos.z - ahead.z) + 0.24 * Math.sin(distance * 0.91);
  const angle = wrap(yaw - s.yaw);
  s.yaw += clamp(angle, -1.84 * dt, 1.84 * dt);
  s.pitch = damp(s.pitch, -0.044 + Math.sin(distance * 0.79) * 0.135, 6, dt);
  const velocity = 1.78 + 0.4 * Math.sin(distance * 0.44);
  const previous = s.p;
  s.vx = (pos.x - previous.x) / dt;
  s.vz = (pos.z - previous.z) / dt;
  s.p = pos;
  s.routeDistance = (distance + dt * velocity) % length;
}
function walk(s, keys, stick, obstacles, dt) {
  const down = (code) => Number(keys.has(code));
  const forward = down('KeyW') - down('KeyS') - stick.y;
  const side = down('KeyD') - down('KeyA') + stick.x;
  const speed =
    (lerp(s.running ? 4.52 : 2.35, 1.25, s.crouch) * lerp(1, 0.55, s.focus)) /
    Math.max(1, Math.hypot(forward, side));
  const sine = Math.sin(s.bodyYaw),
    cosine = Math.cos(s.bodyYaw);
  s.vx = damp(s.vx, (sine * forward + cosine * side) * speed, 13, dt);
  s.vz = damp(s.vz, (-cosine * forward + sine * side) * speed, 13, dt);
  const oldX = s.p.x,
    oldZ = s.p.z;
  const subdivisions = Math.ceil((Math.hypot(s.vx, s.vz) * dt) / 0.07) || 1;
  for (let i = 0; i < subdivisions; i++) {
    s.p.x += (s.vx * dt) / subdivisions;
    s.p.z += (s.vz * dt) / subdivisions;
    resolveMove(s.p, obstacles, 0.293);
  }
  s.vx = (s.p.x - oldX) / dt;
  s.vz = (s.p.z - oldZ) / dt;
}
function moveLens(s, dt, params) {
  // 手电版稳定时仍保留一些自由度。光学版开镜后把眼位对齐到鼠标选中的画面位置。
  const body = s.blend * (1 - s.focus * (params.focusFollow ?? 0.77));
  const range = degToRad(params.freedom) * body;
  const lag = body * params.response * 0.001;
  const rate = 1 / Math.max(0.0001, lag * 0.74);
  const yawDiff = s.yaw - s.bodyYaw;
  const pitchDiff = s.pitch - s.bodyPitch;
  // 手部保留小幅的独立活动范围。超出后让身体追随，并限制快速甩动时的最大落差。
  const follow = (value, limit) =>
    clamp(value, -limit, limit) * Math.exp(-dt * 1.75) +
    (value - clamp(value, -limit, limit)) * Math.exp(-dt * rate);
  s.bodyYaw = s.yaw - clamp(follow(yawDiff, range), -range - 0.28 * body, range + 0.28 * body);
  s.bodyPitch = s.pitch - clamp(follow(pitchDiff, range * 0.65), -0.32 * body, 0.32 * body);
  const turn = clamp((s.bodyYaw - s.lastYaw) / dt, -5, 5);
  s.turn = damp(s.turn, turn, 10, dt);
  s.lastYaw = s.bodyYaw;
}
function pose(s, params, obstacles) {
  const t = s.phase,
    f = s.focus,
    motion = params.motion * 0.01 * s.blend * (1 - 0.74 * f);
  const stride = s.gait * (1 + s.run * 0.56),
    amp = motion * stride;
  const slow = Math.sin(s.time * 1.95);
  const sway = amp * (Math.sin(t) * 0.044 + 0.008 * Math.cos(3 * t));
  const bob = amp * (0.046 * Math.sin(2 * t - 0.45) + 0.012 * Math.sin(4 * t));
  const breathing = motion * slow * 0.0066;
  const offset = 0.225 * s.lean + sway;
  const p = { x: s.p.x + Math.cos(s.bodyYaw) * offset, z: s.p.z + Math.sin(s.bodyYaw) * offset };
  resolveMove(p, obstacles, 0.12);
  const height = lerp(1.685, 1.465, s.blend) + bob + breathing - 0.54 * s.crouch - 0.052 * Math.abs(s.lean);
  const roll =
    -0.215 * s.lean +
    motion *
      (s.turn * 0.025 + 0.019 * Math.sin(t + 0.15) * stride + 0.004 * Math.cos(s.time * 1.35) - s.strafe * 0.038);
  const yaw = s.bodyYaw + motion * (0.004 * Math.sin(s.time * 1.1) + 0.012 * Math.sin(t - 0.35) * stride);
  const pitch = s.bodyPitch + motion * (0.013 * Math.sin(2 * t + 0.12) * stride + 0.0038 * slow - 0.047 * s.run);
  s.camera.set(p.x, height, p.z);
  s.orientation.set(pitch, -yaw, roll, 'YXZ');
  s.aim.set(s.pitch + 0.006 * amp * Math.sin(t * 2), -s.yaw + 0.009 * amp * Math.cos(t), 0, 'YXZ');
  // 偏角同时计入行走时手部和镜头节奏不同造成的差异。
  s.freeX = -s.aim.y - yaw;
  s.freeY = s.aim.x - pitch;
  s.handBob = amp * Math.sin(t * 2 - 1.34) * 0.024 + breathing;
  s.handSway = amp * 0.021 * Math.sin(t - 0.88);
  s.roll = roll;
  s.fov = params.fov + 4 * s.run - 16 * f;
  // 畸变只影响画面采样坐标，不改变视野、手部偏角和晃动。
  s.warp = params.distortion ? s.blend * params.curvature * 0.01 : 0;
  s.finish = s.blend * params.lens * 0.01;
}

/** 处理身体、观察方向及手持设备的运动。 */
export function createMotion(obstacles, params) {
  const keys = new Set(),
    stick = { x: 0, y: 0 };
  const s = {
    camera: new Vector3(),
    orientation: new Euler(),
    aim: new Euler(),
    bodyMode: true,
    torch: true,
    blend: 1,
    time: 0,
  };
  function reset() {
    keys.clear();
    stick.x = 0;
    stick.y = 0;
    Object.assign(s, {
      ...initial,
      p: new Vector3(initial.x, 0, initial.z),
      lastYaw: initial.yaw,
      bodyYaw: initial.yaw,
      bodyPitch: initial.pitch,
      vx: 0,
      vz: 0,
      focus: 0,
      crouch: 0,
      run: 0,
      turn: 0,
      lean: 0,
      strafe: 0,
      gait: 0,
      phase: 0,
      routeDistance: 0,
      aiming: false,
      low: false,
    });
    pose(s, params, obstacles);
  }
  reset();
  function look(dx, dy) {
    const sensitivity = 0.0022 * params.sensitivity * (1 - s.focus * 0.48);
    s.yaw += clamp(dx * sensitivity, -1.62, 1.62);
    s.pitch = clamp(s.pitch - dy * sensitivity, -1.38, 1.29);
  }
  function tick(dt, mode) {
    if (mode === 'pause') return;
    s.time += dt;
    s.blend = damp(s.blend, +s.bodyMode, 16, dt);
    const automatic = mode === 'tour';
    const down = (k) => Number(keys.has(k));
    s.focus = damp(s.focus, +s.aiming, 17, dt);
    s.crouch = damp(s.crouch, +(s.low || keys.has('KeyC') || keys.has('ControlLeft')), 13, dt);
    s.lean = damp(s.lean, down('KeyE') - down('KeyQ'), 13, dt);
    s.running = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && s.focus < 0.1 && s.crouch < 0.1;
    if (automatic) scriptedPose(s, dt);
    if (mode === 'play') {
      look((down('ArrowRight') - down('ArrowLeft')) * 735 * dt, (down('ArrowDown') - down('ArrowUp')) * 535 * dt);
      walk(s, keys, stick, obstacles, dt);
    }
    moveLens(s, dt, params);
    const speed = Math.hypot(s.vx, s.vz);
    s.gait = damp(s.gait, Math.min(speed * 0.52, 1), 13, dt);
    s.run = damp(s.run, clamp((speed - 2.48) * 0.52, 0, 1), 7, dt);
    s.strafe = damp(s.strafe, (s.vx * Math.cos(s.bodyYaw) + s.vz * Math.sin(s.bodyYaw)) * 0.35, 9, dt);
    s.phase += dt * (6.54 + speed * 1.58) * s.gait;
    pose(s, params, obstacles);
  }
  return { s, keys, stick, reset, look, tick };
}
