import { Group, Vector3 } from 'three';

const sole = [0x15191d, 1],
  rubber = [0x282c2d, 1],
  leather = [0x3d3b36, 1];
const pants = [0x444a40, 1],
  seam = [0x373d32, 1],
  trim = [0x696952, 1];
const up = new Vector3(0, 1, 0);

/** 两段腿以踝关节为目标求膝盖位置，站立、行走和蹲下共用同一组关节。 */
export function poseLeg(leg, hip, ankle, bend) {
  const axis = ankle.clone().sub(hip);
  const length = axis.length();
  axis.normalize();
  const normal = bend.addScaledVector(axis, -bend.dot(axis)).normalize();
  const knee = hip
    .clone()
    .lerp(ankle, 0.5)
    .addScaledVector(normal, Math.sqrt(Math.max(0.001, 0.427 ** 2 - 0.25 * length ** 2)));
  for (const [part, base, tip] of [
    [leg.thigh, knee, hip],
    [leg.shin, ankle, knee],
  ]) {
    const direction = tip.clone().sub(base);
    part.position.copy(base);
    part.scale.y = direction.length() / 0.427;
    part.quaternion.setFromUnitVectors(up, direction.normalize());
  }
  leg.knee.position.copy(knee);
  leg.knee.quaternion.copy(leg.shin.quaternion).slerp(leg.thigh.quaternion, 0.5);
  leg.foot.position.copy(ankle);
}

/** 两种演示使用同一套工装裤、护膝和靴子。 */
export function createLeg(make, material, body, side) {
  const upper = make(),
    lower = make(),
    boot = make(),
    cap = make();
  upper.oval([0, 0.21, 0], [0.115, 0.31, 0.146], pants);
  upper.cube([0.054 * side, 0.242, -0.102], [0.114, 0.17, 0.044], seam, [0, -side * 0.28, 0]);
  upper.cube([0.054 * side, 0.31, -0.123], [0.115, 0.044, 0.02], pants, [0, -side * 0.28, 0]);
  upper.cube([0.054 * side, 0.301, -0.135], [0.084, 0.009, 0.005], trim, [0, -side * 0.28, 0]);
  for (const y of [0.066, 0.112, 0.15]) upper.oval([0, y, 0], [0.108, 0.035, 0.142], seam, [0.1, 0, 0.08 * side]);
  lower.oval([0, 0.22, 0.008], [0.099, 0.282, 0.12], pants);
  for (const y of [0.086, 0.139, 0.27, 0.331])
    lower.oval([0, y, 0.004], [0.102, 0.049, 0.111], seam, [-0.085, 0.04, 0.18 * side]);
  cap.oval([0, 0, -0.034], [0.105, 0.13, 0.12], rubber);
  cap.oval([0, 0, -0.116], [0.093, 0.105, 0.058], sole);
  for (let i = -1; i <= 1; i++) cap.cube([0, i * 0.032, -0.169], [0.096, 0.009, 0.009], rubber);
  boot.cube([0, -0.08, -0.069], [0.144, 0.055, 0.304], sole);
  boot.oval([0, -0.031, -0.063], [0.083, 0.072, 0.167], leather);
  boot.oval([0, -0.038, -0.157], [0.078, 0.072, 0.087], rubber);
  boot.oval([0, 0.017, 0], [0.086, 0.122, 0.102], leather);
  boot.oval([0, 0.098, 0], [0.094, 0.041, 0.106], sole);
  for (let i = 0; i < 5; i++)
    boot.cube([0, 0.024 + i * 0.015, -0.115 + i * 0.01], [0.09, 0.008, 0.009], rubber, [
      0,
      0.14 * (i % 2 ? 1 : -1),
      0,
    ]);
  const leg = {
    thigh: upper.finish(material),
    shin: lower.finish(material),
    knee: cap.finish(material),
    foot: boot.finish(material),
  };
  body.add(...Object.values(leg));
  return leg;
}

/** 低头可以看到鞋面、护膝和工装，步幅由实际位移控制。 */
export function createLegs(scene, make, material) {
  const body = new Group();
  const legs = [-1, 1].map((side) => createLeg(make, material, body, side));
  const waist = make();
  waist.oval([0, -0.026, 0.227], [0.211, 0.153, 0.166], seam);
  for (const side of [-1, 1]) {
    waist.cube([side * 0.13, 0.082, 0.102], [0.102, 0.137, 0.074], rubber, [0, -0.21 * side, 0]);
    waist.cube([side * 0.13, 0.139, 0.089], [0.101, 0.043, 0.079], seam, [0, -0.21 * side, 0]);
    waist.cube([side * 0.13, 0.135, 0.044], [0.024, 0.052, 0.009], sole, [0, -0.21 * side, 0]);
  }
  waist.cube([0, 0.067, 0.087], [0.305, 0.072, 0.045], sole);
  waist.cube([0, 0.067, 0.057], [0.094, 0.061, 0.025], rubber);
  const belt = waist.finish(material);
  body.add(belt);
  scene.add(body);
  return (s) => {
    body.visible = s.bodyPitch < -0.42 && s.blend > 0.03;
    if (!body.visible) return;
    body.rotation.y = -s.bodyYaw;
    const offset = 0.143 + 0.16 * s.crouch;
    body.position.set(
      s.p.x - Math.sin(s.bodyYaw) * offset,
      -(1 - s.blend) * 1.4,
      s.p.z + Math.cos(s.bodyYaw) * offset,
    );
    const yaw = s.bodyYaw;
    const vertical = 0.943 - 0.415 * s.crouch;
    const sideSpeed = s.vx * Math.cos(yaw) + s.vz * Math.sin(yaw);
    const frontSpeed = s.vx * Math.sin(yaw) - s.vz * Math.cos(yaw);
    const rate = Math.min(0.106, 0.31 / Math.max(0.001, Math.hypot(s.vx, s.vz)));
    belt.position.y = vertical + 0.018;
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      const stride = Math.cos(s.phase) * side * rate;
      const lift = Math.max(0, -Math.sin(s.phase) * side) * s.gait;
      const hip = new Vector3(0.123 * side, vertical, 0.118 + 0.103 * s.crouch);
      const ankle = new Vector3(
        side * 0.158 + stride * sideSpeed * 0.48,
        0.105 + lift * (0.092 + 0.044 * s.run),
        -0.075 - stride * frontSpeed,
      );
      const bend = new Vector3(side * (0.11 + 0.31 * s.crouch), 0, -1);
      poseLeg(legs[i], hip, ankle, bend);
      legs[i].foot.rotation.set(lift * 0.24, -0.102 * side, 0);
    }
  };
}
