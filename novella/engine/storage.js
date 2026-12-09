// Saves, preferences and "persistent" data. Uses localStorage (one namespace
// per game) and falls back to memory when storage is blocked or full.
(function (G) {
  'use strict';
  const NV = G.Novella;

  class Storage {
    constructor(gameId, opts = {}) {
      this.prefix = 'novella:' + String(gameId || 'game') + ':';
      this.mem = new Map();
      this.ls = null;
      this.lastError = null;
      if (!opts.memory) {
        try {
          const ls = G.localStorage;
          const k = this.prefix + '__test';
          ls.setItem(k, '1');
          ls.removeItem(k);
          this.ls = ls;
        } catch (e) {
          this.ls = null;
        }
      }
    }

    get persistentStorage() {
      return !!this.ls;
    }

    _get(k) {
      if (this.ls) {
        try {
          const v = this.ls.getItem(this.prefix + k);
          if (v != null) return v;
        } catch (e) {
          /* fall through to memory */
        }
      }
      return this.mem.has(k) ? this.mem.get(k) : null;
    }

    _set(k, v) {
      this.mem.set(k, v);
      if (!this.ls) return true;
      try {
        this.ls.setItem(this.prefix + k, v);
        return true;
      } catch (e) {
        this.lastError = e;
        return false;
      }
    }

    _del(k) {
      this.mem.delete(k);
      if (this.ls) {
        try {
          this.ls.removeItem(this.prefix + k);
        } catch (e) {
          /* ignore */
        }
      }
    }

    read(k, def = null) {
      const raw = this._get(k);
      if (raw == null) return def;
      try {
        return JSON.parse(raw);
      } catch (e) {
        return def;
      }
    }

    /** Returns false when the browser refused (usually: storage full). */
    write(k, value) {
      return this._set(k, JSON.stringify(value));
    }

    remove(k) {
      this._del(k);
    }

    // ------------------------------------------------------------ saves

    index() {
      const idx = this.read('saves', {});
      return idx && typeof idx === 'object' ? idx : {};
    }

    /** [{ slot, meta }] newest first. */
    listSaves() {
      const idx = this.index();
      return Object.keys(idx)
        .map((slot) => ({ slot, meta: idx[slot] }))
        .sort((a, b) => (b.meta.time || 0) - (a.meta.time || 0));
    }

    hasSave(slot) {
      return !!this.index()[slot];
    }

    /** save: { meta, state }. Returns false if it could not be stored. */
    writeSave(slot, save) {
      const ok = this.write('save:' + slot, save.state);
      if (!ok) return false;
      const idx = this.index();
      idx[slot] = save.meta;
      return this.write('saves', idx);
    }

    readSave(slot) {
      const meta = this.index()[slot];
      const state = this.read('save:' + slot, null);
      if (!meta || !state) return null;
      return { meta, state };
    }

    deleteSave(slot) {
      const idx = this.index();
      delete idx[slot];
      this.write('saves', idx);
      this._del('save:' + slot);
    }

    latestSave() {
      const all = this.listSaves();
      return all.length ? all[0] : null;
    }

    /** Removes every save, preference and persistent value of this game. */
    clearAll() {
      const keys = [...this.mem.keys()];
      if (this.ls) {
        try {
          for (let i = 0; i < this.ls.length; i++) {
            const k = this.ls.key(i);
            if (k && k.startsWith(this.prefix)) keys.push(k.slice(this.prefix.length));
          }
        } catch (e) {
          /* ignore */
        }
      }
      for (const k of new Set(keys)) this._del(k);
    }
  }

  NV.Storage = Storage;
})(globalThis);
