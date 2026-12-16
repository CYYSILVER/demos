import { Group, MathUtils, Quaternion, Scene } from 'three';
import { createCharacter } from './character';
import { createViewpoint } from './viewpoint';
import { createFinish } from './finish';
import { createProp } from './prop';
import { createWindow, createRound } from './frames';
import { createGlass, imageDiameter } from './lens-pass';
import { createPointer, gazeTilt } from './pointer';

function poseDevice({ device, camera, state, focus, swap, magnified }) {
  const tangent = Math.tan(MathUtils.degToRad(state.fov) * 0.5);
  const fit = Math.min(1, camera.aspect * 1.25);
  const size = state.size || 1;
  const image = magnified ? imageDiameter : 0.26;
  const wide = Math.min(1, camera.aspect * 0.92);
  const idle = 1 - focus;
  const { handSway, handBob, time, freeX, freeY, run } = state;
  const horizontal = MathUtils.clamp(freeX, -0.24, 0.24);
  const vertical = MathUtils.clamp(freeY, -0.17, 0.17);
  const sway = Math.sin(time * 1.19) * 0.0014 * state.blend;
  const breath = Math.sin(time * 1.75) * 0.0017 * state.blend;
  const down = MathUtils.smoothstep(-state.orientation.x, 0.51, 1.18);
  const offset = (0.276 - 0.129 * down) * wide + 0.24 * horizontal + handSway;
  const height = (-0.218 * tangent) / 0.78 + handBob + 0.22 * vertical - 0.052 * run + 0.085 * down;
  // 镜片靠近观察点，主相机视角保持不变。竖屏按屏幕短边限制镜框大小。
  device.position.set(
    offset * idle + (0.046 * horizontal + 0.09 * handSway) * focus + sway,
    height * idle + (0.04 * vertical + 0.08 * handBob) * focus + breath - 0.047 * swap,
    -MathUtils.lerp(0.674 / size - 0.252 * down, 0.061 / (image * tangent * fit * size), focus),
  );
  return (
    (-0.065 + 0.075 * state.strafe - 0.024 * state.turn) * idle -
    0.19 * swap +
    0.003 * Math.sin(time * 1.9) * focus
  );
}

/** 道具与镜片共用刚体变换，切换时在短暂放低的阶段替换可见外壳。 */
export function createOpticRig(uniforms, world, pointer = createPointer()) {
  const scene = new Scene(),
    carry = new Group(),
    device = new Group();
  const finish = createFinish(uniforms.metal, uniforms.concreteNormal);
  const glass = createGlass();
  const windowFrame = createWindow(finish),
    roundFrame = createRound(finish);
  const actor = createCharacter(scene, finish);
  const { view, clearHead } = createViewpoint(world.obstacles);
  device.add(createProp(finish), windowFrame, roundFrame, glass.flat, glass.round);
  carry.add(device);
  carry.scale.setScalar(0.485);
  scene.add(carry);
  const inverse = new Quaternion();
  let previous,
    displayed,
    switched = -1,
    focus = 0;
  function pose(state, camera, dt) {
    actor.pose(state);
    clearHead(actor);
    if (!previous) displayed = previous = state.optic;
    if (previous !== state.optic) {
      previous = state.optic;
      switched = state.time;
    }
    const progress = MathUtils.clamp((state.time - switched) / 0.24, 0, 1);
    const swap = Math.sin(progress * Math.PI) ** 2;
    if (progress >= 0.5) displayed = state.optic;
    const magnified = displayed === 3;
    focus = MathUtils.smoothstep(state.focus, 0, 1) * (1 - 0.74 * swap);
    windowFrame.visible = !magnified;
    roundFrame.visible = magnified;
    actor.eye.getWorldPosition(carry.position);
    actor.eye.getWorldQuaternion(carry.quaternion);
    pointer.read({ state, aspect: camera.aspect, eye: carry.quaternion, focus });
    // 低头观察躯干时，道具留在胸前偏侧，不跟随头部翻向身体内部。
    const pitch = state.orientation.x;
    const down = MathUtils.smoothstep(-pitch, 0.45, 1.13);
    const visualPitch = pitch + gazeTilt(pitch);
    const relaxed = MathUtils.clamp(pitch, -0.48, 0.71) + down * 0.46;
    carry.rotateX((relaxed - visualPitch) * (1 - focus));
    const roll = poseDevice({ device, camera, state, focus, swap, magnified });
    pointer.orient(device, roll);
    actor.followHands({ device, down: down * (1 - focus) });
    view({ actor, camera, state, dt });
  }
  function update(state, camera) {
    const sun = 0.96 - 0.24 * Math.sin(-state.bodyYaw);
    finish.uniforms.sun.value = sun;
    finish.uniforms.keyLight.value
      .set(-1, 0.64, -0.37)
      .normalize()
      .applyQuaternion(inverse.copy(camera.quaternion).invert());
    glass.update({
      camera,
      state,
      focus,
      magnified: displayed === 3,
      sun,
      device,
    });
  }
  return {
    scene,
    pose,
    update,
    unlit: true,
    hudDirection: pointer.direction,
    resize: glass.resize,
    beforeScene: glass.beforeScene,
    filter: glass.filter,
  };
}
