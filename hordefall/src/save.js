// Persistent progress (scrap, unlocked survivors, bunker perks, records, settings).
const KEY = 'hordefall_save_v1';

const defaults = () => ({
  v: 1, scrap: 0, unlocked: ['sarge'], hero: 'sarge', perks: {},
  best: { wave: 0, kills: 0, time: 0, level: 0 }, heroBest: {}, runs: 0, totalKills: 0,
  settings: { quality: 'auto', music: true, sfx: true, vibe: true, nums: true, fps: false },
});

export function createSave() {
  let data = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const def = defaults();
      data = { ...def, ...d, best: { ...def.best, ...(d.best || {}) }, settings: { ...def.settings, ...(d.settings || {}) }, perks: { ...(d.perks || {}) } };
      if (!Array.isArray(data.unlocked) || !data.unlocked.includes('sarge')) data.unlocked = ['sarge', ...(Array.isArray(data.unlocked) ? data.unlocked : [])];
    }
  } catch (e) { data = defaults(); }

  const S = {
    data,
    write() { try { localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { /* storage unavailable: progress lives for this session */ } },
    reset() {
      const settings = S.data.settings;
      S.data = defaults(); S.data.settings = settings;
      S.write();
      return S.data;
    },
  };
  return S;
}
