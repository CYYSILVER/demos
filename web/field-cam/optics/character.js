import { Group, Vector3, MathUtils, Euler, Quaternion, CircleGeometry, Mesh, ShaderMaterial } from 'three';
import { maker } from '../src/hand';
import { createLeg, poseLeg } from '../src/legs';
import { belt, jacket, helmet, createArms } from './outfit';
import { gazeTilt } from './pointer';

const up = new Vector3(0, 1, 0);
const leftWrist = new Vector3(-0.182, -0.255, -0.174);
const rightWrist = new Vector3(0.08, -0.308, 0.18);

function groundShadow() {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;
      void main(){gl_FragColor=vec4(.018,.021,.025,.43*pow(1.-min(dot(p,p),1.),2.));}`,
  });
  const disc = new Mesh(new CircleGeometry(1, 26), material);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.017;
  return disc;
}

function lineUp(mesh, start, end, length) {
  const axis = new Vector3().subVectors(end, start);
  mesh.position.copy(start);
  mesh.scale.y = axis.length() / length;
  mesh.quaternion.setFromUnitVectors(up, axis.normalize());
}

function solveArm({ arm, shoulder, wrist, down }) {
  const direction = new Vector3().subVectors(wrist, shoulder);
  const length = Math.max(0.04, direction.length());
  direction.normalize();
  const pole = new Vector3((0.74 + 0.86 * down) * arm.side, -1 + 1.28 * down, 0.42 - 1.12 * down);
  pole.addScaledVector(direction, -pole.dot(direction)).normalize();
  const span = Math.min(0.59, length);
  const reach = (0.315 ** 2 - 0.276 ** 2 + span ** 2) / (2 * span);
  const rise = Math.sqrt(Math.max(0, 0.315 ** 2 - reach ** 2));
  const elbow = shoulder
    .clone()
    .addScaledVector(direction, (reach * length) / span)
    .addScaledVector(pole, rise);
  lineUp(arm.upper, elbow, shoulder, 0.315);
  lineUp(arm.lower, wrist, elbow, 0.276);
}

function stepLeg({ leg, base, side, state, shadow }) {
  const { vx, vz, bodyYaw: yaw, gait, phase, crouch, run } = state;
  const speed = Math.hypot(vx, vz);
  const front = vx * Math.sin(yaw) - vz * Math.cos(yaw);
  const right = vx * Math.cos(yaw) + vz * Math.sin(yaw);
  const cycle = (phase / (2 * Math.PI) + (side > 0 ? 0.5 : 0)) % 1;
  const swing = Math.max(0, cycle * 2 - 1);
  const lift = Math.sin(swing * Math.PI) * gait;
  const position = cycle <= 0.5 ? 1 - 4 * cycle : -Math.cos(Math.PI * swing);
  // 支撑期内脚掌在角色坐标中反向平移，抵消身体位移，避免整只脚在地上滑动。
  const stride = (Math.PI * 0.5 * position) / (6.54 + speed * 1.58);
  const foot = new Vector3(
    side * 0.154 + right * stride * 0.64,
    0.107 + lift * (0.083 + 0.054 * run),
    -0.019 - front * stride,
  );
  const joint = base.clone().add(new Vector3(side * 0.111, 0, 0));
  const bend = new Vector3(side * (0.117 + 0.37 * crouch), 0, -1);
  poseLeg(leg, joint, foot, bend);
  leg.foot.rotation.set(-lift * 0.21, -0.092 * side, 0);
  shadow.position.set(foot.x, 0.014, foot.z - 0.065);
  shadow.scale.set(0.174 - 0.039 * lift, 0.278 - 0.04 * lift, 1);
}

/** 先解算身体，头部实际眼位驱动相机和道具，最后求双臂姿态。 */
export function createCharacter(scene, material) {
  const skullRotation = new Euler(),
    spineInverse = new Quaternion();
  const body = new Group(),
    spine = new Group(),
    head = new Group(),
    eye = new Group();
  const clothes = jacket(material),
    hat = helmet(material),
    hips = belt(material);
  const ground = groundShadow(),
    contacts = [groundShadow(), groundShadow()];
  const legs = [-1, 1].map((side) => createLeg(maker, material, body, side));
  const arms = createArms(body, material);
  ground.position.x = 0.071;
  ground.scale.set(0.65, 0.515, 1);
  scene.add(body);
  body.add(hips, spine, ground, ...contacts);
  spine.add(clothes, head);
  head.add(hat, eye);
  eye.position.set(0, 0.034, -0.108);

  function pose(state) {
    const { phase, gait, crouch, lean, run } = state;
    const step = Math.sin(phase),
      sway = 0.022 * step * gait;
    const bob = (Math.sin(phase * 2 - 0.45) * 0.023 + 0.006 * Math.cos(phase * 4)) * gait;
    body.position.set(state.p.x, 0, state.p.z);
    body.rotation.y = -state.bodyYaw;
    hips.position.set(sway, 0.932 - 0.405 * crouch + bob, 0.026 + 0.131 * crouch);
    hips.rotation.set(0, 0.085 * step * gait, -sway);
    spine.position.copy(hips.position);
    const nod = MathUtils.clamp(state.orientation.x, -1.16, 1.15);
    const down = MathUtils.smoothstep(-nod, 0.45, 1.13);
    spine.rotation.set(
      -0.115 - 0.237 * crouch - 0.17 * run + 0.12 * nod - 0.12 * down,
      -0.116 - 0.07 * step * gait,
      -0.29 * lean + state.roll * 0.09 + 0.04 * step * gait,
      'YXZ',
    );
    head.position.set(0.004, 0.704 + 0.003 * Math.sin(state.time * 1.95), -0.013 - 0.134 * down);
    // 同一套骨架先固定眼位，镜头管理器只读这个节点。在第一人称只隐藏遮挡眼睛的头部外壳。
    spine.updateWorldMatrix(true, false);
    // 低头时脖颈前倾，最后一段由眼睛转动完成，避免把整颗头转进衣领。
    spine.getWorldQuaternion(spineInverse).invert();
    skullRotation.copy(state.orientation);
    skullRotation.x = MathUtils.clamp(state.orientation.x, -1.015, 1.02);
    head.quaternion.setFromEuler(skullRotation).premultiply(spineInverse);
    eye.rotation.x = state.orientation.x - skullRotation.x + gazeTilt(state.orientation.x);
    hat.visible = !!state.third;
    head.updateWorldMatrix(false, true);
    for (let i = 0; i < 2; i++)
      stepLeg({ leg: legs[i], base: hips.position, side: i * 2 - 1, state, shadow: contacts[i] });
  }
  function followHands({ device, down }) {
    device.updateWorldMatrix(true, false);
    const targets = arms.map((arm) => ({
      arm,
      down,
      shoulder: new Vector3(0.209 * arm.side, 0.501, 0.018).applyMatrix4(spine.matrix),
      wrist: body.worldToLocal(
        (arm.side < 0 ? leftWrist : rightWrist).clone().applyMatrix4(device.matrixWorld),
      ),
    }));
    // 工作空间不足时先收回双手，再允许肩胛小幅前移。手套和袖口共享修正量。
    const adjustment = new Vector3();
    for (const { wrist, shoulder } of targets) {
      const delta = wrist.clone().add(adjustment).sub(shoulder);
      const length = delta.length();
      if (length > 0.633) adjustment.addScaledVector(delta, 0.633 / length - 1);
    }
    if (adjustment.lengthSq() > 0) {
      const worldShift = adjustment.clone().applyQuaternion(body.quaternion);
      const parent = device.parent;
      device.position.add(
        worldShift.applyQuaternion(parent.quaternion.clone().invert()).divideScalar(parent.scale.x),
      );
      device.updateWorldMatrix(true, false);
    }
    for (const target of targets) {
      const { wrist, shoulder } = target;
      wrist.add(adjustment);
      const length = wrist.distanceTo(shoulder);
      if (length > 0.575) shoulder.lerp(wrist, Math.min(0.06, length - 0.575) / length);
      solveArm(target);
    }
  }
  return { body, spine, eye, pose, followHands };
}
