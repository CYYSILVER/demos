import { createWorld } from '../src/world';
import { createMotion } from '../src/motion';
import { createRenderer } from '../src/renderer';
import { createSound } from '../src/sound';
import { createOpticRig } from './rig';
import { createPointer } from './pointer';
import { createControls } from './controls';
import { baseline, element } from './options';

async function run() {
  const canvas = element('viewport');
  const params = { ...baseline };
  const world = createWorld();
  const motion = createMotion(world.obstacles, params);
  const pointer = createPointer();
  const output = await createRenderer(canvas, world, (uniforms, scene) =>
    createOpticRig(uniforms, scene, pointer),
  );
  const sound = createSound(params);
  const controls = createControls({ canvas, motion, params, sound, pointer });
  let previous = 0,
    start = 0,
    count = 0;
  function measure(time) {
    if (!params.profile) {
      count = start = 0;
      return;
    }
    if (!start) start = time;
    const elapsed = time - start;
    count++;
    if (elapsed < 650) return;
    element('fps').textContent = Math.round(((count - 1) * 1000) / elapsed) + ' FPS';
    const s = motion.s;
    const name = s.third
      ? '第三人称'
      : s.focus < 0.56
      ? '主画面'
      : s.optic === 1
      ? '1× 全息'
      : s.quality === 'detail'
      ? '3× 局部重绘'
      : '3× 画面采样';
    element('path').textContent = name + ' · ' + canvas.width + '×' + canvas.height;
    count = 1;
    start = time;
  }
  function draw(time) {
    requestAnimationFrame(draw);
    if (document.hidden || time - previous < (controls.live() ? 5.8 : 30)) return;
    const dt = Math.max(0.001, Math.min(0.05, (time - previous) / 1000));
    previous = time;
    controls.tick(dt);
    output.draw(motion.s, dt);
    measure(time);
  }
  window.addEventListener('resize', () => output.resize());
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    document.body.dataset.state = 'boot';
    element('message').textContent = '图形设备暂时不可用，等待浏览器恢复…';
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  requestAnimationFrame(draw);
}

run().catch((error) => {
  document.body.dataset.state = 'boot';
  element('message').textContent = '请在支持 WebGL 2 的浏览器中开启硬件加速。';
  console.error('[场景][步骤1] 初始化失败', error);
});
