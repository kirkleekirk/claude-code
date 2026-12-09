// The Studio's project store. Projects and their files live in IndexedDB on
// this device; changes are saved automatically a moment after each edit.
import { Database } from './lib/db.js';
import { ZipWriter, readZip } from './lib/zip.js';
import * as P from './project.js';
import { loadTemplate } from './templates.js';
import { optimizeImage, thumbnail, mediaDuration } from './lib/media.js';
import { analyzeImage, classifyImage } from './ai/vision.js';

const SAVE_DELAY = 450;

export class Store extends EventTarget {
  static async open() {
    const db = await Database.open();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return new Store(db);
  }

  constructor(db) {
    super();
    this.db = db;
    this.project = null;
    this.urls = new Map(); // assetId -> blob: URL
    this.saveTimer = 0;
    this.dirty = false;
    this.saving = null;
    addEventListener('pagehide', () => this.flush());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flush();
    });
  }

  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  // ---------------------------------------------------------------- projects

  list() {
    return this.db.listProjects();
  }

  async create(title = 'My Story') {
    const p = P.newProject(title);
    await this.db.putProject(p);
    return p;
  }

  async createFromTemplate(id) {
    const { project, files } = await loadTemplate(id);
    for (const [assetId, blob] of files) await this.db.putFile(project.id, assetId, blob);
    await this.db.putProject(project);
    await this._cover(project);
    return project;
  }

  /** Saves a project made elsewhere (story builder, import). files: Map(assetId -> Blob) */
  async adopt(project, files) {
    P.migrate(project);
    for (const [assetId, blob] of files) await this.db.putFile(project.id, assetId, blob);
    await this.db.putProject(project);
    await this._cover(project);
    return project;
  }

  async open(id) {
    if (this.project && this.project.id === id) return this.project;
    await this.close();
    const p = await this.db.getProject(id);
    if (!p) throw new Error('That project was not found on this device.');
    this.project = P.migrate(p);
    this.emit('open', this.project);
    return this.project;
  }

  async close() {
    await this.flush();
    for (const url of this.urls.values()) URL.revokeObjectURL(url);
    this.urls.clear();
    this.project = null;
  }

  async remove(id) {
    if (this.project && this.project.id === id) {
      clearTimeout(this.saveTimer);
      this.dirty = false;
      this.project = null;
    }
    await this.db.deleteProject(id);
  }

  async duplicate(id) {
    const src = (this.project && this.project.id === id) ? this.project : await this.db.getProject(id);
    if (this.project && this.project.id === id) await this.flush();
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = P.uid('p');
    copy.title = src.title + ' (copy)';
    copy.created = copy.updated = Date.now();
    for (const a of copy.assets) {
      const blob = await this.db.getFile(src.id, a.id);
      if (blob) await this.db.putFile(copy.id, a.id, blob);
    }
    await this.db.putProject(copy);
    return copy;
  }

  /**
   * Changes the open project: fn(project) mutates it. `what` tells views what
   * changed ('script', 'assets', 'characters', 'settings', 'meta').
   */
  change(what, fn) {
    const p = this.project;
    if (!p) return;
    if (fn) fn(p);
    p.updated = Date.now();
    this.dirty = true;
    this.emit('change', { what });
    this.emit('status', 'unsaved');
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), SAVE_DELAY);
  }

  async flush() {
    clearTimeout(this.saveTimer);
    if (!this.dirty || !this.project) return this.saving;
    this.dirty = false;
    const p = this.project;
    this.emit('status', 'saving');
    this.saving = this.db
      .putProject(p)
      .then(() => this.emit('status', this.dirty ? 'unsaved' : 'saved'))
      .catch((err) => {
        this.dirty = true;
        this.emit('status', 'error');
        this.emit('error', err);
      });
    return this.saving;
  }

  // ---------------------------------------------------------------- assets

  async assetBlob(asset, project = this.project) {
    const blob = await this.db.getFile(project.id, asset.id);
    if (!blob) return null;
    const type = P.MIME[asset.ext] || blob.type;
    return blob.type === type ? blob : new Blob([blob], { type });
  }

  /** A blob: URL for an asset of the open project (cached). */
  async assetURL(asset) {
    let url = this.urls.get(asset.id);
    if (url) return url;
    const blob = await this.assetBlob(asset);
    if (!blob) return '';
    url = URL.createObjectURL(blob);
    this.urls.set(asset.id, url);
    return url;
  }

  cachedURL(asset) {
    return this.urls.get(asset.id) || '';
  }

  async allAssetURLs() {
    await Promise.all(this.project.assets.map((a) => this.assetURL(a)));
    return this.urls;
  }

  _dropURL(id) {
    const url = this.urls.get(id);
    if (url) URL.revokeObjectURL(url);
    this.urls.delete(id);
  }

  /**
   * Adds files to the open project. Pictures are looked at by the story
   * builder's vision to pick a category automatically.
   * Returns the new asset records.
   */
  async addFiles(files, { category = null, names = null, onProgress = null } = {}) {
    const p = this.project;
    const added = [];
    const speakers = p.characters.map((c) => c.name).concat(p.characters.map((c) => c.id));
    let i = 0;
    for (const file of files) {
      i++;
      if (onProgress) onProgress(i, files.length, file.name);
      const rec = await this.prepareFile(file, { category, speakers, portrait: p.settings.height > p.settings.width, name: names && names[i - 1] });
      if (!rec) continue;
      const taken = new Set(p.assets.filter((a) => a.type === rec.asset.type).map((a) => a.name));
      rec.asset.name = P.uniqueName(rec.asset.name, taken);
      await this.db.putFile(p.id, rec.asset.id, rec.blob);
      p.assets.push(rec.asset);
      added.push(rec.asset);
    }
    if (added.length) {
      this.change('assets');
      if (!p.cover && added.some((a) => a.type === 'image')) this.refreshCover();
    }
    return added;
  }

  /**
   * Turns a File into { asset, blob } without storing it (used by the
   * builder before a project exists). `vision` holds the picture analysis.
   */
  async prepareFile(file, { category = null, speakers = [], portrait = false, name = null } = {}) {
    const ext = P.extOf(file.name) || (file.type.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    const type = P.assetTypeFor(file);
    if (type === 'data') return null;
    let blob = file;
    const asset = { id: P.uid('a'), name: name || P.nameFromFile(file.name), type, category: '', ext, size: file.size, original: file.name };
    if (type === 'image') {
      try {
        const o = await optimizeImage(file, ext);
        blob = o.blob;
        asset.ext = o.ext;
        asset.w = o.w;
        asset.h = o.h;
        asset.size = blob.size;
      } catch (e) {
        /* keep the file as it is */
      }
      let features = null;
      try {
        features = await analyzeImage(blob);
      } catch (e) {
        features = null;
      }
      const guess = classifyImage(features, file.name, { speakers, portrait });
      asset.category = category || (guess.kind === 'sprite' ? 'sprite' : guess.kind === 'ui' ? 'ui' : guess.kind === 'cg' ? 'cg' : guess.kind === 'background' ? 'background' : 'other');
      asset.vision = {
        kind: guess.kind,
        confidence: guess.confidence,
        reason: guess.reason,
        character: guess.character,
        expression: guess.expression,
        tags: guess.tags,
        title: guess.title,
        accent: features && features.accent,
        brightness: features && Math.round(features.brightness * 100) / 100,
        bbox: features && features.bbox,
      };
    } else if (type === 'audio') {
      asset.category = category || guessAudioCategory(file.name);
      asset.duration = await mediaDuration(blob, 'audio').catch(() => 0);
      if (!category && asset.duration && asset.duration < 6 && asset.category === 'music') asset.category = 'sound';
    } else if (type === 'video') {
      asset.duration = await mediaDuration(blob, 'video').catch(() => 0);
    }
    return { asset, blob };
  }

  async replaceAsset(asset, file) {
    const rec = await this.prepareFile(file, { category: asset.category });
    if (!rec) throw new Error('That kind of file is not supported.');
    await this.db.putFile(this.project.id, asset.id, rec.blob);
    this._dropURL(asset.id);
    this.change('assets', () => {
      Object.assign(asset, { ext: rec.asset.ext, size: rec.asset.size, w: rec.asset.w, h: rec.asset.h, duration: rec.asset.duration, vision: rec.asset.vision, original: file.name });
    });
  }

  async removeAsset(asset) {
    await this.db.deleteFile(this.project.id, asset.id);
    this._dropURL(asset.id);
    this.change('assets', (p) => {
      p.assets = p.assets.filter((a) => a.id !== asset.id);
    });
  }

  async addBlobAsset(blob, props) {
    const asset = Object.assign({ id: P.uid('a'), size: blob.size }, props);
    await this.db.putFile(this.project.id, asset.id, blob);
    this.change('assets', (p) => p.assets.push(asset));
    return asset;
  }

  // ---------------------------------------------------------------- covers

  async refreshCover() {
    if (!this.project) return;
    await this._cover(this.project);
    this.change('meta');
  }

  async _cover(project) {
    const t = project.settings.title || {};
    const norm = (s) => String(s || '').toLowerCase();
    const imgs = project.assets.filter((a) => a.type === 'image');
    const pick =
      imgs.find((a) => norm(a.name) === norm(t.background)) ||
      imgs.find((a) => a.category === 'background') ||
      imgs.find((a) => a.category === 'cg') ||
      imgs[0];
    if (!pick) return;
    try {
      const blob = await this.db.getFile(project.id, pick.id);
      if (blob) project.cover = await thumbnail(blob, 480, 270);
    } catch (e) {
      /* no cover */
    }
    if (project !== this.project) await this.db.putProject(project);
  }

  // ---------------------------------------------------------------- backups

  /** A .novella backup: a ZIP with project.json and the files. */
  async exportBackup(project = this.project) {
    if (project === this.project) await this.flush();
    const zip = new ZipWriter();
    const copy = JSON.parse(JSON.stringify(project));
    for (const a of copy.assets) {
      a.file = 'files/' + a.id + '.' + (a.ext || 'bin');
      const blob = await this.db.getFile(project.id, a.id);
      if (blob) await zip.add(a.file, blob, { method: /^(png|jpe?g|webp|gif|mp3|ogg|m4a|mp4|webm|woff2?)$/.test(a.ext) ? 'store' : 'deflate' });
    }
    await zip.add('project.json', JSON.stringify(Object.assign({ app: 'novella', exported: Date.now() }, copy), null, 1), { method: 'deflate' });
    return zip.finish('application/zip').blob;
  }

  /** Restores a .novella backup (or a plain project.json) as a new project. */
  async importBackup(file) {
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    let project, zip = null;
    if (head[0] === 0x50 && head[1] === 0x4b) {
      zip = await readZip(file);
      if (!zip.has('project.json')) throw new Error('This ZIP is not a Novella backup (no project.json inside).');
      project = JSON.parse(await zip.text('project.json'));
    } else {
      try {
        project = JSON.parse(await file.text());
      } catch (e) {
        throw new Error('This file is not a Novella project.');
      }
    }
    if (!project || !Array.isArray(project.scripts)) throw new Error('This file is not a Novella project.');
    project.id = P.uid('p');
    project.created = Date.now();
    project.updated = Date.now();
    const files = new Map();
    for (const a of project.assets || []) {
      if (zip && a.file && zip.has(a.file)) files.set(a.id, await zip.blob(a.file, P.MIME[a.ext] || ''));
      delete a.file;
    }
    project.assets = (project.assets || []).filter((a) => files.has(a.id));
    delete project.app;
    delete project.exported;
    return this.adopt(project, files);
  }
}

export function guessAudioCategory(filename) {
  const w = String(filename).toLowerCase();
  if (/\b(sfx|se|sound|click|door|knock|step|footstep|bell|chime|ring|beep|hit|slap|crash|boom|bang|whoosh|pop|ding|buzz|thunder|gunshot|explosion|splash)\b/.test(w.replace(/[_\-.]/g, ' '))) return 'sound';
  if (/\b(voice|vo|line|dialog|dialogue)\b/.test(w.replace(/[_\-.]/g, ' '))) return 'voice';
  if (/\b(amb|ambience|ambient|ambiance|rain|wind|crowd|birds|forest|city|ocean|waves|room tone|cafe noise)\b/.test(w.replace(/[_\-.]/g, ' '))) return 'ambience';
  return 'music';
}
