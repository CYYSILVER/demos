import { defaults } from './motion';

const ranges = [
  ['curvature', '畸变强度', 1, 100, 1, '%'],
  ['sensitivity', '转向灵敏度', 0.25, 2.5, 0.05, '×'],
  ['freedom', '手部自由偏角', 0, 26, 1, '°'],
  ['response', '镜头跟随时间', 0, 260, 5, ' ms'],
  ['motion', '晃动强度', 0, 125, 1, '%'],
  ['lens', '噪点与暗角', 0, 100, 1, '%'],
  ['fov', '垂直视野', 60, 101, 1, '°'],
  ['volume', '环境音量', 0, 100, 1, '%'],
];
const help = [
  ['移动 / 跑步', 'WASD / Shift'],
  ['转动视角', '鼠标 / 方向键'],
  ['稳定镜头', '按住右键'],
  ['侧身 / 蹲下', 'Q E / C'],
  ['开关手电', 'F'],
  ['手电筒准心', 'X'],
  ['切换视角', 'V'],
  ['鱼眼畸变', 'G'],
  ['自动漫游', 'T'],
  ['返回起点', 'R'],
  ['镜头设置 / 声音', 'P / M'],
  ['隐藏或显示界面', 'H'],
  ['暂停 / 退出鼠标锁定', 'Esc'],
];
/** 定位界面元素。 */
export const element = (id) => document.getElementById(id);
const useIcon = (id, icon) =>
  element(id)
    .querySelector('use')
    .setAttribute('href', '#i-' + icon);
function setupPanel(params, state) {
  const distortion = element('distortion');
  const switches = ['distortion', 'reticle'];
  // 本地文件和隐私窗口可能禁用存储，仍允许本次切换。
  for (const name of switches) {
    const input = element(name);
    try {
      const saved = localStorage.getItem('field-cam:' + name);
      if (saved !== null) params[name] = saved === 'on';
    } catch {}
    input.onchange = () => setOption(name, input.checked);
  }

  const controls = ranges.map(([name, label, min, max, step, unit]) => {
    const row = document.createElement('label');
    row.className = 'slider';
    row.innerHTML =
      '<span>' +
      label +
      '<output></output></span><input type="range" aria-label="' +
      label +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '">';
    const input = row.querySelector('input'),
      output = row.querySelector('output');
    function refresh() {
      input.value = params[name];
      output.textContent = params[name] + unit;
    }
    input.oninput = () => {
      params[name] = Number(input.value);
      refresh();
    };
    element('sliders').appendChild(row);
    refresh();
    return { refresh, input, name };
  });
  element('guide').innerHTML = help
    .map(([action, key]) => '<div class="guide-item"><span>' + action + '</span><kbd>' + key + '</kbd></div>')
    .join('');
  element('restore').onclick = () => {
    Object.assign(params, defaults);
    controls.forEach((control) => control.refresh());
    for (const name of switches) setOption(name, defaults[name]);
    element('readout').checked = false;
    element('analysis').hidden = true;
  };
  element('readout').onchange = () => (element('analysis').hidden = !element('readout').checked);
  function setOption(name, enabled) {
    params[name] = enabled;
    try {
      localStorage.setItem('field-cam:' + name, enabled ? 'on' : 'off');
    } catch {}
    reflectMode(state.bodyMode);
  }
  function reflectMode(bodyMode) {
    element('reticle').checked = params.reticle;
    distortion.disabled = !bodyMode;
    distortion.checked = bodyMode && params.distortion;
    for (const { input, name } of controls) {
      const curve = name === 'curvature';
      input.disabled = curve
        ? !distortion.checked
        : !bodyMode && ['freedom', 'response', 'motion', 'lens'].includes(name);
      input.parentElement.style.opacity = input.disabled ? 0.47 : 1;
    }
    element('settingHint').textContent = bodyMode
      ? 'G 切换鱼眼效果。X 开关手电筒准心，关灯时准心自动隐藏。'
      : '传统 FPS 始终使用直线投影。切回随身视角后，会沿用你的鱼眼设置。';
  }
  return { reflectMode, setOption };
}

/** 统一维护显示状态与键盘提示。 */
export function createInterface(params, s) {
  let timeout;
  const { reflectMode, setOption } = setupPanel(params, s);
  function tip(text, duration = 1700) {
    clearTimeout(timeout);
    element('tip').textContent = text;
    element('tip').classList.toggle('show', !!text);
    if (text) timeout = setTimeout(() => element('tip').classList.remove('show'), duration);
  }
  function mode(bodyMode) {
    s.bodyMode = bodyMode;
    document.body.dataset.view = bodyMode ? 'body' : 'fps';
    element('body').setAttribute('aria-pressed', bodyMode);
    element('fps').setAttribute('aria-pressed', !bodyMode);
    element('stampMode').textContent = bodyMode ? 'BODY CAM' : 'STD FPS';
    reflectMode(bodyMode);
  }
  function toggleDistortion() {
    const panelOpen = !element('panel').hidden;
    if (!s.bodyMode) {
      if (!panelOpen) tip('传统 FPS 已关闭鱼眼畸变');
      return;
    }
    setOption('distortion', !params.distortion);
    if (!panelOpen) tip(params.distortion ? '鱼眼畸变已开启' : '鱼眼畸变已关闭', 1250);
  }
  function toggleReticle() {
    setOption('reticle', !params.reticle);
    if (!element('panel').hidden) return;
    const onText = s.torch ? '手电筒准心已开启' : '准心已开启，按 F 打开手电筒';
    tip(params.reticle ? onText : '手电筒准心已关闭', 1250);
  }
  function changeState(next) {
    tip('');
    document.body.dataset.state = next;
    document.body.classList.remove('minimal');
    element('start').querySelector('span').textContent = next === 'pause' ? '继续探索' : '进入场景';
    if (next === 'pause') document.querySelector('h1').textContent = 'PAUSED';
    else document.querySelector('h1').textContent = 'FIELD CAM';
  }
  function box(which) {
    const shown = !!which;
    element('panel').hidden = element('veil').hidden = !shown;
    element('settings').setAttribute('aria-expanded', which === 'adjust');
    element('panelTitle').textContent = which === 'adjust' ? '镜头设置' : '操作说明';
    element('instructions').hidden = which !== 'help';
    element('adjust').hidden = which !== 'adjust';
    if (shown) {
      element('panel').scrollTop = 0;
      element('close').focus({ preventScroll: true });
    }
  }
  function audio(on) {
    useIcon('sound', on ? 'sound' : 'mute');
    const label = on ? '关闭声音' : '打开声音';
    element('sound').setAttribute('aria-label', label);
    element('sound').setAttribute('aria-pressed', on);
    element('sound').title = label + ' (M)';
  }
  function torch() {
    element('device').classList.toggle('lit', s.torch);
    element('device').querySelector('span').textContent = s.torch ? 'ON' : 'OFF';
    element('touchLight').setAttribute('aria-pressed', s.torch);
  }
  function update(elapsed) {
    s.reticleVisible = params.reticle && s.torch && !document.body.classList.contains('minimal');
    const pad = (x) => String(Math.floor(x)).padStart(2, '0');
    const time = [elapsed / 3600, (elapsed / 60) % 60, elapsed % 60].map(pad).join(':');
    if (element('clock').textContent !== time) element('clock').textContent = time;
    if (element('analysis').hidden) return;
    const degrees = (n) => (n * 180) / Math.PI;
    const x = degrees(s.freeX),
      y = degrees(s.freeY);
    const signed = (n) => (n >= 0 ? '+' : '') + n.toFixed(1) + '°';
    element('horizontal').textContent = 'X ' + signed(x);
    element('vertical').textContent = 'Y ' + signed(y);
    document.querySelector('.dial b').style.transform =
      'translate(' +
      Math.max(-28, Math.min(28, x * 1.25)) +
      'px,' +
      Math.max(-20, Math.min(20, -y * 1.25)) +
      'px)';
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      tip('当前浏览器无法进入全屏');
    }
  }
  element('full').hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange', () => {
    const expanded = !!document.fullscreenElement;
    useIcon('full', expanded ? 'exit' : 'full');
    element('full').setAttribute('aria-label', expanded ? '退出全屏' : '全屏');
    element('full').title = expanded ? '退出全屏' : '全屏';
  });
  mode(true);
  torch();
  return { tip, mode, toggleDistortion, toggleReticle, changeState, box, audio, torch, update, fullscreen };
}
