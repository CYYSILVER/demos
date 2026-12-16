import {
  Scene,
  Vector3,
  CylinderGeometry,
  SphereGeometry,
  Mesh,
  ShaderMaterial,
  Color,
  SRGBColorSpace,
  MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Float32BufferAttribute } from 'three';

import { createLegs } from './legs';

const vertexShader = `
attribute vec3 tint;
attribute float textile;
varying vec3 N,P,C,L;
varying float fabric;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  P=p.xyz; N=mat3(modelMatrix)*normal;
  C=tint; L=position; fabric=textile;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragmentShader = `
varying vec3 N,P,C,L;
varying float fabric;
uniform sampler2D metal;
uniform float power;
void main(){
  vec3 n=normalize(N), v=normalize(cameraPosition-P);
  vec3 l=normalize(vec3(-1.,.67,-.25));
  vec2 uv=(L.xz+vec2(L.y*.47,L.y)) * 4.;
  vec3 rough=texture2D(metal,uv).rgb;
  float weave=sin((uv.y+uv.x)*880.)*cos((uv.y-uv.x)*617.);
  float key=max(0.,dot(n,l));
  float edge=pow(1.-max(0.,dot(n,v)),3.);
  float fabricWeight=step(.5,fabric);
  float glint=pow(max(0.,dot(n,normalize(v+l))),mix(65.,8.,fabricWeight));
  vec3 light=vec3(.34,.38,.4)+vec3(.61,.81,1.08)*key+vec3(.22,.094,.03)*max(0.,n.x);
  vec3 color=C*light*(.45+.82*rough.g+.107*weave*fabricWeight);
  color+=vec3(.64,.8,1.)*(glint*mix(.28,.044,fabricWeight)+edge*(.09+.18*key));
  if(fabric>1.5)color=C*(.3+.84*power);
  gl_FragColor=vec4(color,1.);
}`;

/** 把同一材质的道具部件合并为一次绘制。 */
export function maker() {
  const parts = [];
  function part(geometry, point, style, rot) {
    if (rot) geometry.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
    geometry.translate(...point);
    const [hex, kind = 0] = style;
    const shade = new Color().setHex(hex, SRGBColorSpace).convertLinearToSRGB();
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) shade.toArray(colors, i * 3);
    g.setAttribute('tint', new Float32BufferAttribute(colors, 3));
    g.setAttribute('textile', new Float32BufferAttribute(new Float32Array(count).fill(kind), 1));
    parts.push(g);
  }
  const tube = (z, r, length, shade, end = r, facets = 36) =>
    part(new CylinderGeometry(end, r, length, facets), [0, 0, z], shade, [Math.PI / 2, 0, 0]);
  const cube = (point, size, shade, rot) =>
    part(new RoundedBoxGeometry(...size, 1, Math.min(0.006, ...size) * 0.32), point, shade, rot);
  function oval(point, size, shade, rot) {
    const geo = new SphereGeometry(1, 18, 12);
    geo.scale(...size);
    part(geo, point, shade, rot);
  }
  return { cube, oval, tube, part, finish: (material) => new Mesh(mergeGeometries(parts), material) };
}
const rubber = [0x222729, 1],
  pad = [0x373c3b, 1],
  glove = [0x45453a, 1],
  metal = [0x24282a],
  edge = [0x52585a];
const orange = [0xe97921],
  coat = [0x4d564a, 1];

function flashlight(m) {
  m.tube(0, 0.041, 0.272, metal);
  m.tube(-0.123, 0.065, 0.048, edge, 0.045);
  m.tube(-0.176, 0.065, 0.064, metal);
  for (let i = 0; i < 5; i++) m.tube(-0.178 + 0.011 * i, 0.066, 0.0045, edge);
  m.tube(-0.202, 0.068, 0.017, orange);
  m.tube(-0.218, 0.07, 0.016, rubber);
  m.tube(-0.227, 0.062, 0.002, [0xedebd6, 2]);
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12;
    const x = Math.sin(angle),
      y = Math.cos(angle);
    m.cube([0.043 * x, 0.043 * y, 0.024], [0.005, 0.007, 0.165], rubber, [0, 0, -angle]);
  }
  m.tube(0.116, 0.048, 0.038, metal);
  m.tube(0.133, 0.0485, 0.007, orange);
  m.tube(0.142, 0.049, 0.012, edge);
  m.tube(0.15, 0.042, 0.008, metal);
  m.tube(0.155, 0.036, 0.004, rubber);
  m.tube(0.158, 0.027, 0.005, pad);
  for (let i = -1; i <= 1; i++)
    m.cube([i * 0.012, 0.002, 0.161], [0.008, 0.015, 0.002], i > 0 ? [0x343a34] : [0x93ffcf, 2]);
  m.cube([0, 0.044, -0.067], [0.04, 0.021, 0.052], metal);
  m.cube([0, 0.056, -0.067], [0.027, 0.006, 0.033], orange);
}
function fingers(m) {
  m.oval([0.043, -0.031, 0.026], [0.062, 0.068, 0.106], glove, [0, -0.18, 0]);
  for (let i = 0; i < 4; i++) {
    const z = -0.05 + i * 0.04;
    const y = -0.025 - i * 0.002;
    m.oval([-0.003, y - 0.029, z], [0.063, 0.026, 0.025], rubber, [0, 0, 0.1]);
    m.oval([-0.044, y + 0.002, z], [0.021, 0.044, 0.023], pad, [0, 0, 0.33]);
    m.oval([-0.04, y + 0.029, z - 0.003], [0.019, 0.024, 0.019], rubber, [0, 0, -0.57]);
    m.oval([-0.059, y + 0.002, z], [0.008, 0.021, 0.016], rubber, [0, 0, 0.33]);
  }
  m.oval([0.045, 0.014, 0.012], [0.039, 0.047, 0.078], glove, [-0.58, -0.1, 0]);
  m.oval([0.023, 0.045, -0.011], [0.034, 0.025, 0.06], pad, [0.07, 0.33, 0.13]);
  m.oval([0.018, 0.046, -0.05], [0.029, 0.025, 0.033], rubber, [-0.18, 0.13, 0]);
  m.oval([0.023, 0.064, -0.018], [0.021, 0.007, 0.032], glove, [0.08, 0.31, 0.12]);
  for (let j = 0; j < 4; j++)
    m.oval([0.021 + 0.003 * j, 0.066, -0.019 + 0.009 * j], [0.022, 0.003, 0.002], rubber, [0, 0.35, 0]);
}
function sleeve(m) {
  m.oval([0.086, -0.077, 0.117], [0.077, 0.07, 0.125], glove, [0.51, 0.37, 0.13]);
  m.oval([0.129, -0.124, 0.19], [0.091, 0.088, 0.076], rubber, [0.62, 0.39, 0]);
  m.oval([0.14, -0.136, 0.209], [0.096, 0.091, 0.059], pad, [0.62, 0.39, 0]);
  m.oval([0.2, -0.251, 0.344], [0.128, 0.136, 0.235], coat, [0.72, 0.31, 0]);
  for (let i = 0; i < 4; i++)
    m.oval(
      [0.15 + i * 0.017, -0.161 - i * 0.026, 0.24 + i * 0.033],
      [0.112 + i * 0.006, 0.115 + i * 0.006, 0.057],
      i === 0 ? rubber : coat,
      [0.68 + i * 0.08, 0.38, 0.045],
    );
  m.cube([0.13, -0.058, 0.236], [0.074, 0.023, 0.039], rubber, [0.52, 0.3, 0]);
  m.cube([0.13, -0.045, 0.242], [0.042, 0.004, 0.022], orange, [0.52, 0.3, 0]);
}

/** 手电与手套共享局部坐标，光源沿设备轴投向场景。 */
export function handRig(uniforms) {
  const scene = new Scene();
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { metal: uniforms.metal, power: uniforms.torchPower },
  });
  const m = maker();
  flashlight(m);
  fingers(m);
  sleeve(m);
  const hand = m.finish(material);
  scene.add(hand);
  const legs = createLegs(scene, maker, material);
  const aim = new Vector3(),
    target = new Vector3(),
    local = new Vector3(),
    relative = new Vector3();
  function update(s, camera) {
    legs(s);
    const f = s.focus;
    aim.set(0, 0, -1).applyEuler(s.aim);
    target.copy(camera.position).addScaledVector(aim, 4.5);
    const reach = MathUtils.clamp(camera.aspect / 0.99, 0.56, 1);
    const angle = Math.tan(MathUtils.degToRad(s.fov) * 0.5);
    const down = MathUtils.smoothstep(-s.bodyPitch, 0.81, 1.34) * s.blend;
    local.set(
      (0.28 - 0.14 * f + 0.025 * down) * reach + s.handSway + Math.sin(s.freeX) * 0.265,
      ((-0.209 + 0.096 * f + 0.061 * down) * angle) / 0.88 + s.handBob + 0.23 * Math.sin(s.freeY) - 0.058 * s.run,
      -0.48 - 0.03 * f,
    );
    hand.position.copy(local).applyQuaternion(camera.quaternion).add(camera.position);
    hand.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    hand.lookAt(relative.copy(hand.position).multiplyScalar(2).sub(target));
    hand.rotateZ(0.12 + s.strafe * 0.15 - s.turn * 0.035);
    const dir = uniforms.torchDirection.value;
    uniforms.torchPosition.value
      .copy(camera.position)
      .addScaledVector(relative.subVectors(hand.position, camera.position), 0.27);
    // 发射点收近身体以防靠墙时穿模，保留手部实际指向。
    dir.subVectors(target, uniforms.torchPosition.value).normalize();
  }
  return { scene, update };
}
