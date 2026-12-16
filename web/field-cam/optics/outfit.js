import { Group } from 'three';
import { maker } from '../src/hand';
import { strip, cap } from './shapes';

const field = [0x434c43, 1],
  dark = [0x29312f, 1],
  pocket = [0x4c544a, 1],
  green = [0x60674f, 1];
const black = [0x191e21, 4],
  rubber = [0x303638, 4],
  steel = [0x626862, 3],
  ceramic = [0x393f3c];
const trim = [0xb2b7a6, 2],
  amber = [0xf4a53c, 2],
  tinted = [0x22414c, 3];

function badge(m, { x, y, z, scale = 1, flip = 1 }) {
  const segment = (offsetX, offsetY, w, h) => {
    strip(m, [x + offsetX * scale, y + offsetY * scale, z], [w * scale, h * scale, 0.002], trim);
  };
  segment(-0.026, 0, 0.008, 0.055);
  segment(0.001, 0, 0.008, 0.055);
  for (const side of [-1, 1]) segment(-0.0125, side * 0.024, 0.026, 0.008);
  segment(0.04, 0, 0.008, 0.055);
  segment(0.016, 0.0125, 0.008, 0.03);
  segment(0.03, -0.0025, 0.034, 0.008);
  for (let i = 0; i < 3; i++)
    strip(
      m,
      [x + (-0.066 + i * 0.009) * scale, y, z + 0.0005 * flip],
      [0.005 * scale, 0.046 * scale, 0.002],
      amber,
      [0, 0, -0.18],
    );
}

/** 工装头盔、深色面罩与反光标志。眼位节点单独保留在面罩内侧。 */
export function helmet(material) {
  const m = maker();
  m.oval([0, -0.006, 0.006], [0.106, 0.143, 0.123], dark);
  m.oval([0, -0.05, -0.057], [0.092, 0.095, 0.083], black);
  m.oval([0, 0.082, 0.015], [0.144, 0.114, 0.162], ceramic);
  m.oval([0, 0.067, 0.011], [0.146, 0.046, 0.164], rubber);
  m.oval([0, 0.085, 0.009], [0.146, 0.069, 0.166], field);
  m.cube([0, 0.041, -0.106], [0.225, 0.082, 0.075], black);
  m.oval([0, 0.04, -0.136], [0.108, 0.044, 0.034], tinted);
  m.oval([0, -0.052, -0.115], [0.082, 0.069, 0.041], rubber);
  m.cube([0, -0.057, -0.154], [0.067, 0.067, 0.023], dark, [0.23, 0, 0]);
  for (let i = 0; i < 5; i++)
    strip(m, [0, -0.081 + i * 0.011, -0.17 + i * 0.0025], [0.055, 0.004, 0.003], black, [0.23, 0, 0]);
  for (const side of [-1, 1]) {
    m.cube([side * 0.126, -0.004, -0.004], [0.035, 0.105, 0.085], black, [0.13, 0, 0]);
    m.oval([side * 0.14, -0.005, 0.004], [0.028, 0.062, 0.05], pocket);
    cap(m, {
      point: [side * 0.164, -0.006, 0.003],
      radius: 0.027,
      length: 0.012,
      style: rubber,
      axis: 'x',
    });
    m.cube([side * 0.127, 0.063, 0.012], [0.025, 0.025, 0.134], black);
    for (let j = 0; j < 4; j++)
      strip(m, [side * 0.14, 0.063, -0.037 + j * 0.032], [0.008, 0.013, 0.014], steel);
    m.cube([0.052 * side, 0.175, 0.019], [0.026, 0.015, 0.104], dark, [0, 0, -side * 0.3]);
    m.cube([side * 0.084, 0.099, 0.133], [0.036, 0.031, 0.007], dark, [-0.15, side * 0.55, 0]);
  }
  m.cube([0, 0.089, 0.169], [0.112, 0.06, 0.022], black, [-0.07, 0, 0]);
  m.cube([0, 0.097, 0.181], [0.081, 0.012, 0.003], amber);
  m.cube([0, 0.073, 0.182], [0.056, 0.006, 0.003], steel);
  return m.finish(material);
}

/** 背部、胸前和腰间的细节从两边观察都使用同一几何。 */
export function jacket(material) {
  const m = maker();
  m.oval([0, 0.265, 0], [0.211, 0.334, 0.151], field);
  m.oval([0, 0.465, 0.014], [0.258, 0.14, 0.162], field);
  m.oval([0, 0.595, 0.018], [0.096, 0.124, 0.103], dark);
  m.oval([0, 0.567, 0.015], [0.165, 0.068, 0.152], pocket);
  m.oval([0, 0.551, 0.01], [0.189, 0.056, 0.174], dark);
  m.cube([0, 0.321, 0.004], [0.374, 0.399, 0.279], dark);
  m.cube([0, 0.348, 0.135], [0.331, 0.34, 0.076], black);
  m.cube([0, 0.338, 0.179], [0.297, 0.305, 0.063], pocket);
  m.cube([0, 0.411, 0.209], [0.249, 0.098, 0.016], dark);
  m.cube([0, 0.408, 0.219], [0.192, 0.08, 0.008], black);
  badge(m, { x: 0.009, y: 0.41, z: 0.224 });
  for (let i = 0; i < 5; i++) {
    const y = 0.231 + i * 0.026;
    m.cube([0, y, 0.215], [0.265, 0.015, 0.014], dark);
    for (let j = -2; j <= 2; j++) strip(m, [j * 0.049, y, 0.224], [0.005, 0.016, 0.002], green);
  }
  m.cube([0, 0.366, -0.142], [0.314, 0.315, 0.068], dark);
  for (const side of [-1, 1]) {
    m.cube([side * 0.145, 0.447, 0.011], [0.063, 0.23, 0.324], dark, [0, 0, -side * 0.136]);
    m.cube([side * 0.151, 0.495, 0.146], [0.048, 0.138, 0.059], pocket, [-0.46, 0, -side * 0.18]);
    m.cube([side * 0.165, 0.4, 0.17], [0.039, 0.134, 0.026], black);
    m.cube([side * 0.164, 0.366, 0.189], [0.045, 0.022, 0.007], steel);
    m.cube([side * 0.146, 0.462, -0.158], [0.048, 0.166, 0.025], pocket, [0.22, 0, -side * 0.15]);
    m.cube([side * 0.15, 0.438, -0.18], [0.055, 0.029, 0.012], black);
    for (let i = 0; i < 3; i++)
      strip(m, [side * 0.149, 0.384 + 0.013 * i, -0.18], [0.045, 0.005, 0.009], green);
    m.cube([side * 0.201, 0.157, 0.045], [0.074, 0.164, 0.133], pocket, [0, side * 0.06, 0]);
    m.cube([side * 0.211, 0.208, 0.05], [0.086, 0.054, 0.142], dark);
    m.cube([side * 0.255, 0.183, 0.053], [0.008, 0.074, 0.028], black);
  }
  for (let i = -1; i <= 1; i++) {
    m.cube([0.104 * i, 0.235, -0.181], [0.098, 0.169, 0.083], pocket);
    m.cube([0.104 * i, 0.294, -0.195], [0.102, 0.063, 0.08], dark);
    m.cube([0.104 * i, 0.261, -0.237], [0.028, 0.082, 0.009], black);
    m.cube([0.104 * i, 0.257, -0.246], [0.023, 0.011, 0.004], steel);
  }
  m.cube([-0.102, 0.414, -0.188], [0.056, 0.072, 0.021], black);
  m.cube([-0.102, 0.43, -0.202], [0.031, 0.013, 0.008], amber);
  return m.finish(material);
}

/** 腰部中心是躯干和双腿的公共参考点。 */
export function belt(material) {
  const m = maker();
  m.oval([0, -0.012, 0.015], [0.212, 0.14, 0.166], field);
  m.oval([0, 0.078, 0.006], [0.224, 0.061, 0.183], black);
  for (const side of [-1, 1]) {
    m.cube([side * 0.173, 0.044, 0.083], [0.111, 0.122, 0.112], dark, [0, side * 0.16, 0]);
    m.cube([side * 0.178, 0.071, 0.144], [0.106, 0.049, 0.018], pocket, [0, side * 0.16, 0]);
    m.cube([side * 0.147, 0.055, -0.128], [0.093, 0.099, 0.08], pocket);
  }
  m.cube([0, 0.068, -0.182], [0.102, 0.062, 0.018], steel);
  m.cube([0, 0.068, -0.2], [0.079, 0.043, 0.019], rubber);
  return m.finish(material);
}

function sleeve(material, side, upper) {
  const m = maker();
  const width = upper ? 0.083 : 0.071;
  const length = upper ? 0.315 : 0.276;
  m.oval([0, 0.5 * length, 0], [width, 0.7 * length, width * 1.06], field);
  for (let i = 0; i < 5; i++) {
    const y = length * (0.14 + i * 0.172);
    const radius = width * (0.94 + 0.05 * Math.sin(i * 1.8));
    m.oval([0, y, 0], [radius, 0.047, radius * 1.04], i % 3 ? field : pocket, [
      0.21 * Math.sin(i),
      0,
      side * 0.101 * Math.cos(i),
    ]);
  }
  if (upper) {
    m.oval([0, length - 0.026, 0], [0.094, 0.104, 0.102], field);
    m.cube([0.071 * side, 0.194, 0.01], [0.038, 0.141, 0.139], dark);
    m.cube([0.089 * side, 0.205, 0.013], [0.009, 0.084, 0.11], black);
    for (let i = 0; i < 3; i++)
      strip(
        m,
        [side * 0.095, 0.207, -0.014 + i * 0.022],
        [0.004, 0.044, 0.012],
        i === 2 ? trim : amber,
        [0.24, 0, 0],
      );
    m.oval([0, 0.023, 0.012], [0.092, 0.094, 0.098], rubber);
    m.oval([0, 0.024, 0.076], [0.072, 0.071, 0.058], black);
  } else {
    m.oval([0, 0.038, 0], [0.069, 0.047, 0.073], dark);
    m.oval([0, 0.022, 0], [0.062, 0.031, 0.061], rubber);
  }
  return m.finish(material);
}

/** 每条手臂分别由上臂、前臂组成，袖口位置跟随手套。 */
export function createArms(parent, material) {
  return [-1, 1].map((side) => {
    const upper = sleeve(material, side, true),
      lower = sleeve(material, side, false);
    const group = new Group();
    group.add(upper, lower);
    parent.add(group);
    return { upper, lower, side };
  });
}
