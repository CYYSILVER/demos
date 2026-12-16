import { CanvasTexture } from 'three';

const ivory = '#eee4c8';
const amber = '#ef8326';
const dark = '#1e292a';
const ids = ['04', '05', '06', 'pump', 'route', 'restricted', 'freight', 'south', 'exit', 'high'];
const side = 512;

/** 绘制泵站内部的标号、路标和设备铭牌。 */
export function createSigns() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side * 4;
  const c = canvas.getContext('2d');
  let seed = 29831;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function text(content, x, y, width, height, color) {
    c.save();
    c.font = '900 280px "Arial Black","Helvetica Neue",Arial,sans-serif';
    const info = c.measureText(content);
    c.translate(x, y);
    c.scale(width / info.width, height / info.actualBoundingBoxAscent);
    c.fillStyle = color;
    c.fillText(content, 0, info.actualBoundingBoxAscent);
    c.restore();
  }
  ids.forEach((id, index) => {
    c.save();
    c.translate((index % 4) * side, Math.floor(index / 4) * side);
    c.beginPath();
    c.rect(0, 0, side, side);
    c.clip();
    if (index < 3) {
      rect(20, 21, 18, 451, amber);
      text('S E C T O R', 59, 20, 234, 35, dark);
      text(id, 50, 91, 450, 381, dark);
      c.clearRect(161, 83, 6, 404);
      c.clearRect(385, 83, 6, 404);
      c.clearRect(42, 266, 467, 6);
    } else if (id === 'pump') {
      text('PUMP HALL', 18, 89, 320, 292, ivory);
      text('→', 365, 68, 122, 326, ivory);
    } else if (id === 'route') {
      rect(0, 0, 512, 512, dark);
      text('←', 10, 100, 107, 280, amber);
      text('TURBINE   06', 133, 113, 355, 261, ivory);
    } else if (id === 'exit') {
      rect(0, 0, 512, 512, '#1ca47a');
      text('EXIT', 47, 101, 279, 296, '#effff5');
      text('→', 347, 101, 142, 296, '#effff5');
    } else if (id === 'restricted') {
      rect(0, 0, 512, 512, ivory);
      rect(10, 24, 492, 192, '#b72912');
      text('D A N G E R', 64, 61, 384, 119, ivory);
      text('NO ENTRY', 66, 264, 380, 172, dark);
    } else if (id === 'freight') {
      rect(0, 0, 512, 512, ivory);
      text('PS-04   |   250 KG', 20, 28, 459, 112, dark);
      for (let i = 20; i < 480; i += 7 + random() * 8) rect(i, 178, 1 + random() * 7, 262, dark);
    } else if (id === 'south') {
      text('DEPOT', 2, 12, 502, 349, dark);
      text('S O U T H     •     0 4', 9, 391, 487, 99, dark);
    } else {
      rect(0, 0, 512, 512, '#e8ad35');
      text('⚡', 96, 40, 312, 320, dark);
      text('400 V', 60, 389, 395, 90, dark);
    }
    for (let i = 0; i < (index < 4 ? 6300 : 470); i++) {
      const x = random() * 512,
        y = random() * 512,
        s = random() ** 5;
      c.clearRect(x, y, s * 4 + 0.28, s * 6 + 0.34);
    }
    c.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture;
}

/** 标识在同一张贴图中按行排列。 */
export function labelUV(label, x, y) {
  const id = ids.indexOf(label);
  return [((id % 4) + 0.003 + 0.994 * x) / 4, (Math.floor(id / 4) + 0.997 - 0.994 * y) / 4];
}
