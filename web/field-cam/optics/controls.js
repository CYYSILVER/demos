import { createHud } from './hud';
import { bindInput } from './input';
import { element, setupOptions } from './options';

/** 管理开镜、漫游、游戏和暂停，保持触屏与桌面输入状态一致。 */
export function createControls({ motion, params, sound, canvas, pointer }) {
  const state = motion.s;
  const set = setupOptions(params, state);
  const dialog = element('options');
  const active = () => mode === 'play';
  const blocked = () => dialog.open;
  let mode = 'ready',
    pinned = false,
    held = false,
    timeout,
    clock = 0;
  function tip(text) {
    clearTimeout(timeout);
    const output = element('tip');
    output.textContent = text;
    output.classList.toggle('show', !!text);
    if (text) timeout = setTimeout(() => output.classList.remove('show'), 1500);
  }
  function focus() {
    const raised = pinned || held;
    if (raised && !state.aiming && state.pointer && !state.third) {
      pointer.centerPreview(state);
      input.releasePointer();
    }
    state.aiming = raised;
    document.body.dataset.focus = raised ? 'on' : 'off';
    const label = raised ? '收镜' : '开镜';
    element('preview').querySelector('span').textContent = raised ? label : '开镜预览';
    element('preview').setAttribute('aria-pressed', raised);
    element('quick').querySelector('span').textContent = element('tourFocus').textContent = label;
  }
  function hold(next) {
    if (held === next) return;
    held = next;
    focus();
  }
  function toggleFocus() {
    pinned = !pinned;
    focus();
    sound.click();
  }
  function choose(optic, preview = false) {
    state.optic = optic;
    element('holo').setAttribute('aria-pressed', optic === 1);
    element('triple').setAttribute('aria-pressed', optic === 3);
    if (preview && !active() && mode !== 'tour') pinned = true;
    focus();
    if (preview) sound.click();
  }
  function change(next) {
    mode = next;
    tip('');
    if (!active()) input.clear();
    else input.releasePointer();
    document.body.dataset.state = mode;
    document.body.classList.remove('minimal');
    element('start').querySelector('span').textContent = mode === 'pause' ? '继续探索' : '进入场景';
    document.querySelector('h1').textContent = mode === 'pause' ? 'PAUSED' : 'OPTIC CAM';
    focus();
  }
  function play(lock = true) {
    change('play');
    if (lock) input.capture();
  }
  function pause() {
    if (mode === 'play' || mode === 'tour') change('pause');
    else if (pinned || held) {
      pinned = held = false;
      focus();
    }
  }
  function resetPose() {
    pointer.reset();
    motion.reset();
    state.lastYaw = state.bodyYaw = state.yaw = 0.193;
    state.bodyPitch = state.pitch = 0.061;
    state.torch = false;
    clock = 0;
  }
  function reset() {
    dialog.close();
    resetPose();
    pinned = held = false;
    change('ready');
  }
  function tour() {
    if (mode === 'tour') return reset();
    resetPose();
    change('tour');
  }
  function toggleQuality() {
    set('quality', params.quality === 'detail' ? 'economy' : 'detail');
    tip(params.quality === 'detail' ? '3× 高清 · 局部重绘' : '3× 省电 · 画面采样');
  }
  function toggle(name, label) {
    if (name === 'distortion' && !state.bodyMode) {
      tip('传统视角下已关闭鱼眼');
      return;
    }
    set(name, !params[name]);
    tip(label + (params[name] ? '已开启' : '已关闭'));
  }
  const { changeCamera, changeAngle, show, audio, bind } = createHud({
    state,
    tip,
    sound,
    dialog,
    pause,
    active,
  });
  const actions = {
    hold,
    play,
    pause,
    close: () => dialog.close(),
    KeyF: () => choose(state.optic === 1 ? 3 : 1, true),
    Digit1: () => choose(1, true),
    Digit2: () => choose(3, true),
    Digit3: () => choose(3, true),
    Space: toggleFocus,
    KeyB: toggleQuality,
    KeyI: () => set('profile', !params.profile),
    KeyX: () => toggle('reticle', 'HUD 准心'),
    KeyG: () => toggle('distortion', '鱼眼畸变'),
    KeyV: changeCamera,
    KeyO: changeAngle,
    KeyJ: () => toggle('bodyMode', '镜头惯性'),
    KeyP: () => show(),
    KeyM: audio,
    KeyT: tour,
    KeyR: reset,
    KeyH: () => document.body.classList.toggle('minimal'),
    Enter: () => play(),
  };
  const input = bindInput({
    motion,
    actions,
    canvas,
    active,
    blocked,
    tip,
    preview: () => mode === 'ready',
  });
  bind(actions);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (active()) pause();
    sound.update(state, false);
  });
  function tick(dt) {
    const current = dialog.open ? 'ready' : mode;
    const live = current === 'play' || current === 'tour';
    if (live) clock += dt;
    pointer.advance(state, dt);
    motion.tick(dt, current === 'pause' ? 'ready' : current);
    state.size = params.size / 100;
    state.quality = params.quality;
    state.reticleVisible = params.reticle && !dialog.open && !document.body.classList.contains('minimal');
    // 取消手电版本稳定镜头时的整屏缩放，放大倍率完全由镜片决定。
    state.fov = params.fov + state.run * 4;
    sound.update(state, live || dialog.open);
    const pad = (n) => String(Math.floor(n)).padStart(2, '0');
    const time = [clock / 3600, (clock / 60) % 60, clock % 60].map(pad).join(':');
    if (element('clock').textContent !== time) element('clock').textContent = time;
  }
  state.third = false;
  state.orbit = 0;
  resetPose();
  choose(1);
  change('ready');
  return {
    tick,
    live: () =>
      active() ||
      mode === 'tour' ||
      !!state.pointer ||
      state.aiming ||
      state.focus > 0.01 ||
      params.profile,
  };
}
