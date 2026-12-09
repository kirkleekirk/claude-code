// Turns a project into the files of a playable game (shared by the web and Android exports).
import * as P from '../project.js';

export const ENGINE_FILES = ['core.js', 'expr.js', 'markup.js', 'script.js', 'assets.js', 'audio.js', 'stage.js', 'ui.js', 'screens.js', 'storage.js', 'runtime.js'];
let engineCache = null;

/** The engine as one script + one style sheet. */
export async function engineSources() {
  if (engineCache) return engineCache;
  const parts = await Promise.all(
    ENGINE_FILES.map(async (f) => {
      const r = await fetch('engine/' + f);
      if (!r.ok) throw new Error('Could not load engine/' + f);
      return '/* ---- ' + f + ' ---- */\n' + (await r.text());
    })
  );
  const cssRes = await fetch('engine/novella.css');
  if (!cssRes.ok) throw new Error('Could not load engine/novella.css');
  engineCache = { js: '/*! Novella engine ' + (window.Novella.version || '') + ' */\n' + parts.join('\n'), css: await cssRes.text() };
  return engineCache;
}

const TEXT_TYPES = new Set(['css', 'js', 'html']);

/**
 * mode: 'files' (assets as separate files) | 'inline' (data: URLs) | 'preview' (blob: URLs from the store)
 * Returns { data, files: [{ path, blob, ext }] }.
 */
export async function collectGame(store, project, mode, onProgress) {
  const files = [];
  const urls = new Map();
  const texts = new Map();
  let i = 0;
  for (const a of project.assets) {
    i++;
    if (onProgress) onProgress(i, project.assets.length, a.name);
    const blob = await store.assetBlob(a, project);
    if (!blob) continue;
    if (TEXT_TYPES.has(a.type)) texts.set(a.id, await blob.text());
    if (mode === 'preview') urls.set(a.id, await store.assetURL(a));
    else if (mode === 'inline') urls.set(a.id, await blobToDataURL(blob, P.MIME[a.ext] || blob.type));
    else {
      const path = 'assets/' + P.exportFileName(a);
      urls.set(a.id, path);
      files.push({ path, blob, ext: a.ext });
    }
  }
  const data = P.toGameData(project, (a) => urls.get(a.id) || '', (a) => (texts.has(a.id) ? texts.get(a.id) : null));
  return { data, files };
}

export function blobToDataURL(blob, type) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      let url = r.result;
      if (type && /^data:(application\/octet-stream)?;/.test(url)) url = url.replace(/^data:[^;]*;/, 'data:' + type + ';');
      resolve(url);
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/** JS file that defines the game data (a <script>, so it also works from file://). */
export function gameScript(data) {
  return 'window.NOVELLA_GAME = ' + JSON.stringify(data).replace(/<\/script/gi, '<\\/script') + ';\n';
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

/** The page that runs an exported game. */
export function playerHtml(project, opts = {}) {
  const title = escapeHtml(project.title || 'Novella game');
  const head = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    '<meta name="theme-color" content="#000000">',
    '<title>' + title + '</title>',
  ];
  if (opts.pwa) head.push('<link rel="manifest" href="manifest.webmanifest">', '<link rel="icon" href="icon-192.png">', '<link rel="apple-touch-icon" href="icon-192.png">');
  head.push(opts.inlineCss != null ? '<style>' + opts.inlineCss + '</style>' : '<link rel="stylesheet" href="novella.css">');
  head.push('<style>html,body{margin:0;height:100%;background:#000;overflow:hidden;overscroll-behavior:none}</style>', '</head>', '<body>');
  const body = [];
  body.push(opts.inlineJs != null ? '<script>' + opts.inlineJs.replace(/<\/script/gi, '<\\/script') + '</script>' : '<script src="novella.js"></script>');
  body.push(opts.inlineData != null ? '<script>' + opts.inlineData + '</script>' : '<script src="game.js"></script>');
  body.push(
    '<script>',
    '(function () {',
    '  var game = window.NOVELLA_GAME;',
    opts.inlineData != null
      ? '  game.assets.forEach(function (a) {\n    if (a.url && a.url.indexOf("data:") === 0) {\n      var i = a.url.indexOf(","), meta = a.url.slice(5, i), raw = atob(a.url.slice(i + 1)), bytes = new Uint8Array(raw.length);\n      for (var k = 0; k < raw.length; k++) bytes[k] = raw.charCodeAt(k);\n      a.url = URL.createObjectURL(new Blob([bytes], { type: meta.split(";")[0] }));\n    }\n  });'
      : '',
    '  Novella.start(game, {});',
    opts.pwa ? '  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(function () {});' : '',
    '})();',
    '</script>',
    '</body>',
    '</html>'
  );
  return head.concat(body).filter(Boolean).join('\n');
}
