import { defaults } from '../src/motion';

/** 独立保存开镜版的偏好，避免污染手电筒版本。 */
export const baseline = {
  ...defaults,
  motion: 58,
  focusFollow: 1,
  fov: 76,
  size: 100,
  sensitivity: 0.9,
  lens: 53,
  distortion: false,
  reticle: true,
  profile: false,
  bodyMode: true,
  quality: 'detail',
};

/** 查找控件。 */
export const element = (id) => document.getElementById(id);
const switches = ['distortion', 'reticle', 'bodyMode', 'profile'];
const shortcuts = [
  ['按住开镜', '右键'],
  ['开镜 / 收镜', '空格'],
  ['全息 / 3 倍镜', '1 / 3'],
  ['切换镜片', 'F'],
  ['切换高清 / 省电', 'B'],
  ['移动 / 转向', 'WASD / 方向键'],
  ['跑步 / 蹲下', 'Shift / C'],
  ['左右侧身', 'Q / E'],
  ['自动漫游', 'T'],
  ['返回起点', 'R'],
  ['HUD 准心 / 鱼眼', 'X / G'],
  ['第一 / 第三人称', 'V'],
  ['观察角度', 'O'],
  ['镜头惯性', 'J'],
  ['显示帧率', 'I'],
  ['设置 / 声音', 'P / M'],
  ['隐藏或显示界面', 'H'],
  ['暂停', 'Esc'],
];
const sliders = [
  ['size', '道具大小', 75, 120, 1, '%'],
  ['sensitivity', '转向灵敏度', 0.25, 2.5, 0.05, '×'],
  ['motion', '晃动强度', 0, 120, 1, '%'],
  ['curvature', '畸变强度', 1, 100, 1, '%'],
  ['fov', '垂直视野', 60, 98, 1, '°'],
  ['volume', '环境音量', 0, 100, 1, '%'],
];
const key = 'optic-cam:settings:v1';

function load(params) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return;
    for (const name of switches) if (typeof saved[name] === 'boolean') params[name] = saved[name];
    if (['detail', 'economy'].includes(saved.quality)) params.quality = saved.quality;
    for (const [name, , min, max] of sliders) {
      if (Number.isFinite(saved[name]) && saved[name] >= min && saved[name] <= max)
        params[name] = saved[name];
    }
  } catch {}
}
function buildSlider({ name, label, min, max, step, unit, params, save }) {
  const wrapper = document.createElement('label');
  wrapper.className = 'slider';
  wrapper.innerHTML =
    '<span>' + label + '<output></output></span><input type="range" aria-label="' + label + '">';
  const input = wrapper.querySelector('input'),
    output = wrapper.querySelector('output');
  Object.assign(input, { min, max, step });
  function refresh() {
    input.value = params[name];
    output.textContent = params[name] + unit;
    const curve = name === 'curvature';
    input.disabled = (curve && !params.distortion) || (!params.bodyMode && (curve || name === 'motion'));
    wrapper.style.opacity = input.disabled ? 0.44 : 1;
  }
  input.oninput = () => {
    params[name] = Number(input.value);
    refresh();
  };
  input.onchange = save;
  element('sliders').append(wrapper);
  return refresh;
}

/** 初始化可键盘操作的设置面板，镜头偏好在当前浏览器中保存。 */
export function setupOptions(params, state) {
  load(params);
  const keys = [...switches, 'quality', ...sliders.map((row) => row[0])];
  const save = () => {
    try {
      localStorage.setItem(
        key,
        JSON.stringify(Object.fromEntries(keys.map((name) => [name, params[name]]))),
      );
    } catch {}
  };
  const updateSliders = sliders.map(([name, label, min, max, step, unit]) =>
    buildSlider({ name, label, min, max, step, unit, params, save }),
  );
  function sync() {
    state.bodyMode = params.bodyMode;
    document.body.dataset.hud = params.reticle ? 'on' : 'off';
    for (const id of switches) element(id).checked = params[id];
    element('distortion').disabled = !params.bodyMode;
    element('distortion').checked = params.bodyMode && params.distortion;
    element('viewName').textContent = params.bodyMode ? 'BODY CAM' : 'STD FPS';
    for (const id of ['detail', 'economy']) element(id).setAttribute('aria-pressed', id === params.quality);
    element('qualityHint').textContent =
      params.quality === 'detail'
        ? '3 倍镜单独绘制镜内场景，保留远处细节。全息镜始终透视原画面。'
        : '3 倍镜直接放大主画面的局部，减少绘制，细节会稍软。全息镜不受影响。';
    element('metrics').hidden = !params.profile;
    for (const refresh of updateSliders) refresh();
  }
  function set(name, value) {
    params[name] = value;
    sync();
    save();
  }
  for (const id of switches) element(id).onchange = () => set(id, element(id).checked);
  for (const id of ['detail', 'economy']) element(id).onclick = () => set('quality', id);
  element('guide').innerHTML = shortcuts
    .map(([name, key]) => '<div class="guide-item"><span>' + name + '</span><kbd>' + key + '</kbd></div>')
    .join('');
  element('restore').onclick = () => {
    Object.assign(params, baseline);
    sync();
    save();
  };
  sync();
  return set;
}
