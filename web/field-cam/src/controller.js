import { element } from './interface';

const navigation = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'KeyC',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
]);

/** 触屏摇杆，返回释放当前指针的函数。 */
export function bindStick(stick) {
  const control = element('stick'),
    knob = control.querySelector('i');
  let pointer = null;
  function move(e) {
    const b = control.getBoundingClientRect();
    const x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2;
    const d = Math.max(35, Math.hypot(x, y));
    stick.x = x / d;
    stick.y = y / d;
    knob.style.transform = 'translate(' + stick.x * 35 + 'px,' + stick.y * 35 + 'px)';
  }
  function clear() {
    pointer = null;
    stick.x = stick.y = 0;
    knob.style.transform = '';
  }
  control.onpointerdown = (e) => {
    control.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    move(e);
  };
  control.onpointermove = (e) => {
    if (pointer === e.pointerId) move(e);
  };
  control.onlostpointercapture = clear;
  return clear;
}

/** 锁定鼠标、拖动、键盘与触屏共享一套运动状态。 */
export function createController({ canvas, motion, ui, sound }) {
  const { keys, stick, s } = motion;
  const clearStick = bindStick(stick);
  let state = 'ready',
    dialog = '',
    elapsed = 0,
    drag = null,
    hadLock = false,
    keyboardEntry = false;
  const locked = () => document.pointerLockElement === canvas;
  const active = () => state === 'play' || state === 'tour';
  function release() {
    if (locked()) document.exitPointerLock();
    clearStick();
    keys.clear();
    drag = null;
    s.aiming = false;
    s.vx = s.vz = 0;
    element('touchFocus').setAttribute('aria-pressed', false);
  }
  function change(next) {
    state = next;
    if (next !== 'play') release();
    ui.changeState(next);
  }
  function pause() {
    if (active()) change('pause');
  }
  function fallback(error) {
    if (error?.name) console.info('[输入][步骤2] 鼠标锁定不可用，切换拖动模式', error.name, error.message);
    if (state === 'play' && !locked()) ui.tip('按住左键拖动视角，也可使用方向键', 3200);
  }
  function play(lock = true) {
    if (dialog) return;
    change('play');
    keyboardEntry = !lock;
    if (!lock || locked()) return;
    canvas.focus({ preventScroll: true });
    if (!canvas.requestPointerLock) {
      fallback();
      return;
    }
    try {
      canvas.requestPointerLock()?.catch(fallback);
    } catch {
      fallback();
    }
  }
  function reset() {
    release();
    motion.reset();
    elapsed = 0;
  }
  function tour() {
    if (state === 'tour') {
      reset();
      change('ready');
      return;
    }
    reset();
    change('tour');
  }
  function startOver() {
    reset();
    change('ready');
  }
  function show(which) {
    if (state === 'play') pause();
    dialog = which;
    ui.box(which);
  }
  function toggleView(bodyMode = !s.bodyMode) {
    ui.mode(bodyMode);
    if (active()) ui.tip(bodyMode ? '随身视角' : '传统 FPS', 1110);
  }
  function toggleLight() {
    s.torch = !s.torch;
    ui.torch();
    sound.click();
    if (state !== 'play') ui.tip(s.torch ? '手电已开启' : '手电已关闭', 950);
  }
  function toggleAudio() {
    try {
      ui.audio(sound.toggle());
    } catch {
      ui.tip('当前浏览器不支持合成音效');
    }
  }
  const coarse = () => matchMedia('(pointer:coarse)').matches;
  const buttons = {
    start: () => play(!coarse()),
    tour,
    stop: tour,
    take: () => play(!coarse()),
    reset: startOver,
    pause,
    body: () => toggleView(true),
    fps: () => toggleView(false),
    sound: toggleAudio,
    settings: () => show('adjust'),
    full: ui.fullscreen,
    help: () => show('help'),
    close: () => show(''),
    veil: () => show(''),
    touchLight: toggleLight,
    touchFocus: () => {
      s.aiming = !s.aiming;
      element('touchFocus').setAttribute('aria-pressed', s.aiming);
    },
  };
  for (const [id, callback] of Object.entries(buttons))
    element(id).onclick = (e) => {
      e.currentTarget.blur();
      callback();
    };
  document.addEventListener('pointerlockchange', () => {
    const current = locked();
    document.body.classList.toggle('locked', current);
    if (current && state !== 'play') document.exitPointerLock();
    if (!current && hadLock && state === 'play') pause();
    hadLock = current;
  });
  document.addEventListener('pointerlockerror', fallback);
  document.addEventListener('mousemove', (e) => {
    if (state === 'play' && locked()) motion.look(e.movementX, e.movementY);
  });
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (dialog) return;
    const stabilizing = e.button === 2 && state === 'play';
    if (stabilizing) s.aiming = true;
    if (e.button !== 0 && !stabilizing) return;
    if (state !== 'play' || (keyboardEntry && e.pointerType === 'mouse' && !stabilizing))
      play(e.pointerType === 'mouse');
    if (!locked()) {
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    }
  };
  canvas.onpointermove = (e) => {
    if (state !== 'play' || locked() || drag?.id !== e.pointerId) return;
    const rate = e.pointerType === 'touch' ? 2.65 : 1.8;
    motion.look((e.clientX - drag.x) * rate, (e.clientY - drag.y) * rate);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = (event) => {
    if (event.pointerId === drag?.id) drag = null;
  };
  canvas.onpointercancel = () => {
    s.aiming = false;
  };
  window.addEventListener('pointerup', (e) => {
    if (e.button === 2) s.aiming = false;
    if (e.pointerId === drag?.id) drag = null;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) s.aiming = false;
  });
  function keydown(e) {
    if (e.metaKey || e.altKey || e.isComposing) return;
    const code = e.code;
    if (code === 'Escape') {
      if (dialog) show('');
      else if (!locked()) pause();
      return;
    }
    if ((code === 'KeyG' || code === 'KeyX') && !e.ctrlKey && dialog !== 'help') {
      e.preventDefault();
      if (!e.repeat) {
        if (code === 'KeyG') ui.toggleDistortion();
        else ui.toggleReticle();
      }
      return;
    }
    if (dialog) {
      if (code === 'KeyP' && !e.repeat) show('');
      if (code === 'Tab') {
        const list = [
          ...element('panel').querySelectorAll('button:not([disabled]), input:not([disabled])'),
        ].filter((el) => el.offsetParent !== null);
        const index = list.indexOf(document.activeElement);
        list[(index + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
        e.preventDefault();
      }
      return;
    }
    if (e.ctrlKey && code !== 'ControlLeft' && (state !== 'play' || !navigation.has(code))) return;
    if (code === 'Enter' && document.activeElement?.tagName === 'BUTTON') return;
    if (navigation.has(code)) {
      if (!active() && e.repeat) return;
      if (state !== 'play' && !code.startsWith('Shift') && code !== 'ControlLeft') play(false);
      keys.add(code);
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    const actions = {
      KeyV: () => toggleView(),
      KeyM: toggleAudio,
      KeyF: toggleLight,
      KeyT: tour,
      KeyP: () => show('adjust'),
      KeyH: () => {
        if (active()) document.body.classList.toggle('minimal');
      },
      KeyR: () => {
        if (state === 'play') {
          motion.reset();
          elapsed = 0;
          ui.tip('已返回起点');
        } else startOver();
      },
      Enter: () => {
        if (state !== 'play') play(!coarse());
      },
    };
    if (actions[code]) {
      e.preventDefault();
      actions[code]();
    }
  }
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    keys.clear();
    if (state === 'play') pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state === 'play') pause();
      sound.update(s, false);
    }
  });
  function tick(dt) {
    if (active()) elapsed += dt;
    motion.tick(dt, state === 'pause' ? 'ready' : state);
    sound.update(s, active() || !!dialog);
    ui.update(elapsed);
  }
  change('ready');
  return { tick, active };
}
