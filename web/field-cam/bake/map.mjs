import { writeFileSync } from 'node:fs';
import { createWorld } from '../src/world.js';
import { packSurfaces } from '../src/geometry.js';
const { solids, lights, surfaces, obstacles } = createWorld();
const { width, height } = packSurfaces(surfaces);
const patches = surfaces.map(({ center, u, v, n, x, y, w, h, style }) => [
  ...center.toArray(),
  ...u.toArray(),
  ...v.toArray(),
  ...n.toArray(),
  x,
  y,
  w,
  h,
  +(style.type === 3 || style.type === 6),
]);
console.log({
  width,
  height,
  solids: solids.length,
  lights: lights.length,
  surfaces: surfaces.length,
  obstacles: obstacles.length,
});
const head = new Int32Array([width, height, solids.length, lights.length, surfaces.length]);
const data = new Float32Array([...solids.flat(), ...lights.flat(), ...patches.flat()]);
if (!data.every(Number.isFinite)) throw new Error('地图中有无效数字');
writeFileSync('scratch/scene.bin', Buffer.concat([Buffer.from(head.buffer), Buffer.from(data.buffer)]));
