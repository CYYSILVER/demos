import { Vector3, Euler } from 'three';

const axis = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const cross = (a, b) => new Vector3().crossVectors(a, b).normalize();
const scale = (v, s) => v.clone().multiplyScalar(s);
const basis = (rotation) => axis.map((v) => v.clone().applyEuler(new Euler(...rotation)));
const texelSize = 20;

/** 同一套表面定义供离线光照和 WebGL 三角形使用。 */
export function geometry() {
  const surfaces = [],
    solids = [],
    obstacles = [],
    lights = [],
    flares = [];
  function surface(center, u, v, style) {
    const n = cross(u, v);
    const density = style.density ?? texelSize;
    const w = Math.max(1, Math.ceil(u.length() * density - 1e-5));
    const h = Math.max(1, Math.ceil(v.length() * density - 1e-5));
    surfaces.push({ center, u, v, n, w, h, style });
  }
  function box(position, size, style, rotation = [0, 0, 0]) {
    const point = new Vector3(...position),
      vectors = basis(rotation);
    if (style.collision) obstacles.push({ x: point.x, z: point.z, w: size[0] / 2, d: size[2] / 2 });
    if (style.shadow !== false && Math.max(...size) > 0.085)
      solids.push([...position, ...size, ...vectors.flatMap((v) => v.toArray())]);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      for (const sign of [-1, 1]) {
        if (style.face && style.face !== sign * (i + 1)) continue;
        const c = point.clone().addScaledVector(vectors[i], (sign * size[i]) / 2);
        let u = scale(vectors[j], size[j]),
          v = scale(vectors[k], size[k]);
        if (i === 0) [u, v] = [v.negate(), u];
        if (i === 1) [u, v] = [v, u.negate()];
        surface(c, u.multiplyScalar(sign), v, style);
      }
    }
  }
  function cylinder(from, to, radius, style, sides = 12) {
    const start = new Vector3(...from),
      end = new Vector3(...to);
    const middle = start.clone().lerp(end, 0.5);
    const dir = end.sub(start),
      length = dir.length(),
      b = dir.clone().normalize();
    const a = cross(b, Math.abs(b.y) > 0.94 ? axis[2] : axis[1]),
      c = cross(a, b);
    const halfAngle = Math.PI / sides,
      width = 2 * radius * Math.sin(halfAngle);
    if (style.shadow !== false && radius > 0.036 && length > 0.09) {
      solids.push([
        ...middle.toArray(),
        radius * 1.39,
        length,
        radius * 1.39,
        ...a.toArray(),
        ...b.toArray(),
        ...c.toArray(),
      ]);
    }
    const sideStyle = { ...style, density: style.density ?? 9 };
    for (let i = 0; i < sides; i++) {
      const theta = 2 * i * halfAngle;
      const offset = scale(c, Math.cos(theta)).addScaledVector(a, Math.sin(theta));
      const u = cross(b, offset).multiplyScalar(width);
      surface(middle.clone().addScaledVector(offset, radius * Math.cos(halfAngle)), u, dir, sideStyle);
    }
    if (style.open) return;
    for (const sign of [-1, 1]) {
      const cap = middle.clone().addScaledVector(dir, sign * 0.5);
      surface(cap, scale(a, 2 * radius), scale(c, -sign * 2 * radius), { ...sideStyle, disc: true, density: 8 });
    }
  }
  function line(points, radius, style, sides = 8) {
    for (let i = 1; i < points.length; i++)
      cylinder(points[i - 1], points[i], radius, { ...style, open: true }, sides);
  }
  function plaque(position, size, label, rotation = 0, style = {}) {
    const [w, h] = size;
    const u = new Vector3(Math.cos(rotation) * w, 0, -Math.sin(rotation) * w);
    surface(new Vector3(...position), u, new Vector3(0, h, 0), {
      color: 0xffffff,
      type: 5,
      label,
      density: 12,
      ...style,
    });
  }
  function light(position, color, power, spread = 0.18) {
    lights.push([...position, ...color.map((a) => a * power), spread]);
  }
  function glow(position, color, size) {
    flares.push({ position, color, size });
  }
  return { box, cylinder, line, plaque, light, glow, surfaces, solids, obstacles, lights, flares };
}

/** 纹素各留一个像素的环边，防止双线性采样跨越光照块。 */
export function packSurfaces(surfaces) {
  const width = 2048;
  let x = 0,
    y = 0,
    row = 0;
  for (const s of [...surfaces].sort((a, b) => b.h - a.h)) {
    if (x + s.w + 2 > width) {
      x = 0;
      y += row;
      row = 0;
    }
    s.x = x + 1;
    s.y = y + 1;
    x += s.w + 2;
    row = Math.max(row, s.h + 2);
  }
  return { width, height: Math.ceil((y + row) / 16) * 16 };
}
