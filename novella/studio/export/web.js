// Web exports: a folder (zip) you can upload anywhere (itch.io, GitHub Pages…)
// and a single HTML file that plays offline. Also makes the app icon.
import { ZipWriter } from '../lib/zip.js';
import { squareIcon } from '../lib/media.js';
import { collectGame, engineSources, gameScript, playerHtml } from './bundle.js';

/** PNG icon: the chosen picture, else the cover/first background, else a letter on a gradient. */
export async function appIcon(store, project, size, opts = {}) {
  const want = project.settings.android && project.settings.android.icon;
  const imgs = project.assets.filter((a) => a.type === 'image');
  const a = imgs.find((x) => x.name === want) || imgs.find((x) => x.name === project.settings.title.background) || imgs.find((x) => x.category === 'background') || imgs[0];
  if (a) {
    try {
      return await squareIcon(await store.assetBlob(a, project), size, { padding: opts.padding || 0, background: opts.background || '#000' });
    } catch (e) {
      /* fall through to the letter icon */
    }
  }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#2b1d4a');
  g.addColorStop(1, (project.settings.theme && project.settings.theme.accent) || '#ff6fa8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold ' + Math.round(size * 0.5) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((project.title || 'N').trim().charAt(0).toUpperCase() || 'N', size / 2, size * 0.54);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

export function webManifest(project) {
  const s = project.settings;
  return JSON.stringify(
    {
      name: project.title || 'Novella game',
      short_name: (project.title || 'Game').slice(0, 12),
      start_url: './index.html',
      display: 'fullscreen',
      orientation: s.height > s.width ? 'portrait' : 'landscape',
      background_color: '#000000',
      theme_color: '#000000',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2
  );
}

export function serviceWorker(paths, version) {
  return (
    "const CACHE = 'novella-game-" + version + "';\n" +
    'const FILES = ' + JSON.stringify(paths) + ';\n' +
    "self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));\n" +
    "self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));\n" +
    "self.addEventListener('fetch', (e) => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))));\n"
  );
}

/** A zip with index.html + files: upload it to itch.io or any web host. Installable as an app. */
export async function exportWebZip(store, project, onProgress) {
  const step = (m, f) => onProgress && onProgress(m, f);
  step('Preparing', 0.05);
  const engine = await engineSources();
  const { data, files } = await collectGame(store, project, 'files', (i, n, name) => step('Adding ' + name, 0.1 + 0.7 * (i / Math.max(1, n))));
  const zip = new ZipWriter();
  const paths = ['index.html', 'novella.js', 'novella.css', 'game.js', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
  await zip.add('index.html', playerHtml(project, { pwa: true }));
  await zip.add('novella.js', engine.js);
  await zip.add('novella.css', engine.css);
  await zip.add('game.js', gameScript(data));
  await zip.add('manifest.webmanifest', webManifest(project));
  await zip.add('icon-192.png', await appIcon(store, project, 192), { method: 'store' });
  await zip.add('icon-512.png', await appIcon(store, project, 512), { method: 'store' });
  for (const f of files) {
    await zip.add(f.path, f.blob, { method: /^(png|jpe?g|webp|gif|mp3|ogg|opus|m4a|mp4|webm|woff2?)$/.test(f.ext || '') ? 'store' : 'deflate' });
    paths.push(f.path);
  }
  await zip.add('sw.js', serviceWorker(paths, Date.now().toString(36)));
  step('Finished', 1);
  return zip.finish('application/zip').blob;
}

/** One .html file with everything inside: email it, put it on a USB stick, open it offline. */
export async function exportSingleHtml(store, project, onProgress) {
  const step = (m, f) => onProgress && onProgress(m, f);
  const engine = await engineSources();
  const { data } = await collectGame(store, project, 'inline', (i, n, name) => step('Adding ' + name, 0.1 + 0.8 * (i / Math.max(1, n))));
  step('Finished', 1);
  return new Blob([playerHtml(project, { inlineCss: engine.css, inlineJs: engine.js, inlineData: gameScript(data) })], { type: 'text/html' });
}
