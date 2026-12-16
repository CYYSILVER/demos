import { Euler, MathUtils, Quaternion, Vector3 } from 'three';

const forward = new Vector3(0, 0, -1);

function screenDirection(vector, state, aspect) {
  const { x, y } = state.pointer;
  const tangent = Math.tan(MathUtils.degToRad(state.fov) * 0.5);
  // 与 lens.frag 的逆采样一致，鼠标给出的是已畸变的屏幕坐标。
  const radius = (x * Math.min(aspect, 1)) ** 2 + (y * Math.min(1 / aspect, 1)) ** 2;
  const scale = tangent * (1 + state.warp * (0.19 * radius - 0.222));
  return vector.set(x * aspect * scale, y * scale, -1).normalize();
}

/** 低头时眼睛和头部的附加夹角，两个相机共用。 */
export function gazeTilt(pitch) {
  return -0.298 * MathUtils.smoothstep(-pitch, 0.45, 1.13);
}

function pitchFromGaze(target) {
  if (target >= -0.45) return Math.min(1.29, target);
  // 将连续的眼睛俯角映射回输入俯角。仅在点选预览位置时执行。
  let low = -1.38,
    high = -0.45;
  for (let i = 0; i < 16; i++) {
    const middle = (low + high) / 2;
    if (middle + gazeTilt(middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** 将预览鼠标或相对位移统一成角色眼位下的方向。绘制 HUD 和摆放道具复用同一结果。 */
export function createPointer() {
  const direction = new Vector3();
  const local = new Vector3();
  const inverse = new Quaternion();
  const rotation = new Euler(0, 0, 0, 'YXZ');
  const lastEye = new Quaternion(),
    chosen = new Vector3();
  let lastAspect = 1,
    turn = null;

  function reset() {
    turn = null;
  }
  function centerPreview(state) {
    screenDirection(chosen, state, lastAspect).applyQuaternion(lastEye);
    const yaw = Math.atan2(chosen.x, -chosen.z) - state.yaw;
    const pitch = Math.asin(MathUtils.clamp(chosen.y, -1, 1));
    turn = { yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: pitchFromGaze(pitch) - state.pitch };
  }
  function advance(state, dt) {
    if (!turn) return;
    // 相对输入按增量叠加，避免在抬手动画里反复覆盖新的鼠标位移。
    const step = 1 - Math.exp(-26 * dt);
    state.yaw += turn.yaw * step;
    state.pitch = MathUtils.clamp(state.pitch + turn.pitch * step, -1.38, 1.29);
    turn.yaw *= 1 - step;
    turn.pitch *= 1 - step;
    if (Math.abs(turn.yaw) + Math.abs(turn.pitch) < 0.0001) reset();
  }

  function read({ state, aspect, eye, focus }) {
    lastEye.copy(eye);
    lastAspect = aspect;
    if (turn && state.aiming) {
      local.copy(chosen).applyQuaternion(inverse.copy(eye).invert());
    } else if (state.pointer) {
      screenDirection(local, state, aspect);
    } else {
      rotation.set(state.freeY, -state.freeX, 0);
      local.copy(forward).applyEuler(rotation);
    }
    // 观察镜头可以环绕角色，始终在角色眼位的坐标系中完成动作。
    local.lerp(forward, focus).normalize();
    direction.copy(local).applyQuaternion(eye);
  }

  function orient(device, roll) {
    inverse.copy(device.parent.quaternion).invert();
    local.copy(direction).applyQuaternion(inverse).normalize();
    device.quaternion.setFromUnitVectors(forward, local);
    device.rotateZ(roll);
  }

  return { read, orient, direction, centerPreview, advance, reset };
}
