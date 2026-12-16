import {
  WebGLRenderer,
  WebGLRenderTarget,
  PerspectiveCamera,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Mesh,
  PlaneGeometry,
  LinearMipMapLinearFilter,
  Vector2,
  Vector3,
  Matrix4,
  DepthTexture,
  MeshBasicMaterial,
  AdditiveBlending,
  Sprite,
  SpriteMaterial,
  CanvasTexture,
  Points,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  MathUtils,
  DoubleSide,
} from 'three';
import { loadTextures, buildMesh } from './mesh';
import { createSigns } from './labels';
import { packSurfaces } from './geometry';
import { handRig } from './hand';
import vertexShader from './station.vert';
import fragmentShader from './station.frag';
import lensShader from './lens.frag';
import lensVertex from './lens.vert';

function addFlares(scene, flares) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [
    [0, 0.8],
    [0.075, 0.34],
    [0.19, 0.14],
    [0.4, 0.054],
    [0.69, 0.016],
    [1, 0],
  ])
    g.addColorStop(r, 'rgba(255,255,255,' + a + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const map = new CanvasTexture(canvas);
  for (const { position, color, size } of flares) {
    const sprite = new Sprite(
      new SpriteMaterial({
        map,
        color,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        opacity: 0.64,
      }),
    );
    sprite.position.set(...position);
    sprite.scale.set(size, size * 0.82, 1);
    scene.add(sprite);
  }
}

function addParticles(scene, time) {
  const geo = new BufferGeometry(),
    positions = [];
  for (let i = 0; i < 2500; i++)
    positions.push(Math.random() * 15 - 7.5, Math.random() * 5.25, Math.random() * 29 - 14.5);
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  const material = new ShaderMaterial({
    uniforms: { time },
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: `uniform float time;varying float alpha;
    void main(){
      vec3 p=position+vec3(.08*cos(time*.53+position.z),.13*sin(time*.64+position.x),.06*sin(time+position.x));
      vec4 q=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*q;
      gl_PointSize=clamp(6./-q.z,1.,3.);
      alpha=.19*clamp(1.+q.z/9.,0.,1.)*(1.-smoothstep(-4.,4.,p.x));
    }`,
    fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(vec3(.83,.94,1.),alpha*(1.-smoothstep(.06,.5,distance(vec2(.5),gl_PointCoord))));}`,
  });
  scene.add(new Points(geo, material));
}

function postPass({ frame, uniforms, viewCamera, filter, hudDirection }) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const material = new ShaderMaterial({
    uniforms: {
      frame: { value: frame.texture },
      grainTime: { value: 0 },
      depthMap: uniforms.depthMap,
      lightToCamera: { value: new Matrix4() },
      hudPoint: { value: new Vector2() },
      hudFocus: { value: 0 },
      hudSize: { value: 1 },
      reticleVisible: { value: false },
      pixelRatio: { value: 1 },
      warp: { value: 0 },
      finishLevel: { value: 0 },
      resolution: { value: new Vector2() },
      exposure: { value: 1.03 },
    },
    defines: filter ? { VIEW_MODEL: 1 } : {},
    vertexShader: lensVertex,
    fragmentShader: lensShader,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  const viewDirection = new Vector3();
  scene.add(quad);
  const sampled =
    filter &&
    new ShaderMaterial({
      defines: { SAMPLE_GLASS: 1, VIEW_MODEL: 1 },
      uniforms: { ...material.uniforms, ...filter.uniforms },
      vertexShader: lensVertex,
      fragmentShader: filter.shader + '\n' + lensShader,
      depthTest: false,
      depthWrite: false,
    });
  function draw(renderer, s, dt) {
    quad.material = filter?.enabled() ? sampled : material;
    const u = material.uniforms;
    u.resolution.value.set(frame.width, frame.height);
    u.warp.value = s.warp;
    u.reticleVisible.value = !!s.reticleVisible;
    if (s.reticleVisible && hudDirection) {
      // 屏幕准心在最后一步绘制，独立于场景、镜片和是否启用局部重绘。
      viewDirection.copy(hudDirection).transformDirection(viewCamera.matrixWorldInverse);
      if (viewDirection.z < -0.001) {
        viewDirection.applyMatrix4(viewCamera.projectionMatrix);
        u.hudPoint.value.set(viewDirection.x, viewDirection.y);
        u.hudFocus.value = s.third ? 0 : s.focus;
        u.hudSize.value = s.size || 1;
      } else {
        u.reticleVisible.value = false;
      }
    }
    if (u.reticleVisible.value) {
      u.pixelRatio.value = frame.width / Math.max(1, renderer.domElement.clientWidth);
    }
    if (s.reticleVisible && !hudDirection) {
      u.lightToCamera.value
        .copy(uniforms.lightSpace.value)
        .invert()
        .premultiply(viewCamera.matrixWorldInverse)
        .premultiply(viewCamera.projectionMatrix);
    }
    u.finishLevel.value = s.finish;
    u.grainTime.value = Math.floor(s.time * 24) % 101;
    const west = Math.max(-Math.sin(s.bodyYaw), 0) * Math.max(0, 1 - (s.p.x + 8) / 11);
    const ev = 1.07 - 0.24 * west + 0.08 * Math.max(0, Math.sin(s.bodyYaw));
    u.exposure.value = MathUtils.damp(u.exposure.value, ev, 3.1, dt);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  return draw;
}
const mipOptions = { minFilter: LinearMipMapLinearFilter, generateMipmaps: true };

/** 两个入口使用同一场景与反射，随身道具只负责自己额外需要的绘制。 */
export async function createRenderer(canvas, world, createDevice = handRig) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.autoClear = false;
  renderer.setClearColor(0x10191e);
  const camera = new PerspectiveCamera(80, 1, 0.025, 64);
  const mirrored = new PerspectiveCamera();
  const spotlight = new PerspectiveCamera(91, 1, 0.09, 44);
  // 奇数宽度让中间的深度像素正对光轴。
  const shadow = new WebGLRenderTarget(769, 769);
  shadow.depthTexture = new DepthTexture(shadow.width, shadow.height);
  const frame = new WebGLRenderTarget(2, 2, mipOptions);
  const mirror = new WebGLRenderTarget(2, 2, mipOptions);
  const scene = new Scene(),
    shadows = new Scene();
  const atlas = packSurfaces(world.surfaces);
  const maps = await loadTextures();
  const uniforms = {
    ...maps,
    signs: { value: createSigns() },
    reflection: { value: null },
    reflected: { value: new Matrix4() },
    mirrorView: { value: 0 },
    torchPosition: { value: new Vector3() },
    torchDirection: { value: new Vector3() },
    lightSpace: { value: new Matrix4() },
    torchPower: { value: 1 },
    depthMap: { value: shadow.depthTexture },
    time: { value: 0 },
    focus: { value: 0 },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  const solids = buildMesh(
    world.surfaces.filter((s) => s.style.type !== 2),
    atlas,
  );
  const floor = new Mesh(
    buildMesh(
      world.surfaces.filter((s) => s.style.type === 2),
      atlas,
    ),
    material,
  );
  const structure = new Mesh(solids, material);
  scene.add(structure, floor);
  const depthMaterial = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });
  shadows.add(new Mesh(solids, depthMaterial), new Mesh(floor.geometry, depthMaterial));
  addFlares(scene, world.flares);
  addParticles(scene, uniforms.time);
  const hand = createDevice(uniforms, world);
  const context = { renderer, camera, scene, frame };
  if (hand.unlit) {
    uniforms.torchPower.value = 0;
    material.defines.AMBIENT_ONLY = 1;
  }
  const post = postPass({
    frame,
    uniforms,
    viewCamera: camera,
    filter: hand.filter,
    hudDirection: hand.hudDirection,
  });
  const forward = new Vector3(),
    target = new Vector3();
  function resize(scale = 1) {
    const width = Math.max(1, canvas.clientWidth),
      height = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(2400000 / (width * height))) * scale;
    const w = Math.max(2, Math.round(width * ratio)),
      h = Math.max(2, Math.round(height * ratio));
    renderer.setSize(w, h, false);
    frame.setSize(w, h);
    mirror.setSize(Math.max(1, Math.floor(w * 0.39)), Math.max(1, Math.floor(h * 0.39)));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    hand.resize?.(context);
  }
  resize();
  function drawShadow() {
    spotlight.position.copy(uniforms.torchPosition.value);
    spotlight.lookAt(target.copy(spotlight.position).add(uniforms.torchDirection.value));
    spotlight.updateMatrixWorld();
    uniforms.lightSpace.value.multiplyMatrices(spotlight.projectionMatrix, spotlight.matrixWorldInverse);
    renderer.setRenderTarget(shadow);
    renderer.clear();
    renderer.render(shadows, spotlight);
  }
  function drawMirror() {
    mirrored.copy(camera);
    mirrored.position.y *= -1;
    forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y *= -1;
    mirrored.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    mirrored.up.y *= -1;
    mirrored.lookAt(target.copy(mirrored.position).add(forward));
    mirrored.updateMatrixWorld();
    uniforms.reflected.value.multiplyMatrices(mirrored.projectionMatrix, mirrored.matrixWorldInverse);
    renderer.setRenderTarget(mirror);
    renderer.clear();
    floor.visible = false;
    uniforms.mirrorView.value = 1;
    uniforms.reflection.value = null;
    renderer.render(scene, mirrored);
    floor.visible = true;
    uniforms.mirrorView.value = 0;
    uniforms.reflection.value = mirror.texture;
  }
  function draw(s, dt) {
    camera.fov = s.fov;
    if (hand.pose) hand.pose(s, camera, dt);
    else {
      camera.rotation.copy(s.orientation);
      camera.position.copy(s.camera);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    uniforms.time.value = s.time;
    if (!hand.unlit)
      uniforms.torchPower.value = MathUtils.damp(uniforms.torchPower.value, +s.torch, 46, dt);
    uniforms.focus.value = s.focus;
    hand.update(s, camera);
    if (uniforms.torchPower.value > 0.001) drawShadow();
    drawMirror();
    hand.beforeScene?.(context);
    renderer.setRenderTarget(frame);
    renderer.clear();
    // 场景与前景在同一目标上绘制。只在合成结束时生成一次辉光后处理需要的 mipmap。
    frame.texture.generateMipmaps = false;
    renderer.render(scene, camera);
    frame.texture.generateMipmaps = true;
    if (!hand.pose) renderer.clearDepth();
    renderer.render(hand.scene, camera);
    post(renderer, s, dt);
  }
  return { resize, draw };
}
