import { element } from './options';

function setIcon(name, icon, label) {
  const button = element(name);
  button.setAttribute('aria-label', label);
  button.querySelector('use').setAttribute('href', '#i-' + icon);
}

/** 绑定预览和漫游的屏幕控件，与键盘共享同一套操作。 */
export function createHud({ state, tip, sound, dialog, pause, active }) {
  function changeCamera() {
    state.third = !state.third;
    document.body.dataset.camera = state.third ? 'follow' : 'eye';
    element('camera').querySelector('span').textContent = state.third ? '第三人称' : '第一人称';
    element('camera').setAttribute('aria-pressed', state.third);
    element('orbit').hidden = !state.third;
    if (state.third)
      tip(matchMedia('(pointer:coarse)').matches ? '点方向按钮环绕观察' : '第三人称 · 按 O 切换观察角度');
    else tip('第一人称 · 向下看身体和双腿');
  }
  function changeAngle() {
    if (!state.third) changeCamera();
    state.orbit = (state.orbit + 1) % 4;
    const direction = ['后方', '右侧', '正面', '左侧'][state.orbit];
    element('orbit').querySelector('span').textContent = direction;
    tip('观察角度 · ' + direction);
  }
  function show(instructions = false) {
    if (active()) pause();
    element('adjust').hidden = instructions;
    element('instructions').hidden = !instructions;
    element('title').textContent = instructions ? '操作说明' : '镜头设置';
    dialog.showModal();
    dialog.scrollTop = 0;
    element('close').focus({ preventScroll: true });
  }
  function audio() {
    try {
      const on = sound.toggle();
      setIcon('sound', on ? 'sound' : 'mute', on ? '关闭声音' : '打开声音');
      element('sound').setAttribute('aria-pressed', on);
    } catch {
      tip('当前浏览器无法播放音效');
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      tip('当前浏览器无法切换全屏');
    }
  }
  function bind(actions) {
    for (const [id, callback] of Object.entries({
      camera: changeCamera,
      orbit: changeAngle,
      preview: actions.Space,
      quick: actions.Space,
      tourFocus: actions.Space,
      holo: actions.Digit1,
      triple: actions.Digit3,
      start: actions.Enter,
      take: actions.Enter,
      tour: actions.KeyT,
      stop: actions.KeyR,
      reset: actions.KeyR,
      pause: actions.pause,
      sound: audio,
      full: fullscreen,
      settings: () => show(),
      help: () => show(true),
      close: actions.close,
    })) {
      element(id).onclick = (event) => {
        event.currentTarget.blur();
        callback();
      };
    }
    dialog.onclick = (event) => {
      if (event.target !== dialog) return;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
        dialog.close();
    };
    element('full').hidden = !document.fullscreenEnabled;
    document.addEventListener('fullscreenchange', () => {
      const full = !!document.fullscreenElement;
      setIcon('full', full ? 'exit' : 'full', full ? '退出全屏' : '全屏');
    });
  }
  return { changeCamera, changeAngle, show, audio, bind };
}
