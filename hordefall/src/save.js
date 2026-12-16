// Persistent progress: gears, survivors, bunker perks, skill trees, special cards and the deck,
// records and settings.
import { HEROES, heroTree } from './data.js';
import { SPECIAL, SPECIAL_MAX_LV, DECK_BASE, DECK_MAX, deckPts, SHOP_SIZE, PRESETS } from './specials.js';
import { MAPS, MAP } from './maps.js';

const KEY = 'hordefall_save';
// Version 1 lived under this key and called gears "scrap". It is read once to migrate and is
// left in place as a backup.
const OLD_KEY = 'hordefall_save_v1';

const defaults = () => ({
  v: 2, gears: 0, unlocked: ['sarge'], hero: 'sarge', perks: {},
  trees: {}, cards: { medic: 1 }, deck: ['medic'], deckCap: DECK_BASE, shop: { stock: [], free: 1, paid: 0 }, presets: [null, null, null],
  // heroRec: each survivor's best wave since 1.1.1, which the new-best gear bonus is measured from
  best: { wave: 0, kills: 0, time: 0, level: 0 }, heroBest: {}, heroRec: {}, runs: 0, totalKills: 0,
  // the map picked on the menu; records on every map but the city (1.5)
  map: 'city', maps: {},
  settings: { quality: 'auto', music: true, sfx: true, vibe: true, nums: true, fps: false },
});

const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));

function sanitize(d) {
  const def = defaults();
  const data = {
    ...def, ...d,
    best: { ...def.best, ...(isObj(d.best) ? d.best : {}) },
    settings: { ...def.settings, ...(isObj(d.settings) ? d.settings : {}) },
    perks: isObj(d.perks) ? { ...d.perks } : {},
    heroBest: isObj(d.heroBest) ? { ...d.heroBest } : {},
    heroRec: {},
  };
  if (isObj(d.heroRec)) for (const h of HEROES) { const w = int(d.heroRec[h.id], 0, 9999); if (w) data.heroRec[h.id] = w; }
  // maps (1.5): the picked map, and each other map's own records
  data.map = MAP[d.map] ? d.map : 'city';
  data.maps = {};
  for (const m of MAPS) {
    if (m.id === 'city') continue;
    const src = isObj(d.maps) && isObj(d.maps[m.id]) ? d.maps[m.id] : {};
    const rec = { best: { ...def.best }, heroBest: {}, heroRec: {} };
    if (isObj(src.best)) for (const k in rec.best) rec.best[k] = int(src.best[k], 0, 1e9);
    for (const h of HEROES) {
      const a = int(isObj(src.heroRec) ? src.heroRec[h.id] : 0, 0, 9999); if (a) rec.heroRec[h.id] = a;
      const b = int(isObj(src.heroBest) ? src.heroBest[h.id] : 0, 0, 9999); if (b) rec.heroBest[h.id] = b;
    }
    data.maps[m.id] = rec;
  }
  // v1 -> v2: scrap became gears
  data.gears = int(typeof d.gears === 'number' ? d.gears : d.scrap, 0, 1e9);
  delete data.scrap;
  data.v = 2;
  if (!Array.isArray(data.unlocked)) data.unlocked = [];
  data.unlocked = [...new Set(['sarge', ...data.unlocked.filter((id) => HEROES.some((h) => h.id === id))])];
  // skill trees: known nodes only, ranks within range
  const trees = {};
  for (const h of HEROES) {
    const t = isObj(d.trees) && isObj(d.trees[h.id]) ? d.trees[h.id] : {};
    const clean = {};
    for (const n of heroTree(h)) { const r = int(t[n.id], 0, n.max); if (r) clean[n.id] = r; }
    trees[h.id] = clean;
  }
  data.trees = trees;
  // special cards owned: id -> level
  const cards = {};
  const srcCards = isObj(d.cards) ? d.cards : def.cards;
  for (const id in srcCards) if (SPECIAL[id]) { const lv = int(srcCards[id], 0, SPECIAL_MAX_LV); if (lv) cards[id] = lv; }
  data.cards = cards;
  data.deckCap = int(d.deckCap ?? DECK_BASE, DECK_BASE, DECK_MAX);
  // deck: owned cards only, no repeats, within deck power
  const deck = [];
  for (const id of Array.isArray(d.deck) ? d.deck : def.deck) {
    if (cards[id] && !deck.includes(id) && deckPts([...deck, id]) <= data.deckCap) deck.push(id);
  }
  data.deck = deck;
  // Black Market stock (1.4). Saves from 1.1 to 1.3 had one `deal` or three `deals`: their unsold
  // deals become the first deals of the new stock (main.js fills it when it is empty).
  const sh = isObj(d.shop) ? d.shop : {}, stock = [];
  const srcStock = Array.isArray(sh.stock) ? sh.stock
    : (Array.isArray(d.deals) ? d.deals : isObj(d.deal) ? [d.deal] : []).filter((x) => isObj(x) && !x.used).map((x) => ({ id: x.id, deal: true }));
  for (const x of srcStock) if (isObj(x) && SPECIAL[x.id] && !stock.some((y) => y.id === x.id) && stock.length < SHOP_SIZE) stock.push({ id: x.id, deal: !!x.deal, sold: !!x.sold });
  data.shop = { stock, free: int(sh.free ?? 1, 0, 1), paid: int(sh.paid ?? 0, 0, 99), fresh: !Array.isArray(sh.stock) };
  delete data.deals; delete data.deal;
  // saved loadouts: card ids only; whether they are owned is checked when a preset is loaded
  const presets = [];
  for (let i = 0; i < PRESETS; i++) {
    const pr = Array.isArray(d.presets) ? d.presets[i] : null;
    presets.push(isObj(pr) && Array.isArray(pr.deck) ? { deck: [...new Set(pr.deck.filter((id) => SPECIAL[id]))] } : null);
  }
  data.presets = presets;
  return data;
}

export function createSave() {
  let data = defaults();
  try {
    const raw = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
    if (raw) data = sanitize(JSON.parse(raw));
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
