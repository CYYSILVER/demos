import { bindStick } from '../src/controller';
import { element } from './options';

const movement = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'KeyC',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]);

/** 预览时可以直接拖动，进入场景后才申请鼠标锁定。 */
export function bindInput({ motion, actions, canvas, active, blocked, tip, preview }) {
  const clearStick = bindStick(motion.stick);
  const pointer = { x: 0, y: 0 };
  function releasePointer() {
    motion.s.pointer = null;
    canvas.classList.remove('pointing');
  }
  let drag = null,
    hadLock = false;
  const locked = () => document.pointerLockElement === canvas;
  function clear() {
    releasePointer();
    drag = null;
    motion.keys.clear();
    clearStick();
    motion.s.vx = motion.s.vz = 0;
    actions.hold(false);
    if (locked()) document.exitPointerLock();
  }
  function fallback() {
    if (active() && !locked()) tip('拖动画面转向，也可以使用方向键');
  }
  function capture() {
    releasePointer();
    if (locked() || matchMedia('(pointer:coarse)').matches) return;
    canvas.focus({ preventScroll: true });
    if (!canvas.requestPointerLock) return fallback();
    try {
      canvas.requestPointerLock()?.catch(fallback);
    } catch {
      fallback();
    }
  }
  document.addEventListener('pointerlockchange', () => {
    const current = locked();
    document.body.classList.toggle('locked', current);
    if (current && !active()) document.exitPointerLock();
    if (!current && hadLock && active()) actions.pause();
    hadLock = current;
  });
  document.addEventListener('pointerlockerror', fallback);
  document.addEventListener('mousemove', (event) => {
    if (active() && locked() && !blocked()) motion.look(event.movementX, event.movementY);
  });
  canvas.oncontextmenu = (event) => event.preventDefault();
  canvas.onpointerdown = (event) => {
    if (blocked() || ![0, 2].includes(event.button)) return;
    if (event.button === 2) actions.hold(true);
    releasePointer();
    if (locked()) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  canvas.onpointerleave = releasePointer;
  canvas.onpointermove = (event) => {
    if (blocked() || locked()) return;
    if (!drag) {
      if (event.pointerType !== 'mouse' || !preview() || motion.s.aiming || motion.s.third) return;
      // 未锁定鼠标时直接读取预览画布坐标。拖动和指针锁定仍使用相对位移。
      pointer.x = (2 * event.clientX) / canvas.clientWidth - 1;
      pointer.y = 1 - (2 * event.clientY) / canvas.clientHeight;
      motion.s.pointer = pointer;
      canvas.classList.add('pointing');
      return;
    }
    if (drag.id !== event.pointerId) return;
    const ratio = event.pointerType === 'touch' ? 2.55 : 1.5;
    motion.look((event.clientX - drag.x) * ratio, (event.clientY - drag.y) * ratio);
    drag.x = event.clientX;
    drag.y = event.clientY;
  };
  canvas.onlostpointercapture = (event) => {
    if (event.pointerId === drag?.id) drag = null;
  };
  canvas.onpointercancel = () => {
    drag = null;
    actions.hold(false);
  };
  window.addEventListener('pointerup', (event) => {
    if (event.button === 2) actions.hold(false);
    if (event.pointerId === drag?.id) drag = null;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 2) actions.hold(false);
  });
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.altKey || event.isComposing) return;
    const code = event.code;
    if (event.ctrlKey && code !== 'ControlLeft' && !movement.has(code)) return;
    if (blocked()) {
      if (code === 'KeyP' && !event.repeat) actions.close();
      return;
    }
    if (code === 'Escape') {
      if (!locked()) actions.pause();
      return;
    }
    if ((code === 'Enter' || code === 'Space') && document.activeElement?.tagName === 'BUTTON') return;
    if (movement.has(code)) {
      if (!active() && event.repeat) return;
      if (!active() && !code.startsWith('Shift') && code !== 'ControlLeft') actions.play(false);
      event.preventDefault();
      motion.keys.add(code);
      return;
    }
    const action = actions[code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  });
  window.addEventListener('keyup', (event) => motion.keys.delete(event.code));
  window.addEventListener('blur', () => {
    clear();
    if (active()) actions.pause();
  });
  return { clear, capture, releasePointer };
}
