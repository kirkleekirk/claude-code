// Novella Studio: home, story builder, editor, play and export.
import * as P from './project.js';
import { Store } from './store.js';
import { h, clear, icon, download, pickFiles, debounce, timeAgo, safeFileName } from './lib/dom.js';
import { toast, dialog, confirmDialog, promptDialog, busy, field, textInput, textArea, select, toggle, colorPicker, pushLayer } from './lib/ui.js';
import { detectFormat, parseStory, storyStats } from './ai/importers.js';
import { directStory, adaptScript } from './ai/director.js';
import { collectGame } from './export/bundle.js';
import { exportWebZip, exportSingleHtml } from './export/web.js';
import { buildApk } from './export/android/apk.js';
import { getSigningKey, exportKeyBackup, importKeyBackup } from './export/android/keys.js';

const NV = window.Novella;
window.novellaToast = (m) => toast(m, { kind: 'ok' });
const app = document.getElementById('app');
let store = null;
let pendingReport = null;

const go = (hash) => (location.hash = hash);
const fail = (e) => {
  console.error(e);
  toast(e && e.message ? e.message : String(e), { kind: 'err', ms: 6000 });
};

// ------------------------------------------------------------------ routing

async function route() {
  const hash = location.hash || '#/';
  const m = /^#\/p\/([\w-]+)(?:\/(\w+))?/.exec(hash);
  try {
    if (hash.startsWith('#/build')) await builderView();
    else if (m) await workspaceView(m[1], m[2] || 'story');
    else await homeView();
  } catch (e) {
    fail(e);
    if (m) go('#/');
  }
}

// ------------------------------------------------------------------ home

async function homeView() {
  await store.close();
  const list = (await store.list()).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  clear(app);
  app.append(
    h('header.top', [h('div.brand', [icon('logo', 26), h('b', 'Novella')]), h('span.muted', 'Visual novel studio')]),
    h('main.page', [
      h('section.hero', [
        h('h1', 'Turn your story into a game'),
        h(
          'p',
          'Paste your story or script, add your pictures and sounds, and the built-in story builder stages it for you: backgrounds, characters, faces, music, sound effects and choices. It all runs on this device — no account, no keys, no internet needed.'
        ),
        h('div.row', [
          h('a.btn.btn-primary.btn-lg', { href: '#/build' }, [icon('sparkles'), 'Build a story']),
          h('button.btn', { onclick: () => store.create('My Story').then((p) => go('#/p/' + p.id), fail) }, [icon('plus'), 'Empty project']),
          h('button.btn', { onclick: () => withBusy('Opening the tutorial…', () => store.createFromTemplate('demo')).then((p) => p && go('#/p/' + p.id)) }, [icon('book'), 'Tutorial game']),
          h('button.btn.btn-ghost', { onclick: importBackupFlow }, [icon('upload'), 'Open a backup']),
        ]),
      ]),
      h('h2', 'Your projects'),
      list.length ? h('div.grid', list.map(projectCard)) : h('p.muted', 'Nothing here yet — build your first story above.'),
    ])
  );
}

function projectCard(p) {
  const cover = h('div.cover');
  if (p.cover) cover.style.backgroundImage = 'url("' + p.cover + '")';
  else cover.append(icon('book', 36));
  return h('div.card', [
    h('a.card-main', { href: '#/p/' + p.id }, [cover, h('div.card-title', p.title || 'Untitled'), h('div.muted.small', 'Edited ' + timeAgo(p.updated))]),
    h('button.icon-btn.card-more', { title: 'More', onclick: () => projectMenu(p) }, icon('more')),
  ]);
}

function projectMenu(p) {
  dialog({
    title: p.title || 'Untitled',
    body: h('p.muted', 'What would you like to do with this project?'),
    actions: [
      { label: 'Delete', kind: 'danger', fn: async () => (await confirmDialog('Delete “' + p.title + '” from this device? Save a backup first if you might want it later.', { danger: true, ok: 'Delete' })) && store.remove(p.id).then(homeView) },
      { label: 'Duplicate', fn: () => store.duplicate(p.id).then(homeView, fail) },
      { label: 'Save backup', fn: () => withBusy('Saving…', () => store.exportBackup(p)).then((b) => b && download(b, safeFileName(p.title) + '.novella')) },
      { label: 'Open', kind: 'primary', fn: () => go('#/p/' + p.id) },
    ],
  });
}

async function importBackupFlow() {
  const [file] = await pickFiles({ accept: '.novella,.zip,.json', multiple: false });
  if (!file) return;
  const p = await withBusy('Opening backup…', () => store.importBackup(file));
  if (p) go('#/p/' + p.id);
}

async function withBusy(message, fn) {
  const b = busy(message);
  try {
    return await fn(b);
  } catch (e) {
    fail(e);
    return null;
  } finally {
    b.close();
  }
}

// ------------------------------------------------------------------ story builder

async function builderView() {
  await store.close();
  const st = { recs: [], titleTouched: false };
  clear(app);
  const info = h('div.detect.muted');
  const story = h('textarea.input.story-input', {
    spellcheck: false,
    placeholder:
      'Paste your story here…\n\nAny of these work:\n• a story with "dialogue in quotes"\n• a screenplay (INT. CAFÉ - NIGHT / MIKA / Hello.)\n• a chat log (Mika: Hello!)\n• Markdown with # chapters and choice lists\n• a Ren\'Py, Twine (Twee) or ink script',
  });
  const title = textInput({ placeholder: 'My Story', oninput: () => (st.titleTouched = true) });
  let portrait = false;
  const orient = h('div.segmented', [
    h('button.seg.on', { onclick: (e) => setOrient(false, e) }, 'Landscape'),
    h('button.seg', { onclick: (e) => setOrient(true, e) }, 'Portrait (phone upright)'),
  ]);
  function setOrient(v, e) {
    portrait = v;
    [...orient.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget));
  }
  const files = h('div.file-list');
  const speakers = () => {
    try {
      const s = parseStory(story.value);
      return s.native ? [] : [...s.speakers.values()].map((x) => x.name);
    } catch (e) {
      return [];
    }
  };
  const showInfo = () => {
    const text = story.value;
    if (!text.trim()) return (info.textContent = '');
    const d = detectFormat(text);
    const s = parseStory(text);
    if (s.title && !st.titleTouched) title.value = s.title;
    if (s.native) return (info.textContent = 'Looks like a ' + d.label + ' — it will be kept as it is, and your files connected to it.');
    const t = storyStats(s);
    info.textContent = 'Looks like ' + d.label.toLowerCase() + ' · ' + [t.characters + ' characters', t.lines + ' lines', t.places + ' places', t.choices + ' choices', 'about ' + t.minutes + ' min to play'].join(' · ');
  };
  story.addEventListener('input', debounce(showInfo, 300));

  const addFiles = async (list) => {
    const b = busy('Looking at your files…');
    try {
      let i = 0;
      for (const file of list) {
        b.set('Looking at ' + file.name, i++ / list.length);
        const rec = await store.prepareFile(file, { speakers: speakers(), portrait });
        if (rec) st.recs.push(rec);
        else toast('Skipped ' + file.name + ' (not a picture, sound or video)');
      }
    } catch (e) {
      fail(e);
    } finally {
      b.close();
    }
    renderFiles();
  };
  function renderFiles() {
    clear(files);
    if (!st.recs.length) files.append(h('p.muted.small', 'No files yet. Pictures named after characters or places (“mika happy.png”, “park night.jpg”) work best, but any names will do — the builder also looks at the pictures themselves.'));
    for (const rec of st.recs) {
      const a = rec.asset;
      const thumb = h('div.thumb');
      if (a.type === 'image') thumb.append(h('img', { src: (rec.url = rec.url || URL.createObjectURL(rec.blob)), alt: '' }));
      else thumb.append(icon(a.type === 'audio' ? 'music' : 'video', 28));
      const cats = P.CATEGORIES[a.type] || [];
      files.append(
        h('div.file-row', [
          thumb,
          h('div.file-name', [h('b', a.original || a.name), a.vision && a.vision.reason ? h('div.muted.small', 'Looks like a ' + a.vision.kind + ' — ' + a.vision.reason) : null]),
          cats.length ? select(cats, a.category, (v) => (a.category = v)) : h('span'),
          h('button.icon-btn', { title: 'Remove', onclick: () => ((st.recs = st.recs.filter((r) => r !== rec)), renderFiles()) }, icon('x')),
        ])
      );
    }
  }

  const build = async () => {
    const text = story.value;
    if (!text.trim()) return toast('Paste or open your story first.', { kind: 'err' });
    const b = busy('Reading your story…');
    try {
      const s = parseStory(text);
      const assets = st.recs.map((r) => r.asset);
      b.set('Staging scenes…', 0.4);
      const res = s.native ? adaptScript(text, assets) : directStory(s, assets, { title: title.value });
      const project = P.newProject(title.value.trim() || s.title || 'My Story');
      if (portrait) Object.assign(project.settings, { width: 1080, height: 1920 });
      project.scripts = [{ id: P.uid('s'), name: 'start', text: res.script }];
      project.characters = res.characters;
      const taken = { image: new Set(), audio: new Set(), video: new Set() };
      for (const a of assets) {
        const t = taken[a.type] || (taken[a.type] = new Set());
        a.name = P.uniqueName(res.renames.get(a.id) || a.name, t);
        t.add(a.name);
      }
      project.assets = assets;
      for (const k of ['background', 'music']) if (res.settings.title[k]) project.settings.title[k] = res.settings.title[k];
      b.set('Saving…', 0.8);
      await store.adopt(project, new Map(st.recs.map((r) => [r.asset.id, r.blob])));
      pendingReport = { id: project.id, report: res.report };
      go('#/p/' + project.id);
    } catch (e) {
      fail(e);
    } finally {
      b.close();
    }
  };

  app.append(
    h('header.top', [h('a.icon-btn', { href: '#/', title: 'Back' }, icon('back')), h('div.brand', [icon('sparkles', 22), h('b', 'Story builder')])]),
    h('main.page.builder', [
      h('section.step', [
        h('h2', [h('span.num', '1'), 'Your story']),
        story,
        h('div.row', [h('button.btn', { onclick: openStoryFile }, [icon('folder'), 'Open a file']), info]),
      ]),
      h('section.step', [
        h('h2', [h('span.num', '2'), 'Pictures, music and sounds ', h('span.muted.small', '(optional)')]),
        h('div.drop', [h('button.btn', { onclick: async () => addFiles(await pickFiles({ accept: 'image/*,audio/*,video/*' })) }, [icon('upload'), 'Add files']), h('span.muted.small', 'or drop them here')]),
        files,
      ]),
      h('section.step', [h('h2', [h('span.num', '3'), 'Name and screen']), field('Game title', title), field('Screen', orient)]),
      h('div.row.end', [h('button.btn.btn-primary.btn-lg', { onclick: build }, [icon('wand'), 'Build my game'])]),
    ])
  );
  async function openStoryFile() {
    const [f] = await pickFiles({ accept: '.txt,.md,.markdown,.fountain,.rpy,.twee,.tw,.ink,.text,text/*', multiple: false });
    if (!f) return;
    story.value = await f.text();
    if (!st.titleTouched) title.value = '';
    showInfo();
  }
  dropFiles(app.querySelector('.builder'), (list) => {
    const text = list.find((f) => /\.(txt|md|markdown|fountain|rpy|twee|tw|ink)$/i.test(f.name));
    if (text) text.text().then((t) => ((story.value = t), showInfo()));
    addFiles(list.filter((f) => f !== text));
  });
  renderFiles();
}

function dropFiles(el, fn) {
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('dragging');
  });
  el.addEventListener('dragleave', () => el.classList.remove('dragging'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('dragging');
    const list = [...(e.dataTransfer.files || [])];
    if (list.length) fn(list);
  });
}

function showReport(report) {
  const ic = { ok: 'check', guess: 'lightbulb', tip: 'info' };
  dialog({
    title: 'Your game is ready',
    body: h('div', [
      h('p', 'Here is what the story builder did. Everything is now a normal script you can change.'),
      h('ul.report', report.map((r) => h('li.' + r.kind, [icon(ic[r.kind] || 'info', 18), h('span', r.text)]))),
    ]),
    actions: [{ label: 'See the script' }, { label: 'Play it', kind: 'primary', fn: () => play() }],
  });
}

// ------------------------------------------------------------------ workspace

const TABS = [
  ['story', 'Story', 'filetext'],
  ['assets', 'Pictures & sounds', 'image'],
  ['cast', 'Cast', 'users'],
  ['settings', 'Settings', 'sliders'],
  ['share', 'Share', 'share'],
];

async function workspaceView(id, tab) {
  const p = await store.open(id);
  clear(app);
  const body = h('main.ws-body');
  app.append(
    h('header.top.ws-top', [
      h('a.icon-btn', { href: '#/', title: 'All projects' }, icon('back')),
      h('div.ws-title', p.title || 'Untitled'),
      h('span.status.muted.small'),
      h('button.btn.btn-primary', { onclick: () => play() }, [icon('play'), 'Play']),
    ]),
    h('nav.tabs', TABS.map(([k, label, ic]) => h('a.tab' + (k === tab ? '.on' : ''), { href: '#/p/' + id + '/' + k }, [icon(ic, 18), h('span', label)]))),
    body
  );
  ({ story: storyTab, assets: assetsTab, cast: castTab, settings: settingsTab, share: shareTab }[tab] || storyTab)(body, p);
  if (pendingReport && pendingReport.id === id) {
    showReport(pendingReport.report);
    pendingReport = null;
  }
}

const SNIPPETS = [
  ['Background', 'scene park with fade'],
  ['Character', 'show mika happy at center with dissolve'],
  ['Dialogue', 'Mika: Hello!'],
  ['Narration', 'The wind picked up.'],
  ['Choice', 'choice "What do you do?"\n  "Go left":\n    jump left_path\n  "Go right":\n    Mika: Good idea.'],
  ['Music', 'music theme fade=2'],
  ['Sound', 'sound door'],
  ['Weather', 'weather rain'],
  ['Shake / flash', 'shake\nflash white'],
  ['Ask a name', 'input player_name "What\'s your name?" default="Alex"'],
  ['Variable', 'set friendship += 1'],
  ['If', 'if friendship >= 2:\n  Mika: We\'re real friends now!\nelse:\n  Mika: See you around.'],
  ['Label & jump', 'label next_part\njump next_part'],
  ['Video', 'video intro'],
  ['End', 'end "THE END"'],
];

function storyTab(body, p) {
  let cur = p.scripts[0];
  const ta = h('textarea.code', { spellcheck: false, autocapitalize: 'off', autocomplete: 'off' });
  ta.value = cur.text;
  const probs = h('div.problems');
  const files = select(
    p.scripts.map((s) => [s.id, s.name]),
    cur.id,
    (v) => {
      cur = p.scripts.find((s) => s.id === v);
      ta.value = cur.text;
      check();
    }
  );
  const check = debounce(() => {
    let issues = [];
    try {
      const r = P.compileProject(p);
      issues = r.program.issues.concat(r.issues).filter((i) => i.severity !== 'info');
    } catch (e) {
      issues = [{ severity: 'error', message: e.message, line: 0 }];
    }
    clear(probs);
    if (!issues.length) return probs.append(h('div.ok.small', [icon('check', 16), ' No problems']));
    for (const i of issues.slice(0, 50))
      probs.append(h('button.problem.' + i.severity, { onclick: () => jumpTo(i.line) }, [icon(i.severity === 'error' ? 'alert' : 'info', 16), h('span', (i.line ? 'Line ' + i.line + ': ' : '') + i.message)]));
  }, 450);
  const jumpTo = (line) => {
    const lines = ta.value.split('\n');
    const start = lines.slice(0, Math.max(0, line - 1)).reduce((n, l) => n + l.length + 1, 0);
    ta.focus();
    ta.setSelectionRange(start, start + (lines[line - 1] || '').length);
    ta.scrollTop = Math.max(0, (line - 5) * 22);
  };
  ta.addEventListener('input', () => {
    store.change('scripts', () => (cur.text = ta.value));
    check();
  });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
      ta.dispatchEvent(new Event('input'));
    } else if (e.key === 'Enter') {
      // keep the indentation of the line above (and indent after a ':')
      const before = ta.value.slice(0, ta.selectionStart);
      const lineText = before.slice(before.lastIndexOf('\n') + 1);
      const ind = /^\s*/.exec(lineText)[0] + (/:\s*$/.test(lineText) ? '  ' : '');
      if (ind) {
        e.preventDefault();
        ta.setRangeText('\n' + ind, ta.selectionStart, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input'));
      }
    }
  });
  const insert = () =>
    dialog({
      title: 'Insert',
      body: h(
        'div.snippets',
        SNIPPETS.map(([label, code]) =>
          h('button.snippet', { 'data-close': '1', onclick: () => putSnippet(code) }, [h('b', label), h('code', code.split('\n')[0])])
        )
      ),
      actions: [{ label: 'Close' }],
    });
  const putSnippet = (code) => {
    const pos = ta.selectionStart;
    const before = ta.value.slice(0, pos);
    const lineStart = before.lastIndexOf('\n') + 1;
    const ind = /^\s*/.exec(before.slice(lineStart))[0];
    const text = (before.slice(lineStart).trim() ? '\n' + ind : '') + code.split('\n').join('\n' + ind) + '\n' + ind;
    ta.focus();
    ta.setRangeText(text, pos, ta.selectionEnd, 'end');
    ta.dispatchEvent(new Event('input'));
    document.querySelectorAll('.scrim').forEach((s) => s.querySelector('.dlg-x') && s.querySelector('.dlg-x').click());
  };
  const playHere = () => {
    const before = ta.value.slice(0, ta.selectionStart).split('\n').reverse();
    const lab = before.map((l) => /^\s*label\s+([\p{L}_][\p{L}\p{N}_]*)/u.exec(l)).find(Boolean);
    play(lab ? lab[1] : undefined);
  };
  const addFile = async () => {
    const name = await promptDialog('Name of the new script file', { value: 'chapter ' + (p.scripts.length + 1) });
    if (!name) return;
    const s = { id: P.uid('s'), name: P.cleanAssetName(name) || 'chapter', text: '# ' + name + '\n' };
    store.change('scripts', () => p.scripts.push(s));
    storyTab(clear(body) || body, p);
  };
  body.append(
    h('div.bar', [
      p.scripts.length > 1 ? files : null,
      h('button.btn', { onclick: insert }, [icon('plus'), 'Insert']),
      h('button.btn', { onclick: playHere, title: 'Play from the label above the cursor' }, [icon('play'), 'Play from here']),
      h('button.btn.btn-ghost', { onclick: addFile }, [icon('file'), 'New file']),
    ]),
    h('div.editor', [ta]),
    probs
  );
  check();
}

function assetsTab(body, p) {
  const grid = h('div.grid.assets');
  const render = async () => {
    clear(grid);
    if (!p.assets.length) grid.append(h('p.muted', 'No files yet. Add pictures, music, sounds or videos — name them the way your script uses them, like “park night” or “mika happy”.'));
    for (const a of p.assets) {
      const thumb = h('div.thumb');
      if (a.type === 'image') thumb.append(h('img', { src: await store.assetURL(a), alt: '' }));
      else thumb.append(icon(a.type === 'audio' ? 'music' : a.type === 'video' ? 'video' : 'file', 34));
      const cat = (P.CATEGORIES[a.type] || []).find((c) => c[0] === a.category);
      grid.append(h('button.asset', { onclick: () => assetDialog(p, a, render) }, [thumb, h('div.asset-name', a.name), h('div.muted.small', cat ? cat[1] : a.type)]));
    }
  };
  const add = async (list) => {
    if (!list.length) return;
    await withBusy('Adding files…', (b) => store.addFiles(list, { onProgress: (i, n, name) => b.set('Adding ' + name, i / n) }));
    render();
  };
  body.append(
    h('div.bar', [
      h('button.btn.btn-primary', { onclick: async () => add(await pickFiles({ accept: 'image/*,audio/*,video/*,.ttf,.otf,.woff,.woff2,.html,.css,.js' })) }, [icon('upload'), 'Add files']),
      h('span.muted.small', 'Drop files anywhere here. The name is what the script uses: “scene park night”, “show mika happy”, “music theme”.'),
    ]),
    grid
  );
  dropFiles(body, add);
  render();
}

async function assetDialog(p, a, done) {
  const name = textInput({ value: a.name });
  const cats = P.CATEGORIES[a.type] || [];
  let cat = a.category;
  const url = await store.assetURL(a);
  const preview = a.type === 'image' ? h('img.preview', { src: url, alt: '' }) : a.type === 'audio' ? h('audio', { src: url, controls: true }) : a.type === 'video' ? h('video.preview', { src: url, controls: true }) : null;
  dialog({
    title: a.name,
    body: h('div', [preview, field('Name used in the script', name, 'Use it like: ' + P.scriptUsage(a)), cats.length ? field('Kind', select(cats, cat, (v) => (cat = v))) : null]),
    actions: [
      {
        label: 'Delete',
        kind: 'danger',
        fn: async () => {
          if (!(await confirmDialog('Delete “' + a.name + '”?', { danger: true, ok: 'Delete' }))) return false;
          await store.removeAsset(a);
          done();
        },
      },
      {
        label: 'Save',
        kind: 'primary',
        fn: () => {
          const n = P.cleanAssetName(name.value);
          if (!n) return false;
          const taken = new Set(p.assets.filter((x) => x !== a && x.type === a.type).map((x) => x.name));
          store.change('assets', () => {
            a.name = P.uniqueName(n, taken);
            a.category = cat;
          });
          done();
        },
      },
    ],
  });
}

function castTab(body, p) {
  const list = h('div.cast');
  const render = () => {
    clear(list);
    if (!p.characters.length) list.append(h('p.muted', 'No characters yet. People who speak in your script get a name box automatically; add them here to give them a colour and voice.'));
    for (const c of p.characters) {
      list.append(
        h('div.cast-row', [
          colorPicker(c.color || '#8b7cf6', (v) => store.change('characters', () => (c.color = v))),
          field('Name', textInput({ value: c.name, oninput: (e) => store.change('characters', () => (c.name = e.target.value)) })),
          field('Script id', h('code.cid', c.id)),
          field('Voice', select([['', 'None']].concat(NV.BLIPS.map((b) => [b, b])), c.blip || '', (v) => store.change('characters', () => (c.blip = v)))),
          h('button.icon-btn', { title: 'Remove', onclick: async () => (await confirmDialog('Remove ' + c.name + '?')) && (store.change('characters', () => p.characters.splice(p.characters.indexOf(c), 1)), render()) }, icon('trash')),
        ])
      );
    }
  };
  const add = async () => {
    const name = await promptDialog('Character name', { placeholder: 'Mika' });
    if (!name) return;
    let id = P.idFromName(name).replace(/_/g, '') || 'char';
    const taken = new Set(p.characters.map((c) => c.id));
    for (let k = 2; taken.has(id); k++) id = id.replace(/\d+$/, '') + k;
    store.change('characters', () => p.characters.push({ id, name, color: '#8b7cf6', blip: 'soft' }));
    render();
  };
  body.append(h('div.bar', [h('button.btn.btn-primary', { onclick: add }, [icon('plus'), 'Add character']), h('span.muted.small', 'Pictures named “<script id> <mood>” (like “mika happy”) belong to that character.')]), list);
  render();
}

function settingsTab(body, p) {
  const s = p.settings;
  s.warning = s.warning || { enabled: false, title: '', text: '' };
  const set = (fn) => store.change('settings', fn);
  const imgs = [['', 'None']].concat(p.assets.filter((a) => a.type === 'image').map((a) => [a.name, a.name]));
  const tracks = [['', 'None']].concat(p.assets.filter((a) => a.type === 'audio').map((a) => [a.name, a.name]));
  const res = P.RESOLUTIONS.find((r) => r.w === s.width && r.h === s.height);
  body.append(
    h('div.form', [
      h('h3', 'Game'),
      field('Title', textInput({ value: p.title, oninput: (e) => store.change('meta', () => (p.title = e.target.value)) })),
      field('Author', textInput({ value: p.author || '', oninput: (e) => store.change('meta', () => (p.author = e.target.value)) })),
      field('Screen', select(P.RESOLUTIONS.map((r) => [r.id, r.label + ' — ' + r.hint]), res ? res.id : '1920x1080', (v) => set(() => Object.assign(s, (({ w, h: hh }) => ({ width: w, height: hh }))(P.RESOLUTIONS.find((r) => r.id === v)))))),
      field('Look', select(P.THEMES.map((t) => [t.id, t.label + ' — ' + t.hint]), s.theme.preset, (v) => set(() => (s.theme.preset = v)))),
      field('Accent colour', colorPicker(s.theme.accent, (v) => set(() => (s.theme.accent = v)))),
      field('Font', select(P.FONTS, s.theme.font, (v) => set(() => (s.theme.font = v)))),
      h('h3', 'Title screen'),
      field('Background', select(imgs, s.title.background, (v) => set(() => (s.title.background = v)))),
      field('Music', select(tracks, s.title.music, (v) => set(() => (s.title.music = v)))),
      h('h3', 'Content warning'),
      h('p.muted.small', 'Shown once before the title screen — for mature themes or adult content.'),
      field('', toggle(s.warning.enabled, (v) => set(() => (s.warning.enabled = v)), 'Show a content warning')),
      field('Heading', textInput({ value: s.warning.title, placeholder: 'Content warning', oninput: (e) => set(() => (s.warning.title = e.target.value)) })),
      field('Text', textArea({ value: s.warning.text, placeholder: 'This game contains… It is intended for adults (18+).', oninput: (e) => set(() => (s.warning.text = e.target.value)) })),
      h('h3', 'Android app'),
      field('App name', textInput({ value: s.android.appName, placeholder: p.title, oninput: (e) => set(() => (s.android.appName = e.target.value)) })),
      field('App ID', textInput({ value: s.android.packageId || P.packageIdFor(p), oninput: (e) => set(() => (s.android.packageId = e.target.value.trim())) }), 'Like com.yourname.mygame — keep it the same for every update.'),
      field('Version', textInput({ value: s.android.versionName || p.version || '1.0', oninput: (e) => set(() => (s.android.versionName = e.target.value)) }), 'Raise the build number below each time you publish an update.'),
      field('Build number', textInput({ type: 'number', value: String(s.android.versionCode || 1), oninput: (e) => set(() => (s.android.versionCode = Math.max(1, parseInt(e.target.value, 10) || 1))) })),
      field('Screen rotation', select([['auto', 'Follow the game (recommended)'], ['landscape', 'Always sideways'], ['portrait', 'Always upright']], s.android.orientation, (v) => set(() => (s.android.orientation = v)))),
    ])
  );
}

function shareTab(body, p) {
  const name = safeFileName(p.title);
  const run = (label, fn, file) => () =>
    withBusy(label, async (b) => {
      const { program, issues } = P.compileProject(p);
      const errors = program.issues.concat(issues).filter((i) => i.severity === 'error');
      if (errors.length) throw new Error('Fix the script problems first (Story tab): ' + errors[0].message);
      const blob = await fn((m, f) => b.set(m, f));
      download(blob, file);
      toast('Saved ' + file, { kind: 'ok' });
    });
  const apk = async (progress) => {
    if (!p.settings.android.packageId) store.change('settings', () => (p.settings.android.packageId = P.packageIdFor(p)));
    const key = await getSigningKey(store.db, true);
    return buildApk(store, p, key, progress);
  };
  const card = (ic, title, text, buttons) => h('section.share-card', [h('div.share-ic', icon(ic, 26)), h('div', [h('h3', title), h('p.muted', text), h('div.row', buttons)])]);
  body.append(
    h('div.share', [
      card('phone', 'Android app', 'An .apk you can install on any Android phone or tablet, share with friends, or upload to itch.io. Open it on the phone and allow installing from this source.', [
        h('button.btn.btn-primary', { onclick: run('Building the Android app…', apk, name + '.apk') }, [icon('download'), 'Download .apk']),
        h('button.btn.btn-ghost', { onclick: () => exportKeyBackup(store.db).then((b) => download(b, 'novella-signing-key.json'), fail) }, [icon('key'), 'Back up signing key']),
        h('button.btn.btn-ghost', { onclick: async () => { const [f] = await pickFiles({ accept: '.json', multiple: false }); if (f) importKeyBackup(store.db, f).then(() => toast('Signing key restored', { kind: 'ok' }), fail); } }, [icon('upload'), 'Restore key']),
      ]),
      h('p.note.small', 'Updates only install over the old version when they are signed with the same key, so back it up once and keep it safe. Google Play needs an Android App Bundle and does not allow sexually explicit content; itch.io and direct downloads are fine for adult games marked 18+.'),
      card('globe', 'Web game', 'A folder (zip) to upload to itch.io, GitHub Pages or any web host. Players can install it like an app.', [
        h('button.btn.btn-primary', { onclick: run('Building the web game…', (pr) => exportWebZip(store, p, pr), name + '-web.zip') }, [icon('download'), 'Download .zip']),
      ]),
      card('file', 'Single file', 'One .html file with everything inside. Send it to anyone — it plays offline in any browser.', [
        h('button.btn', { onclick: run('Building the file…', (pr) => exportSingleHtml(store, p, pr), name + '.html') }, [icon('download'), 'Download .html']),
      ]),
      card('folder', 'Backup', 'Your whole project — script, pictures and sounds — to keep safe or move to another device.', [
        h('button.btn', { onclick: () => withBusy('Saving…', () => store.exportBackup(p)).then((b) => b && download(b, name + '.novella')) }, [icon('download'), 'Save backup']),
      ]),
    ])
  );
}

// ------------------------------------------------------------------ play

async function play(label) {
  const p = store.project;
  if (!p) return;
  const { data } = await collectGame(store, p, 'preview');
  const frame = h('iframe.player-frame', { src: 'play.html', allow: 'autoplay; fullscreen', title: 'Game preview' });
  const wrap = h('div.player', [frame, h('button.player-close', { title: 'Close (Esc)', onclick: () => close() }, icon('x'))]);
  let popLayer = null;
  const onMsg = (e) => {
    const m = e.data;
    if (!m || m.novella !== 1 || e.source !== frame.contentWindow) return;
    if (m.type === 'ready')
      frame.contentWindow.postMessage({ novella: 1, type: 'start', data, opts: { dev: true, autostart: !!label, warp: label ? { label } : undefined, saveId: 'preview-' + p.id, noFullscreen: true } }, location.origin);
    else if (m.type === 'quit') close();
    else if (m.type === 'event' && m.detail && m.detail.event === 'error') toast((m.detail.data && m.detail.data.message) || 'Script error', { kind: 'err', ms: 6000 });
  };
  const onKey = (e) => e.key === 'Escape' && e.target === document.body && close();
  function close(fromLayer) {
    removeEventListener('message', onMsg);
    removeEventListener('keydown', onKey);
    wrap.remove();
    if (!fromLayer && popLayer) popLayer();
  }
  addEventListener('message', onMsg);
  addEventListener('keydown', onKey);
  document.body.append(wrap);
  popLayer = pushLayer(() => close(true));
  frame.focus();
}

// ------------------------------------------------------------------ start

(async () => {
  try {
    store = await Store.open();
  } catch (e) {
    app.textContent = 'This browser cannot store projects (' + e.message + '). Try Chrome, Edge, Firefox or Safari, outside private mode.';
    return;
  }
  store.addEventListener('status', (e) => {
    const el = document.querySelector('.status');
    if (el) el.textContent = { unsaved: 'Editing…', saving: 'Saving…', saved: 'Saved', error: 'Not saved!' }[e.detail] || '';
  });
  addEventListener('hashchange', route);
  route();
})();
