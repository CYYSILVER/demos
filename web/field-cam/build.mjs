import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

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

async function buildPage({ source, name, destination }) {
  const compiled = await build({
    entryPoints: [join(source, 'main.js')],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    target: 'es2021',
    legalComments: 'none',
    loader: { '.jpg': 'dataurl', '.webp': 'dataurl', '.vert': 'text', '.frag': 'text' },
  });
  const styles = read('src/style.css') + (source === 'src' ? '' : read(join(source, 'style.css')));
  const html = read(join(source, 'index.html'))
    .replace('<!--icons-->', () => read('src/icons.svg').trim())
    .replace('/*CSS*/', () => styles)
    .replace('/*JS*/', () => compiled.outputFiles[0].text.replaceAll('</script', '<\\/script'))
    .replace('<!--credit-->', () => '<!--\n' + notices.join('\n') + '\n-->');
  const target = destination || join('../../docs', name);
  const filename = destination ? name + '.html' : 'index.html';
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, filename), html);
  console.log(
    '[构建][步骤1] 已生成',
    join(target, filename),
    Math.round(Buffer.byteLength(html) / 1024),
    'KiB',
  );
}

const destination = process.argv[2];
await buildPage({ source: 'src', name: 'field-cam', destination });
await buildPage({ source: 'optics', name: 'optic-cam', destination });
