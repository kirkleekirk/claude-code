// Bundles the game into ONE self-contained HTML file (JS + CSS + fonts inline).
// Usage: node scripts/build-web.mjs [--dev]
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dev = process.argv.includes('--dev');

const font = (pkg, file) =>
  readFileSync(join(root, 'node_modules/@fontsource', pkg, 'files', file)).toString('base64');

const fontCss = `
@font-face{font-family:'Bebas Neue';font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${font('bebas-neue', 'bebas-neue-latin-400-normal.woff2')}) format('woff2')}
@font-face{font-family:'Oswald';font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${font('oswald', 'oswald-latin-400-normal.woff2')}) format('woff2')}
@font-face{font-family:'Oswald';font-style:normal;font-weight:600;font-display:block;src:url(data:font/woff2;base64,${font('oswald', 'oswald-latin-600-normal.woff2')}) format('woff2')}
`;

const result = await build({
  entryPoints: [join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020', 'chrome80'],
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  write: false,
  legalComments: 'none',
  define: { __DEV__: dev ? 'true' : 'false' },
});
let js = result.outputFiles[0].text;
// Keep the inline script from terminating early.
js = js.replace(/<\/script/gi, '<\\/script');

const css = readFileSync(join(root, 'web/style.css'), 'utf8');
let html = readFileSync(join(root, 'web/index.html'), 'utf8');
html = html.replace('/*__FONTS__*/', () => fontCss).replace('/*__CSS__*/', () => css)
           .replace('//__JS__', () => js);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB${dev ? ' (dev)' : ''}`);
