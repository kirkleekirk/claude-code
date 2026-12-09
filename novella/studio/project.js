// Project model: defaults, templates, naming rules and conversion to game data.
const NV = window.Novella;

export const FORMAT = 1;

export const RESOLUTIONS = [
  { id: '1920x1080', label: 'Widescreen HD', w: 1920, h: 1080, hint: 'Phones held sideways, tablets, PCs' },
  { id: '1280x720', label: 'Widescreen (lighter)', w: 1280, h: 720, hint: 'Smaller files, older phones' },
  { id: '1080x1920', label: 'Phone portrait', w: 1080, h: 1920, hint: 'Played holding the phone upright' },
  { id: '1440x1080', label: 'Classic 4:3', w: 1440, h: 1080, hint: 'Retro look' },
];

export const THEMES = [
  { id: 'modern', label: 'Modern', hint: 'Rounded glass box' },
  { id: 'classic', label: 'Classic', hint: 'Full-width band' },
  { id: 'light', label: 'Light', hint: 'Bright and clean' },
  { id: 'paper', label: 'Paper', hint: 'Book-like serif' },
  { id: 'minimal', label: 'Minimal', hint: 'Text over a shade' },
  { id: 'retro', label: 'Retro', hint: 'Pixel-game window' },
];

export const FONTS = [
  ['system', 'Clean (system)'],
  ['rounded', 'Rounded'],
  ['serif', 'Serif'],
  ['handwriting', 'Handwriting'],
  ['mono', 'Typewriter'],
];

export const CATEGORIES = {
  image: [
    ['background', 'Background'],
    ['sprite', 'Character'],
    ['cg', 'CG / Gallery'],
    ['ui', 'UI / Icon'],
    ['other', 'Other'],
  ],
  audio: [
    ['music', 'Music'],
    ['sound', 'Sound effect'],
    ['voice', 'Voice'],
    ['ambience', 'Ambience'],
  ],
};

export function defaultSettings() {
  return {
    width: 1920,
    height: 1080,
    theme: { preset: 'modern', accent: '#ff6fa8', font: 'system', titleFont: 'serif', boxPosition: 'bottom' },
    title: { background: '', music: '', logo: '', subtitle: '', layout: 'left' },
    defaults: { textSpeed: 40, autoSpeed: 50 },
    punctuationPause: true,
    fitSprites: true,
    showCredit: true,
    android: { appName: '', packageId: '', versionCode: 1, versionName: '', icon: '', orientation: 'auto', internet: false },
  };
}

export const STARTER_SCRIPT = `# Welcome to your new story!
# Lines that start with # are notes for you — players never see them.
# Press Play to try it, then change anything you like.

label start
scene gradient #2b1d4a #e07a9b with fade
show sam happy at center with dissolve

sam: Hi! I'm Sam. Your story starts right here.
sam: Add backgrounds and characters in the Assets and Characters tabs.

choice "What would you like to do?"
  "Learn the basics":
    sam: Every line is a command, a line of dialogue, or narration.
    sam (wink): Tap Insert above the editor to add things without typing code.
    jump finale
  "Just start writing":
    sam: Then delete everything and have fun!
    jump finale

label finale
This is narration — plain text, with no name in front.
end
`;

export function uid(prefix = '') {
  return prefix + NV.util.uid(10);
}

/** A fresh project. */
export function newProject(title = 'My Story') {
  const now = Date.now();
  return {
    format: FORMAT,
    id: uid('p'),
    title,
    author: '',
    version: '1.0',
    description: '',
    created: now,
    updated: now,
    scripts: [{ id: uid('s'), name: 'start', text: STARTER_SCRIPT }],
    characters: [{ id: 'sam', name: 'Sam', color: '#8b7cf6', blip: 'soft' }],
    assets: [],
    settings: defaultSettings(),
    editor: {},
  };
}

/** Fills in fields added in later versions so old projects keep working. */
export function migrate(p) {
  const d = defaultSettings();
  p.format = p.format || FORMAT;
  p.scripts = p.scripts && p.scripts.length ? p.scripts : [{ id: uid('s'), name: 'start', text: '' }];
  for (const s of p.scripts) if (!s.id) s.id = uid('s');
  p.characters = p.characters || [];
  p.assets = p.assets || [];
  for (const a of p.assets) if (!a.id) a.id = uid('a');
  p.settings = Object.assign(d, p.settings || {});
  for (const k of ['theme', 'title', 'defaults', 'android']) p.settings[k] = Object.assign(defaultSettings()[k], (p.settings || {})[k] || {});
  p.editor = p.editor || {};
  return p;
}

// ------------------------------------------------------------------ naming

/** Friendly script name for an uploaded file: "Eileen_Happy (2).PNG" -> "eileen happy 2" */
export function nameFromFile(filename) {
  return NV.util
    .normName(String(filename).replace(/\.[^.]+$/, ''))
    .replace(/[()[\]{}'"`,;:!?@#$%^&*+=<>|\\/~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'asset';
}

export function cleanAssetName(name) {
  return NV.util.normName(name).replace(/[()[\]{}'"`,;:!?@#$%^&*+=<>|\\/~]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Makes `name` unique among `taken` (Set of names) by adding a number. */
export function uniqueName(name, taken) {
  if (!taken.has(name)) return name;
  for (let i = 2; ; i++) {
    const n = name + ' ' + i;
    if (!taken.has(n)) return n;
  }
}

export function idFromName(name) {
  const id = String(name || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return /^[a-z_]/.test(id) ? id : id ? 'c_' + id : '';
}

export function packageIdFor(project) {
  const part = (s) => idFromName(s).replace(/_/g, '').replace(/^[^a-z]+/, '') || 'game';
  return 'com.' + (project.author ? part(project.author) : 'novella') + '.' + part(project.title);
}

export function isValidPackageId(id) {
  return /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(id || '') && !/\.(java|kotlin|android)\b/.test(id) && id.length <= 150;
}

// ------------------------------------------------------------------ assets

const EXT_TYPES = {
  image: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'bmp'],
  audio: ['mp3', 'ogg', 'oga', 'opus', 'wav', 'm4a', 'aac', 'flac', 'weba'],
  video: ['mp4', 'webm', 'ogv', 'mov', 'm4v'],
  font: ['ttf', 'otf', 'woff', 'woff2'],
  css: ['css'],
  js: ['js', 'mjs'],
  html: ['html', 'htm'],
};

export function extOf(filename) {
  const m = /\.([a-z0-9]+)$/i.exec(filename || '');
  return m ? m[1].toLowerCase() : '';
}

export function assetTypeFor(file) {
  const ext = extOf(file.name);
  for (const [type, exts] of Object.entries(EXT_TYPES)) if (exts.includes(ext)) return type;
  const mime = file.type || '';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('font/')) return 'font';
  return 'data';
}

export const ACCEPT = Object.values(EXT_TYPES)
  .flat()
  .map((e) => '.' + e)
  .concat(['image/*', 'audio/*', 'video/*', '.json', '.txt'])
  .join(',');

export const MIME = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', bmp: 'image/bmp',
  mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', weba: 'audio/webm',
  mp4: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime', m4v: 'video/mp4',
  ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2',
  css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', htm: 'text/html', json: 'application/json', txt: 'text/plain',
};

/** File name used for the asset inside exported games (lowercase, no spaces). */
export function exportFileName(asset) {
  const base = idFromName(asset.name).replace(/_+/g, '_') || 'asset';
  return base + '-' + asset.id.slice(-6) + '.' + (asset.ext || 'bin');
}

export function scriptUsage(asset) {
  switch (asset.type) {
    case 'image':
      if (asset.category === 'background' || asset.category === 'cg') return 'scene ' + asset.name;
      if (asset.category === 'ui') return 'hud "Button" icon=' + asset.name.replace(/ /g, '_') + ' -> label';
      return 'show ' + asset.name;
    case 'audio':
      return (asset.category === 'sound' ? 'sound ' : asset.category === 'voice' ? 'voice ' : asset.category === 'ambience' ? 'ambience ' : 'music ') + asset.name;
    case 'video':
      return 'video ' + asset.name;
    case 'font':
      return '{font=' + asset.name + '}text{/font}';
    case 'html':
      return 'html ' + asset.name;
    case 'js':
      return 'Plugin: loads automatically when the game starts';
    case 'css':
      return 'Style sheet: applied automatically';
    default:
      return '';
  }
}

// ------------------------------------------------------------------ compile & lint

export function scriptFiles(project) {
  return project.scripts.map((s) => ({ name: s.name, text: s.text || '' }));
}

/** Sets of asset names per kind, for the linter and autocomplete. */
export function assetSets(project) {
  const norm = NV.util.normName;
  const sets = { image: new Set(), audio: new Set(), video: new Set(), html: new Set(), font: new Set() };
  for (const a of project.assets) if (sets[a.type]) sets[a.type].add(norm(a.name));
  return sets;
}

export function compileProject(project) {
  const program = NV.Script.compile(scriptFiles(project), { characters: project.characters });
  const sets = assetSets(project);
  const issues = NV.Script.lint(program, {
    images: sets.image,
    audio: sets.audio,
    video: sets.video,
    html: sets.html,
    characters: project.characters,
  });
  return { program, issues };
}

// ------------------------------------------------------------------ game data

/**
 * Game data for the engine. urlFor(asset) returns the URL the game should
 * load the asset from (blob: in the Studio, a relative path in exports).
 * textFor(asset) may return inline text for css/js/html assets.
 */
export function toGameData(project, urlFor, textFor) {
  const s = JSON.parse(JSON.stringify(project.settings));
  return {
    id: project.id,
    title: project.title,
    author: project.author,
    version: project.version,
    settings: s,
    scripts: scriptFiles(project),
    characters: project.characters.map((c) => Object.assign({}, c)),
    assets: project.assets.map((a) => {
      const out = { name: a.name, type: a.type, category: a.category, url: urlFor(a) };
      if (a.w) {
        out.w = a.w;
        out.h = a.h;
      }
      if (textFor) {
        const t = textFor(a);
        if (t != null) out.text = t;
      }
      return out;
    }),
  };
}
