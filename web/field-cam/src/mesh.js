import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  TextureLoader,
  RepeatWrapping,
  LinearFilter,
} from 'three';
import { labelUV } from './labels';
import concrete from '../assets/concrete.jpg';
import concreteNormal from '../assets/concrete-normal.jpg';
import floor from '../assets/floor.jpg';
import floorNormal from '../assets/floor-normal.jpg';
import wall from '../assets/wall.jpg';
import wood from '../assets/wood.jpg';
import metal from '../assets/metal.jpg';
import irradiance from '../assets/atlas.webp';

/** 所有贴图均由构建工具内联，以兼容 file:// 离线打开。 */
export async function loadTextures() {
  const loader = new TextureLoader();
  const uniforms = {};
  await Promise.all(
    Object.entries({ concrete, concreteNormal, floorMap: floor, floorNormal, wall, metal, wood, irradiance }).map(
      async ([key, src]) => {
        const texture = await loader.loadAsync(src);
        if (key === 'irradiance') {
          texture.flipY = false;
          texture.generateMipmaps = false;
          texture.minFilter = LinearFilter;
        } else {
          texture.wrapS = texture.wrapT = RepeatWrapping;
          texture.anisotropy = 4;
        }
        uniforms[key] = { value: texture };
      },
    ),
  );
  return uniforms;
}

/** 将静态场景批处理，地面拆开以便反射时排除。 */
export function buildMesh(surfaces, { width, height }) {
  const buffers = { position: [], normal: [], uv: [], chart: [], info: [], tint: [] };
  const indices = [];
  const point = new Vector3();
  for (const s of surfaces) {
    const { center, u, v, n, style } = s;
    const { color, type } = style;
    const i = buffers.position.length / 3;
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      point
        .copy(center)
        .addScaledVector(u, x - 0.5)
        .addScaledVector(v, y - 0.5);
      buffers.position.push(point.x, point.y, point.z);
      buffers.normal.push(n.x, n.y, n.z);
      buffers.tint.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255);
      buffers.uv.push(...(style.label ? labelUV(style.label, x, y) : [x, y]));
      buffers.chart.push((s.x + s.w * x) / width, (s.y + s.h * y) / height);
      buffers.info.push(type, +!!style.disc, style.label === 'exit' ? 1 : 0);
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const mesh = new BufferGeometry();
  for (const [name, data] of Object.entries(buffers))
    mesh.setAttribute(name, new Float32BufferAttribute(data, name === 'uv' || name === 'chart' ? 2 : 3));
  mesh.setIndex(indices);
  return mesh;
}
