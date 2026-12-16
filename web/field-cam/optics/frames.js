import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { maker } from '../src/hand';
import { cap, rim, strip } from './shapes';

const black = [0x17191a, 4],
  inner = [0x0f1113, 4],
  gray = [0x414545],
  edge = [0x595e60, 3];
const casing = [0x35383b],
  rubber = [0x242729, 4],
  accent = [0xeda94c, 2],
  ivory = [0xa9a89a, 2];
const tan = [0x756d5e];

/** 镜框上的装饰字样随模型移动，避免使用屏幕贴图。 */
function emblem(text, size, point) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d0d2c8';
  ctx.font = 'bold 52px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 43, 490);
  const material = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
    toneMapped: false,
  });
  const label = new Mesh(new PlaneGeometry(size, size / 6.4), material);
  label.position.set(...point);
  return label;
}
function bolt(m, x, y, z) {
  cap(m, { point: [x, y, z], radius: 0.0056, length: 0.003, style: black, sides: 16 });
  cap(m, { point: [x, y, z + 0.0014], radius: 0.0041, length: 0.002, style: edge, sides: 12 });
  cap(m, { point: [x, y, z + 0.0025], radius: 0.0027, length: 0.001, style: inner, sides: 6 });
}
function foot(m) {
  m.cube([0, -0.085, -0.052], [0.112, 0.023, 0.165], rubber);
  m.cube([0, -0.079, -0.046], [0.119, 0.009, 0.164], gray);
  for (const side of [-1, 1]) {
    m.cube([side * 0.053, -0.09, -0.051], [0.014, 0.029, 0.163], black);
    for (const z of [-0.102, -0.013]) {
      cap(m, {
        point: [side * 0.063, -0.091, z],
        radius: 0.012,
        length: 0.017,
        style: edge,
        axis: 'x',
        sides: 8,
      });
      cap(m, {
        point: [side * 0.071, -0.091, z],
        radius: 0.006,
        length: 0.004,
        style: black,
        axis: 'x',
        sides: 6,
      });
    }
  }
}

/** 全息窗的双层倒角外框。 */
export function createWindow(material) {
  const m = maker();
  foot(m);
  rim(m, {
    outer: [0.183, 0.144, 0.029],
    inner: [0.163, 0.126, 0.022],
    depth: 0.07,
    z: -0.021,
    style: tan,
    bevel: 0.002,
  });
  rim(m, {
    outer: [0.167, 0.128, 0.023],
    inner: [0.149, 0.109, 0.019],
    depth: 0.052,
    z: -0.022,
    style: black,
  });
  rim(m, {
    outer: [0.155, 0.115, 0.019],
    inner: [0.144, 0.104, 0.017],
    depth: 0.013,
    z: -0.002,
    style: edge,
  });
  rim(m, {
    outer: [0.15, 0.11, 0.018],
    inner: [0.142, 0.102, 0.016],
    depth: 0.021,
    z: -0.008,
    style: inner,
  });
  rim(m, {
    outer: [0.178, 0.14, 0.028],
    inner: [0.173, 0.135, 0.025],
    depth: 0.003,
    z: 0.0144,
    style: gray,
    bevel: 0.0005,
  });
  m.cube([0, -0.075, -0.022], [0.175, 0.042, 0.116], casing);
  m.cube([0, -0.074, 0.032], [0.167, 0.035, 0.015], black);
  m.cube([0, -0.073, 0.039], [0.105, 0.026, 0.005], gray);
  m.cube([0, -0.073, 0.042], [0.1, 0.022, 0.003], rubber);
  for (const s of [-1, 1]) {
    bolt(m, 0.066 * s, -0.073, 0.04);
    cap(m, { point: [s * 0.091, -0.066, -0.015], radius: 0.017, length: 0.018, style: rubber, axis: 'x' });
    cap(m, { point: [s * 0.101, -0.066, -0.015], radius: 0.012, length: 0.004, style: gray, axis: 'x' });
    for (let j = 0; j < 4; j++)
      strip(m, [0.092 * s, -0.012 + j * 0.012, -0.02], [0.003, 0.005, 0.045], gray);
    for (let j = 0; j < 3; j++)
      strip(m, [0.035 * s + j * 0.003, -0.073, 0.0439], [0.001, 0.012, 0.001], j === 1 ? accent : ivory);
  }
  m.cube([0, -0.076, -0.111], [0.127, 0.024, 0.1], casing);
  const mesh = m.finish(material);
  mesh.add(emblem('FC / HOLO', 0.063, [0, -0.073, 0.044]));
  return mesh;
}

function rings(m) {
  for (const [outer, inside, depth, z, style] of [
    [0.079, 0.062, 0.194, -0.096, casing],
    [0.083, 0.067, 0.053, -0.166, black],
    [0.084, 0.069, 0.013, -0.187, edge],
    [0.082, 0.067, 0.048, -0.052, gray],
    [0.085, 0.066, 0.041, -0.017, rubber],
    [0.084, 0.065, 0.009, 0.003, casing],
    [0.079, 0.065, 0.006, 0.008, edge],
    [0.077, 0.064, 0.006, 0.01, black],
    [0.072, 0.064, 0.002, 0.013, gray],
    [0.069, 0.063, 0.005, 0.012, inner],
    [0.064, 0.062, 0.003, 0.004, edge],
    [0.063, 0.061, 0.003, 0.002, inner],
  ])
    rim(m, { outer, inner: inside, depth, z, style, bevel: 0.00052 });
  for (let i = 0; i < 88; i++) {
    const a = (i * Math.PI) / 44;
    const x = Math.sin(a),
      y = Math.cos(a);
    strip(m, [0.085 * x, 0.085 * y, -0.017], [0.0029, 0.0027, 0.034], i % 11 === 0 ? gray : casing, [
      0,
      0,
      -a,
    ]);
    if (i % 2 === 0)
      strip(m, [0.081 * x, 0.081 * y, 0.008], [0.0012, 0.0031, 0.001], i === 0 ? accent : gray, [0, 0, -a]);
  }
  for (const side of [-1, 1]) {
    cap(m, {
      point: [side * 0.085, 0.002, -0.112],
      radius: 0.031,
      length: 0.031,
      style: black,
      axis: 'x',
      sides: 32,
    });
    cap(m, {
      point: [side * 0.103, 0.002, -0.112],
      radius: 0.029,
      length: 0.027,
      style: gray,
      axis: 'x',
      sides: 32,
    });
    cap(m, {
      point: [side * 0.118, 0.002, -0.112],
      radius: 0.026,
      length: 0.006,
      style: rubber,
      axis: 'x',
      sides: 32,
    });
  }
  cap(m, { point: [0, 0.084, -0.105], radius: 0.031, length: 0.027, style: rubber, axis: 'y', sides: 32 });
  cap(m, { point: [0, 0.1, -0.105], radius: 0.033, length: 0.016, style: gray, axis: 'y', sides: 32 });
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13;
    strip(m, [0.033 * Math.sin(a), 0.101, -0.105 + 0.033 * Math.cos(a)], [0.0036, 0.014, 0.004], black, [
      0,
      a,
      0,
    ]);
    for (const s of [-1, 1])
      strip(
        m,
        [0.103 * s, 0.002 + 0.029 * Math.sin(a), -0.112 + 0.029 * Math.cos(a)],
        [0.019, 0.004, 0.003],
        rubber,
        [-a, 0, 0],
      );
  }
}

/** 圆形镜组的遮光边缘和分层表面。 */
export function createRound(material) {
  const m = maker();
  foot(m);
  rings(m);
  m.cube([0, -0.085, 0.012], [0.105, 0.021, 0.041], black);
  m.cube([0, -0.088, 0.033], [0.096, 0.015, 0.002], casing);
  for (const s of [-1, 1]) bolt(m, s * 0.039, -0.087, 0.034);
  const mesh = m.finish(material);
  mesh.add(emblem('FC · 03×', 0.063, [0, -0.088, 0.035]));
  return mesh;
}
