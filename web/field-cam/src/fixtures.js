import { finish as f } from './palette.js';

/** 配电箱与外露接线。 */
export function panel(g, [x, y, z], count = 2) {
  for (let i = 0; i < count; i++) {
    const a = x + 0.52 * i;
    g.box([a, y, z], [0.49, 0.86, 0.19], f.dark);
    g.box([a, y, z + 0.103], [0.46, 0.82, 0.022], f.steel(0x89938c));
    g.box([a, y + 0.2, z + 0.118], [0.3, 0.14, 0.018], f.black);
    for (let j = 0; j < 3; j++) {
      g.box(
        [a - 0.085 + 0.086 * j, y + 0.2, z + 0.13],
        [0.035, 0.036, 0.021],
        j === 0 ? f.led : f.signal(0x8af4c8),
      );
      g.box([a, y - 0.245 - 0.04 * j, z + 0.12], [0.28, 0.015, 0.024], f.dark);
    }
    g.box([a + 0.17, y, z + 0.13], [0.022, 0.11, 0.032], f.black);
    g.cylinder([a, y + 0.43, z], [a, 4.96, z], 0.022, f.iron, 7);
    g.cylinder([a, y - 0.43, z], [a, 0.02, z], 0.025, f.dark, 7);
  }
}

/** 带独立肋板与滑轨的卷帘门。 */
export function shutter(g, [x, z], width, shade = f.curtain) {
  const h = 3.38;
  g.box([x, h / 2, z], [width, h, 0.12], shade);
  for (let i = 1; i <= 25; i++) g.box([x, 0.13 * i, z + 0.064], [width, 0.018, 0.03], f.dark);
  for (const side of [-1, 1]) {
    const a = x + side * width * 0.5;
    g.box([a, 1.76, z + 0.095], [0.21, 3.52, 0.25], f.iron);
    g.box([a, 1.76, z + 0.23], [0.1, 3.52, 0.025], f.dark);
    g.box([a, 0.68, z + 0.25], [0.115, 1.36, 0.03], f.stripe);
  }
  g.box([x, 0.09, z + 0.075], [width, 0.18, 0.08], f.black);
  g.box([x, 3.53, z + 0.08], [width + 0.34, 0.28, 0.35], f.iron);
  g.plaque([x, 2.05, z + 0.086], [1.04, 0.38], 'restricted');
}

/** 悬挂荧光灯。 */
export function stripLight(g, [x, y, z], on = true) {
  for (const dx of [-0.68, 0.68]) g.cylinder([x + dx, y, z], [x + dx, 5.59, z], 0.009, f.dark, 5);
  g.box([x, y, z], [1.75, 0.122, 0.32], f.dark);
  g.box([x, y - 0.058, z], [1.69, 0.055, 0.31], f.iron);
  for (const dz of [-0.072, 0.072]) g.box([x, y - 0.1, z + dz], [1.51, 0.036, 0.045], on ? f.tube : f.zinc);
  if (on) {
    g.light([x, y - 0.29, z], [0.64, 0.88, 1], 4.2, 0.24);
    g.glow([x, y - 0.145, z], 0xa9edff, 1.6);
  }
}

/** 墙灯的灯罩、发光面和点光源。 */
export function sconce(g, [x, y, z], red = false) {
  g.box([x, y, z], [0.68, 0.22, 0.24], f.dark);
  g.box([x, y - 0.066, z + 0.096], [0.58, 0.11, 0.135], red ? f.led : f.warm);
  for (let i = -2; i <= 2; i++) g.box([x + i * 0.115, y - 0.064, z + 0.168], [0.008, 0.114, 0.012], f.iron);
  g.light([x, y - 0.28, z + 0.28], red ? [1, 0.045, 0.009] : [1, 0.38, 0.093], red ? 2.4 : 4.8, 0.12);
  g.glow([x, y - 0.105, z + 0.24], red ? 0xff3315 : 0xffb255, 1.7);
}

/** 固定在地面的工业油桶。 */
export function drum(g, [x, z], color) {
  const h = 0.89;
  g.obstacles.push({ x, z, w: 0.29, d: 0.29 });
  g.cylinder([x, 0.015, z], [x, h, z], 0.292, color, 22);
  for (const y of [0.02, 0.28, 0.61, 0.88]) g.cylinder([x, y - 0.017, z], [x, y + 0.017, z], 0.303, f.iron, 22);
  g.cylinder([x, 0.33, z], [x, 0.53, z], 0.293, f.steel(0xb4b399), 22);
  g.cylinder([x + 0.14, 0.89, z], [x + 0.14, 0.92, z], 0.043, f.black, 9);
}

export function crate(g, [x, y, z], size = 1) {
  const width = 1.24 * size,
    height = 1.02 * size;
  const wood = { ...f.steel(0x997b55), type: 8, density: 16 };
  g.box([x, y + height / 2, z], [width, height, width], { ...wood, collision: y < 0.3 });
  for (const side of [-1, 1]) {
    for (const d of [-1, 1]) {
      g.box(
        [x + side * (width / 2 - 0.063), y + height / 2, z + d * (width / 2 + 0.012)],
        [0.105, height, 0.038],
        f.rust,
      );
      g.box(
        [x + side * (width / 2 + 0.012), y + height / 2, z + d * (width / 2 - 0.061)],
        [0.038, height, 0.1],
        f.rust,
      );
    }
    for (let j = 0; j < 4; j++) {
      const r = y + height * (0.035 + j * 0.31);
      g.box([x, r, z + side * (width / 2 + 0.017)], [width, 0.042, 0.036], wood);
      g.box([x + side * (width / 2 + 0.017), r, z], [0.036, 0.042, width], wood);
    }
    g.box([x, y + height / 2, z + side * (width / 2 + 0.04)], [width * 1.1, 0.09, 0.042], f.steel(0x897050), [
      0,
      0,
      0.57 * side,
    ]);
  }
  for (const sign of [-1, 1]) {
    for (const t of [0.12, 0.88]) {
      g.box(
        [x + sign * (width * 0.5 - 0.062), y + height * t, z + width * 0.5 + 0.037],
        [0.04, 0.039, 0.012],
        f.dark,
      );
    }
  }
  g.plaque([x - 0.22 * size, y + height * 0.78, z + width * 0.5 + 0.033], [0.32 * size, 0.172 * size], 'freight');
}

/** 只构建吊索的松弛曲线，碰撞由两端支架负责。 */
export function wire(g, from, to, drop, thick = 0.014) {
  const nodes = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const p = from.map((v, j) => v * (1 - t) + to[j] * t);
    p[1] -= 4 * t * (1 - t) * drop;
    nodes.push(p);
  }
  g.line(nodes, thick, { ...f.black, shadow: false, density: 0 }, 5);
}
