import { Shape, Path, ExtrudeGeometry, CylinderGeometry, BoxGeometry } from 'three';

/** 圆角轮廓用于镜框和可见玻璃，保证二者在侧视时重合。 */
export function outline(width, height, radius, path = new Shape()) {
  const x = width / 2,
    y = height / 2,
    r = Math.min(radius, x, y);
  path.moveTo(x - r, y);
  path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r);
  path.lineTo(-x, -y + r);
  path.quadraticCurveTo(-x, -y, -x + r, -y);
  path.lineTo(x - r, -y);
  path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r);
  path.quadraticCurveTo(x, y, x - r, y);
  return path;
}

/** 仅绘制外壳，内部留空给实际三维玻璃。 */
export function rim(m, { outer, inner, depth, z, style, bevel = 0.001 }) {
  const round = typeof outer === 'number';
  const shape = round ? new Shape() : outline(...outer);
  const opening = new Path();
  if (round) {
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
    opening.absarc(0, 0, inner, 0, Math.PI * 2, true);
  } else outline(...inner, opening);
  shape.holes.push(opening);
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    steps: 1,
    curveSegments: round ? 40 : 6,
  });
  m.part(geometry, [0, 0, z - depth / 2], style);
}

/** 为远端的细条和纹理减小几何开销。 */
export function strip(m, point, size, style, rotation) {
  m.part(new BoxGeometry(...size), point, style, rotation);
}

/** 道具表面的圆柱装饰。 */
export function cap(m, { point, radius, length, style, axis = 'z', sides = 20 }) {
  const rotation = axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'y' ? null : [Math.PI / 2, 0, 0];
  m.part(new CylinderGeometry(radius, radius, length, sides), point, style, rotation);
}
