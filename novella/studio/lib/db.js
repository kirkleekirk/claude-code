// IndexedDB storage for the Studio: projects, asset files (Blobs) and settings.
// Everything stays on the device (works offline, nothing is uploaded).

const DB_NAME = 'novella-studio';
const DB_VERSION = 1;

function req(r) {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

export class Database {
  static async open() {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    const db = await req(open);
    return new Database(db);
  }

  constructor(db) {
    this.db = db;
  }

  _store(name, mode = 'readonly') {
    const tx = this.db.transaction(name, mode);
    return { tx, store: tx.objectStore(name) };
  }

  async listProjects() {
    const { store } = this._store('projects');
    const all = await req(store.getAll());
    return all.sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }

  async getProject(id) {
    const { store } = this._store('projects');
    return (await req(store.get(id))) || null;
  }

  async putProject(project) {
    const { tx, store } = this._store('projects', 'readwrite');
    store.put(project);
    await done(tx);
  }

  async deleteProject(id) {
    const tx = this.db.transaction(['projects', 'files'], 'readwrite');
    tx.objectStore('projects').delete(id);
    tx.objectStore('files').delete(IDBKeyRange.bound(id + '/', id + '/￿'));
    await done(tx);
  }

  async putFile(projectId, assetId, blob) {
    const { tx, store } = this._store('files', 'readwrite');
    store.put(blob, projectId + '/' + assetId);
    await done(tx);
  }

  async getFile(projectId, assetId) {
    const { store } = this._store('files');
    return (await req(store.get(projectId + '/' + assetId))) || null;
  }

  async deleteFile(projectId, assetId) {
    const { tx, store } = this._store('files', 'readwrite');
    store.delete(projectId + '/' + assetId);
    await done(tx);
  }

  async getMeta(key, fallback = null) {
    const { store } = this._store('meta');
    const v = await req(store.get(key));
    return v === undefined ? fallback : v;
  }

  async setMeta(key, value) {
    const { tx, store } = this._store('meta', 'readwrite');
    store.put(value, key);
    await done(tx);
  }
}
