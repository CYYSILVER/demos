import { createWorld } from './world';
import { createRenderer } from './renderer';
import { createMotion, defaults } from './motion';
import { createController } from './controller';
import { createInterface, element } from './interface';
import { createSound } from './sound';

async function run() {
  const world = createWorld();
  const params = { ...defaults };
  const motion = createMotion(world.obstacles, params);
  const canvas = element('viewport');
  const renderer = await createRenderer(canvas, world);
  const sound = createSound(params);
  const ui = createInterface(params, motion.s);
  const controller = createController({ canvas, motion, sound, ui });
  let previous = 0,
    count = 0,
    sampleStart = 0;
  function measure(time) {
    if (!sampleStart) sampleStart = time;
    count++;
    if (time - sampleStart < 1000) return;
    const fps = Math.round((1000 * count) / (time - sampleStart));
    element('framerate').textContent = fps + ' FPS';
    count = 0;
    sampleStart = time;
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden || t - previous < (controller.active() ? 6.4 : 39)) return;
    const dt = Math.max(0.001, Math.min(0.052, (t - previous) / 1000));
    previous = t;
    measure(t);
    controller.tick(dt);
    renderer.draw(motion.s, dt);
  }
  window.addEventListener('resize', () => renderer.resize());
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.body.dataset.state = 'boot';
    element('message').textContent = '图形设备暂时不可用，等待浏览器恢复…';
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  requestAnimationFrame(frame);
}
run().catch((error) => {
  document.body.dataset.state = 'boot';
  element('message').textContent = '无法初始化 3D 场景，请在支持 WebGL 2 的浏览器中开启硬件加速。';
  console.error('[场景][步骤1] 初始化失败', error);
});
