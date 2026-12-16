import {
  CircleGeometry,
  CustomBlending,
  LinearFilter,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Matrix3,
  Matrix4,
  OneFactor,
  ZeroFactor,
  ShaderMaterial,
  ShapeGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import coating from './coating.frag';
import glassBody from './glass.frag';
import { outline } from './shapes';

const fragmentShader = coating + '\n' + glassBody;

const vertexShader = `
  varying vec2 lensPoint;
  void main(){
    lensPoint=position.xy/.061;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const zoom = 3;
/** 默认圆窗直径相对画面高度的比例。 */
export const imageDiameter = 0.372;
const middle = new Vector2(0.5, 0.5);

/** 镜片与主画面共享相机和光照。只有可见的高清圆窗需要额外场景遍历。 */
export function createGlass() {
  const uniforms = {
    picture: { value: null },
    imageOrigin: { value: new Vector2() },
    texelScale: { value: new Vector2() },
    centerPx: { value: new Vector2() },
    eye: { value: new Vector2() },
    coatingShift: { value: new Vector2() },
    throughGlass: { value: true },
    light: { value: 1 },
    reveal: { value: 0 },
  };
  const flat = new Mesh(
    new ShapeGeometry(outline(0.145, 0.106, 0.016)),
    new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      defines: { WINDOW: 1 },
      transparent: true,
      depthWrite: false,
    }),
  );
  const lensMaterial = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  const round = new Mesh(new CircleGeometry(0.062, 80), lensMaterial);
  // 轻量路径只标记玻璃覆盖的 alpha，保留原始 RGB 与深度遮挡，不复制帧缓冲。
  const mask = new ShaderMaterial({
    vertexShader,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: ZeroFactor,
  });
  round.renderOrder = -20;
  const projected = new Matrix4(),
    relative = new Matrix4(),
    pixelToLens = new Matrix3();
  flat.renderOrder = 1;
  const cameraDetail = new PerspectiveCamera();
  const target = new WebGLRenderTarget(1, 1, {
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: false,
  });
  const point = new Vector3();
  let side = 0,
    mode = 'off',
    viewport = 0;

  function resize({ frame }) {
    // 投影边界略留余量，开镜动画期间不申请或重建缓冲区。
    viewport = Math.min(frame.height, frame.width * 1.25);
    side = 0;
  }
  function prepare(sizeScale) {
    const size = Math.ceil((viewport * imageDiameter * 1.065 * sizeScale) / 8) * 8;
    if (side === size) return;
    side = size;
    target.setSize(Math.min(side, 1024), Math.min(side, 1024));
  }

  function update({ camera, state, focus, magnified, device, sun }) {
    lightForGlass(state, sun);
    flat.visible = !magnified;
    round.visible = magnified;
    relative.multiplyMatrices(camera.matrixWorldInverse, device.matrixWorld);
    point.setFromMatrixPosition(projected.copy(relative).invert());
    uniforms.eye.value.set(point.x / 0.061, point.y / 0.061);
    uniforms.reveal.value = MathUtils.smoothstep(focus, 0.56, 0.96);
    mode = 'off';
    round.material = lensMaterial;
    uniforms.picture.value = null;
    if (state.third) {
      uniforms.reveal.value = 0;
      return;
    }
    if (!magnified || focus <= 0.56 || uniforms.eye.value.length() > 1.46) return;
    if (state.quality !== 'economy') prepare(state.size || 1);
    mode = state.quality;
    // 用同一投影矩阵转换到主渲染目标像素，不依赖 DOM 坐标或设备像素比。
    point.setFromMatrixPosition(relative).applyMatrix4(camera.projectionMatrix);
    uniforms.centerPx.value.set(0.5 + 0.5 * point.x, 0.5 + 0.5 * point.y);
  }

  function lightForGlass(state, sun) {
    uniforms.coatingShift.value.set(
      0.23 * Math.sin(state.bodyYaw) + state.turn * 0.036,
      0.18 * Math.cos(state.bodyPitch) + 0.17 * state.lean,
    );
    // 镜片图案属于第一人称光学效果，与屏幕上绘制的 HUD 互相独立。
    uniforms.throughGlass.value = !state.third;
    uniforms.light.value = sun;
  }

  function beforeScene({ renderer, camera, scene, frame }) {
    if (mode === 'off') return;
    const center = uniforms.centerPx.value;
    const { width, height } = frame;
    center.x *= width;
    center.y *= height;
    if (mode === 'economy') {
      round.material = mask;
      projected.multiplyMatrices(camera.projectionMatrix, relative);
      // 逆映射恢复镜片平面坐标。侧倾、视口变化和鱼眼畸变下都按镜片形状裁切。
      const e = projected.elements;
      pixelToLens.set(e[0], e[4], e[12], e[1], e[5], e[13], e[3], e[7], e[15]).invert();
      uniforms.texelScale.value.set(1 / (width * zoom), 1 / (height * zoom));
      uniforms.imageOrigin.value.set(center.x / width, center.y / height);
      return;
    }
    if (mode !== 'detail') return;
    cameraDetail.position.copy(camera.position);
    cameraDetail.quaternion.copy(camera.quaternion);
    cameraDetail.fov = camera.fov;
    cameraDetail.zoom = zoom;
    cameraDetail.near = camera.near;
    cameraDetail.far = camera.far;
    // 以玻璃中心为缩放原点。setViewOffset 从左上角计数，片元坐标从左下角计数。
    const left = (center.x - width * 0.5) * zoom + (width - side) * 0.5;
    const top = (height * 0.5 - center.y) * zoom + (height - side) * 0.5;
    cameraDetail.setViewOffset(width, height, left, top, side, side);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, cameraDetail);
    uniforms.picture.value = target.texture;
    uniforms.texelScale.value.setScalar(1 / side);
    uniforms.imageOrigin.value.copy(middle);
  }

  const filter = {
    enabled: () => mode === 'economy',
    uniforms: { ...uniforms, pixelToLens: { value: pixelToLens } },
    shader: coating + '\nuniform mat3 pixelToLens;',
  };
  return { flat, round, resize, update, beforeScene, filter };
}
