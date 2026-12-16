import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const target = process.argv[2] || '../../docs/field-cam';
const filename = process.argv[2] ? 'field-cam.html' : 'index.html';
const compiled = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2021',
  legalComments: 'none',
  loader: { '.jpg': 'dataurl', '.webp': 'dataurl', '.vert': 'text', '.frag': 'text' },
});
const read = (name) => readFileSync(name, 'utf8');
const notices = [
  read('node_modules/three/LICENSE'),
  'Textures under CC0 from Poly Haven',
  'https://polyhaven.com/a/concrete',
  'https://polyhaven.com/a/concrete_floor_damaged_01',
  'https://polyhaven.com/a/concrete_wall_003',
  'https://polyhaven.com/a/rusty_metal_sheet',
  'https://polyhaven.com/a/weathered_planks',
];
const html = read('src/index.html')
  .replace('/*CSS*/', () => read('src/style.css'))
  .replace('/*JS*/', () => compiled.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('<!--credit-->', () => '<!--\n' + notices.join('\n') + '\n-->');
mkdirSync(target, { recursive: true });
writeFileSync(join(target, filename), html);
console.log('[构建][步骤1] 已生成', join(target, filename), Math.round(Buffer.byteLength(html) / 1024), 'KiB');
