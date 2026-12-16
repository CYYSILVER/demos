import { geometry } from './geometry.js';
import { finish as f } from './palette.js';
import { crate, drum, panel, sconce, shutter, stripLight, wire } from './fixtures.js';

function shell(g) {
  g.box([0, -0.1, 0], [16.5, 0.2, 30.5], { color: 0x929391, type: 2, face: 2, density: 29 });
  g.box([0, 5.71, 0], [16.5, 0.22, 30.5], { ...f.beam, face: -2, density: 10 });
  for (const sign of [-1, 1]) g.box([0, 2.8, sign * 15.15], [16.4, 5.6, 0.3], f.wall);
  g.box([8.15, 2.8, 0], [0.3, 5.6, 30.1], f.wall);
  g.box([7.97, 0.82, 0], [0.08, 1.64, 30], f.green);
  g.box([-8.15, 0.61, 0], [0.3, 1.22, 30], f.wall);
  g.box([-8.15, 5.14, 0], [0.3, 0.92, 30], f.wall);
  g.box([-7.955, 1.19, 0], [0.5, 0.14, 30], f.sill);
  g.box([-7.98, 0.52, 0], [0.06, 1.04, 30], f.green);
  for (let j = -3; j <= 3; j++) {
    const z = j * 5;
    for (const x of [-7.78, 7.78]) {
      g.box([x, 2.8, z], [0.52, 5.6, 0.52], f.wall);
      g.box([x, 0.72, z], [0.56, 1.44, 0.56], f.green);
    }
    g.box([0, 5.26, z], [16, 0.68, 0.47], f.beam);
    g.box([0, 4.94, z], [16, 0.054, 0.51], f.dark);
    if (j === 3) break;
    const c = z + 2.5;
    g.box([-8.22, 2.95, c], [0.035, 3.56, 5.05], {
      color: 0xe5faff,
      type: 6,
      shadow: false,
      density: 0,
      face: 1,
    });
    for (let i = -3; i <= 3; i++)
      g.box([-8.035, 2.95, c + i * 0.73], [0.108, 3.52, i % 3 === 0 ? 0.091 : 0.048], f.dark);
    for (const y of [1.29, 2.19, 3.04, 3.89, 4.66]) g.box([-8.03, y, c], [0.12, 0.06, 4.75], f.dark);
    g.light([-7.6, 3.15, c], [0.44, 0.69, 1], 3.5, 0.8);
  }
  for (const x of [-5.8, -2.05, 5.93]) {
    g.box([x, 0.002, 0], [0.078, 0.002, 29.9], { ...f.safety, shadow: false, face: 2 });
    for (let z = -14; z < 15; z++)
      g.box([x + 0.128, 0.002, z], [0.058, 0.002, 0.46], { ...f.chalk, face: 2, shadow: false });
  }
  for (const z of [-11.6, -1.7, 7.2, 13.7]) {
    g.box([-3.93, 0.004, z], [6.6, 0.005, 0.25], { ...f.black, face: 2, shadow: false });
    for (let i = 0; i < 100; i++)
      g.box([-7.21 + i * 0.066, 0.009, z], [0.034, 0.012, 0.243], {
        ...f.iron,
        density: 2,
        face: 2,
        shadow: false,
      });
  }
}

function partitions(g) {
  const front = 3.3;
  for (const [x, w] of [
    [0.94, 3.88],
    [5.05, 1.1],
  ]) {
    g.box([x, 2.8, 3.05], [w, 5.6, 0.5], f.wall);
    g.box([x, 0.66, front + 0.01], [w, 1.32, 0.04], f.green);
    g.box([x, 1.395, front + 0.016], [w, 0.063, 0.03], f.plaster(0xd38525));
    g.box([x, 0.1, front + 0.05], [w, 0.2, 0.12], f.dark);
  }
  g.box([3.68, 4.24, 3.05], [1.66, 2.72, 0.5], f.beam);
  for (const x of [2.898, 4.48]) g.box([x, 1.5, 3.26], [0.089, 3, 0.16], f.iron);
  g.box([3.69, 2.86, 3.27], [1.74, 0.14, 0.17], f.iron);
  g.plaque([3.68, 2.55, 3.358], [0.87, 0.27], 'exit');
  g.box([3.68, 2.55, 3.29], [0.88, 0.28, 0.12], f.black);
  for (const x of [3.42, 3.93]) g.box([x, 2.69, 3.28], [0.02, 0.3, 0.02], f.black);
  g.plaque([0.66, 2.64, front + 0.013], [2.73, 2.03], '04');
  g.plaque([0.34, 1.062, front + 0.037], [1.97, 0.362], 'pump');
  sconce(g, [3.69, 3.24, 3.41]);
  panel(g, [2.28, 1.84, 3.46], 1);
  g.box([-0.82, 2.8, -0.62], [0.36, 5.6, 6.88], f.wall);
  g.box([-1.018, 0.66, -0.63], [0.037, 1.32, 6.89], f.green);
  g.box([5.44, 2.8, -0.62], [0.32, 5.6, 6.88], f.wall);
  g.box([2.92, 2.8, -3.88], [5.34, 5.6, 0.36], f.wall);
  g.box([0.43, 2.8, -2.95], [0.36, 5.6, 1.55], f.wall);
  g.box([-0.46, 4.24, -3.87], [1.53, 2.72, 0.39], f.beam);
  g.plaque([1.73, 2.31, -3.684], [2.35, 1.74], '05');
  panel(g, [3.91, 1.42, -3.56], 3);
  g.box([1.7, 0.69, -3.67], [2.45, 1.38, 0.08], f.green);
  sconce(g, [4.35, 2.79, -3.56], true);
  stripLight(g, [2.04, 3.91, 0.61]);
  g.plaque([-1.028, 2.39, 0.06], [2.11, 0.39], 'route', -Math.PI / 2);
  for (const z of [-4.99, 5.04]) {
    g.box([5.18, 2.8, z], [0.46, 5.6, 0.48], f.wall);
    g.box([5.18, 0.82, z], [0.51, 1.64, 0.51], f.green);
  }
  for (const z of [0.6, -2.8]) {
    g.box([-1.026, 1.46, z], [0.072, 0.68, 0.95], f.dark);
    for (let j = 0; j < 9; j++) g.box([-1.075, 1.17 + 0.07 * j, z], [0.066, 0.032, 0.86], f.iron, [0, 0, 0.28]);
  }
  for (const x of [1.16, 1.64]) g.obstacles.push({ x, z: 3.59, w: 0.102, d: 0.102 });
  g.box([-0.92, 0.79, 3.36], [0.137, 1.58, 0.12], f.stripe);
}

function pipeRuns(g) {
  for (const [x, y, r, style] of [
    [-1.6, 4.16, 0.25, f.pipe],
    [-2.24, 4.24, 0.153, f.dark],
    [-2.68, 4.2, 0.118, f.iron],
    [6.16, 4.32, 0.23, f.pipe],
    [6.88, 4.34, 0.25, f.dark],
    [-6.54, 4.68, 0.096, f.iron],
  ]) {
    g.cylinder([x, y, -14.95], [x, y, 14.95], r, style, 18);
    for (let j = -3; j < 3; j++) {
      const z = j * 5 + 0.49;
      g.cylinder([x, y, z], [x, y, z + 0.118], r + 0.045, f.iron, 16);
      g.cylinder([x, y, z + 0.057], [x, y, z + 0.076], r + 0.048, f.black, 16);
    }
  }
  for (let j = -2; j <= 2; j++) {
    for (const x of [-2.2, 6.52]) {
      g.box([x, 3.823, j * 5], [1.98, 0.091, 0.11], f.dark);
      for (const dx of [-0.92, 0.92]) g.box([x + dx, 4.44, j * 5], [0.041, 1.22, 0.052], f.iron);
    }
    stripLight(g, [-4.38, 4.44, j * 5 + 1.1], j % 2 === 0);
    stripLight(g, [6.62, 3.63, j * 5 + 2.5], j === 0 || j === -2);
  }
  for (const y of [0.48, 0.82, 1.13]) {
    g.cylinder([7.54, y, -14.96], [7.54, y, 14.96], 0.127, y === 0.82 ? f.pipe : f.iron, 14);
    for (let z = -14; z <= 14; z += 3.5) g.cylinder([7.54, y, z], [7.54, y, z + 0.12], 0.159, f.dark, 12);
  }
  for (const z of [-12, -7, 2.4, 7.4, 12.4]) {
    g.box([7.887, 2.91, z], [0.17, 1.44, 2.14], f.iron);
    g.box([7.791, 2.91, z], [0.033, 1.29, 1.99], f.black);
    for (let i = 0; i < 11; i++) g.box([7.76, 2.37 + i * 0.106, z], [0.109, 0.034, 1.97], f.dark, [0, 0, -0.38]);
    g.box([7.65, 3.83, z], [0.22, 0.096, 1.16], f.dark);
    g.box([7.658, 3.76, z], [0.15, 0.051, 1.04], f.warm);
    g.light([7.44, 3.56, z], [1, 0.42, 0.13], 1.65, 0.16);
  }
  g.obstacles.push({ x: 7.68, z: 0, w: 0.32, d: 15 });
  for (const x of [1.16, 1.64]) {
    g.cylinder([x, 0.025, 3.59], [x, 1.06, 3.59], 0.095, f.iron, 12);
    g.cylinder([x, 1.06, 3.59], [x, 1.06, 3.29], 0.098, f.dark);
  }
  for (let i = 0; i < 3; i++) {
    wire(g, [-7.65, 4.77 - i * 0.071, 5.1], [-1.18, 4.53, 4.98], 0.62 + i * 0.24);
    wire(g, [-2.98, 3.92, -5.04], [5.65, 4.67, -5.4], 0.48 + 0.24 * i);
    wire(g, [-7.42, 4.5, -10], [7.68, 4.42, -10.2], 1.16 + 0.14 * i);
  }
  g.cylinder([-7.59, 0.35, -14.97], [-7.59, 0.35, 14.97], 0.084, f.pipe);
  for (const z of [-13, -7.1, -1.7, 2.6, 7.7, 12.6]) g.box([-7.74, 0.35, z], [0.52, 0.24, 0.15], f.iron);
  g.obstacles.push({ x: -7.76, z: 0, w: 0.27, d: 15 });
  for (const z of [5.14, -4.82, 10.16])
    for (const dx of [-0.16, 0.16]) {
      g.cylinder([-7.32 + dx, 0.04, z], [-7.32 + dx, 5.21, z], 0.077, f.iron, 9);
      for (let j = 0; j < 4; j++) g.box([-7.32 + dx, 0.37 + 1.3 * j, z], [0.2, 0.088, 0.2], f.rust);
    }
}

function storage(g) {
  shutter(g, [-3.78, -14.92], 4.7, f.steel(0x9b4a26));
  g.plaque([1.86, 2.64, -14.988], [3.64, 2.3], '06');
  sconce(g, [-3.78, 3.96, -14.87], true);
  sconce(g, [4.84, 3.2, -14.87]);
  g.plaque([-3, 2.32, 14.99], [4.7, 1.49], 'south', Math.PI);
  for (let i = 0; i < 3; i++) {
    const z = 12.7 - 0.86 * i;
    drum(g, [-6.42, z], i === 2 ? f.pipe : f.blue);
    drum(g, [4.3, -13 + i * 0.79], f.rust);
  }
  for (const [x, y, z, s] of [
    [-6.6, 0, 4.41, 0.86],
    [-6.56, 0.877, 4.38, 0.74],
    [-6.31, 0, -5.85, 1],
    [1.01, 0, 7.52, 1.08],
    [1.04, 1.102, 7.48, 0.95],
    [2.52, 0, 7.32, 1.05],
    [1.14, 0, 8.96, 1.03],
    [4.7, 0, 13.4, 1.32],
    [5.8, 0, -8.75, 1.05],
    [5.79, 1.071, -8.74, 0.82],
    [-0.84, 0, -11.8, 1.15],
    [0.46, 0, -11.8, 0.88],
    [1.45, 0, -11.8, 0.68],
    [-1.77, 0, -3.17, 0.75],
  ]) {
    crate(g, [x, y, z], s);
  }
  drum(g, [-6.21, 5.66], f.pipe);
  drum(g, [-6.99, 5.6], f.blue);
  drum(g, [-0.44, 3.76], f.blue);
  drum(g, [1.87, 8.69], f.pipe);
  drum(g, [2.23, -10.9], f.pipe);
  for (let i = 0; i < 4; i++) {
    const x = -0.21 + i * 1.39;
    g.box([x, 1.27, 14.39], [1.31, 2.54, 1.1], { ...f.steel(0x596760), collision: true });
    for (let j = 0; j < 8; j++) g.box([x, 2.2 - j * 0.049, 13.827], [0.76, 0.025, 0.03], f.black);
    g.box([x + 0.44, 1.14, 13.81], [0.056, 0.25, 0.09], f.zinc);
    g.plaque([x, 1.48, 13.823], [0.27, 0.293], 'high', Math.PI);
  }
  g.light([0.9, 3.4, 12.67], [1, 0.33, 0.102], 5, 0.3);
  stripLight(g, [2.1, 4.05, -9.87]);
  for (const x of [1.45, 2.7, 3.95]) {
    g.cylinder([x, 0.03, -6.67], [x, 3.15, -6.67], 0.5, f.blue, 24);
    g.obstacles.push({ x, z: -6.67, w: 0.48, d: 0.48 });
    for (const y of [0.2, 1.92, 3.12])
      g.cylinder([x, y - 0.054, -6.67], [x, y + 0.054, -6.67], 0.533, f.iron, 22);
    g.cylinder([x, 1.46, -6.67], [x, 1.56, -6.67], 0.508, f.zinc, 23);

    g.cylinder([x, 3.08, -6.67], [x, 5.61, -6.67], 0.131, f.iron);
  }
}

/** 泵站通道围绕机房形成闭环，坐标单位为米。 */
export function createWorld() {
  const g = geometry();
  shell(g);
  partitions(g);
  pipeRuns(g);
  storage(g);
  return g;
}
