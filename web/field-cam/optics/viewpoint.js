import { MathUtils, Vector3 } from 'three';

const up = new Vector3(0, 1, 0);
const azimuths = [0.28, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];

function clippedFraction({ origin, step, wall, radius }) {
  let near = 0,
    far = 1;
  for (const axis of ['x', 'z']) {
    const half = (axis === 'x' ? wall.w : wall.d) + radius;
    const offset = wall[axis] - origin[axis],
      delta = step[axis];
    if (Math.abs(delta) < 1e-6) {
      if (Math.abs(offset) > half) return 1;
      continue;
    }
    const a = (offset - half) / delta,
      b = (offset + half) / delta;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near >= far) return 1;
  }
  return near;
}

/** 观察镜头跟随同一角色，沿观察线缩短距离以避免穿过墙和货箱。 */
export function createViewpoint(obstacles) {
  const pivot = new Vector3(),
    offset = new Vector3();
  let angle = 0.28;
  function limit(radius) {
    let fraction = 1;
    for (const wall of obstacles)
      fraction = Math.min(fraction, clippedFraction({ origin: pivot, step: offset, wall, radius }));
    return fraction;
  }
  function clearHead(actor) {
    // 头部前倾或侧身会超出移动碰撞圆。约束角色整体，保证贴墙时眼睛和模型不会分离。
    pivot.copy(actor.body.position);
    actor.eye.getWorldPosition(offset).sub(pivot);
    offset.y = 0;
    const fraction = limit(0.082);
    if (fraction < 1) {
      actor.body.position.addScaledVector(offset, fraction - 1);
      actor.body.updateWorldMatrix(true, false);
    }
  }
  function view({ actor, camera, state, dt }) {
    if (!state.third) {
      actor.eye.getWorldPosition(camera.position);
      actor.eye.getWorldQuaternion(camera.quaternion);
      return;
    }
    const destination = azimuths[state.orbit || 0];
    const difference = destination - angle;
    angle += Math.atan2(Math.sin(difference), Math.cos(difference)) * (1 - Math.exp(-dt * 12));
    // 纵向画幅的上方有两排触控按钮；侧视时也要为伸出的手臂留出横向空间。
    const portrait = 1 - MathUtils.smoothstep(camera.aspect, 0.45, 0.96);
    const panorama = MathUtils.smoothstep(camera.aspect, 1.92, 2.25);
    const distance = 2.48 + 0.24 * state.run + 0.76 * portrait + 0.26 * panorama;
    pivot.copy(actor.body.position);
    pivot.y = 0.97 - 0.252 * state.crouch;
    const yaw = angle - state.bodyYaw;
    offset.set(
      Math.sin(yaw) * distance,
      0.64 - MathUtils.clamp(state.bodyPitch, -1, 1) * 0.53,
      Math.cos(yaw) * distance,
    );
    const fraction = limit(0.135);
    offset.multiplyScalar(fraction);
    offset.y += Math.max(0, 0.7 - fraction) * 2.35;
    camera.position.copy(pivot).add(offset);
    camera.fov = 60 + 4 * state.run;
    camera.up.copy(up);
    camera.lookAt(pivot);
  }
  return { clearHead, view };
}
