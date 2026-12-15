/* Rampart Rumble — persistence. localStorage behind try/catch with an in-memory fallback
   (private mode, file:// quirks, quota). One versioned key holds settings + progress. */
'use strict';

RR.Store = (function () {
  const mem = {};
  let ok = false;
  try { const k = '__rr_probe__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); ok = true; } catch (e) { ok = false; }
  return {
    get persistent() { return ok; },
    get(key, def) {
      let raw = null;
      try { raw = ok ? localStorage.getItem(key) : null; } catch (e) { ok = false; }
      if (raw === null || raw === undefined) raw = mem[key];
      if (raw === null || raw === undefined) return def;
      try { return JSON.parse(raw); } catch (e) { return def; }
    },
    set(key, val) {
      const s = JSON.stringify(val);
      mem[key] = s;
      if (ok) { try { localStorage.setItem(key, s); } catch (e) { ok = false; } }
    },
    remove(key) { delete mem[key]; if (ok) { try { localStorage.removeItem(key); } catch (e) { ok = false; } } },
  };
})();

RR.Settings = (function () {
  const KEY = 'rampartRumble.v1.settings';
  const DEFAULTS = {
    master: 80, music: 70, sfx: 85,          // volumes 0..100
    shake: 100,                               // screen shake % (0..150)
    flashes: true,                            // full-screen flashes
    dmgNumbers: true,
    gore: 'red',                              // 'red' | 'goo' | 'off'
    difficulty: 'normal',                     // 'casual' | 'normal' | 'hard'
    friendlyFire: false,
    showFps: false,
    bindings: null,                           // custom key/pad bindings (null = defaults)
  };
  const S = {
    DEFAULTS,
    data: Object.assign({}, DEFAULTS),
    load() {
      const d = RR.Store.get(KEY, null);
      S.data = Object.assign({}, DEFAULTS, d && typeof d === 'object' ? d : {});
      return S.data;
    },
    save() { RR.Store.set(KEY, S.data); if (RR.Audio) RR.Audio.applyVolumes(); },
    reset() { S.data = Object.assign({}, DEFAULTS); S.save(); },
  };
  return S;
})();

/* Unlock flags earned in play (secret gear, codex pages). Shared by every save slot. */
RR.Unlocks = (function () {
  const KEY = 'rampartRumble.v1.unlocks';
  let set = null;
  function load() {
    if (!set) { const a = RR.Store.get(KEY, []); set = new Set(Array.isArray(a) ? a : []); }
    return set;
  }
  return {
    has(flag) { return load().has(flag); },
    /** returns true the first time a flag is earned */
    add(flag) { if (load().has(flag)) return false; set.add(flag); RR.Store.set(KEY, [...set]); return true; },
    all() { return [...load()]; },
  };
})();
