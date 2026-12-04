// Level-up cards: survivor signature cards, gear weapons and universal stat boosts.
import { G } from './state.js';
import { HEROES, STAT_CARDS, HEAL_CARD, WEAPONS, MAX_WEAPONS, RARITY, RARITIES } from './data.js';
import { weightedPick } from './util.js';

function rollRarity(minIdx = 0, luck = 0) {
  const ws = RARITIES.map((r, i) => (i < minIdx ? 0 : RARITY[r].w * (i > 0 ? 1 + luck * i : 1)));
  let t = ws.reduce((a, b) => a + b, 0), r = Math.random() * t;
  for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; }
  return minIdx;
}

export function rollCards(p, n = 3, opts = {}) {
  const hero = HEROES.find((h) => h.id === p.def.id);
  const minR = opts.minRarity || 0;
  const luck = opts.luck || 0;
  const pool = [];
  // signature cards
  for (const c of hero.cards) {
    const taken = p.cards[c.id] || 0;
    if (taken < c.max) pool.push({ key: 'h:' + c.id, kind: 'hero', w: 1.25 + (opts.crate ? 1 : 0), def: c, taken });
  }
  // gear
  const owned = G.weapons.owned;
  for (const id of Object.keys(WEAPONS)) {
    const lv = G.weapons.level(id);
    if (lv >= 5) continue;
    if (lv === 0 && owned.length >= MAX_WEAPONS) continue;
    pool.push({ key: 'w:' + id, kind: 'weapon', w: lv > 0 ? 2.0 : (owned.length === 0 ? 1.6 : 0.85), id, lv });
  }
  // stats
  for (const s of STAT_CARDS) pool.push({ key: 's:' + s.id, kind: 'stat', w: s.id === 'multi' ? 0.5 : 0.72, def: s });
  if (p.hp < p.st.maxHp * 0.5) pool.push({ key: 'heal', kind: 'heal', w: 2.5, def: HEAL_CARD });

  const out = [];
  let guard = 0;
  while (out.length < n && pool.length && guard++ < 60) {
    const c = weightedPick(pool, (x) => x.w);
    pool.splice(pool.indexOf(c), 1);
    const card = build(c, p, minR, luck);
    if (card) out.push(card);
  }
  return out;
}

function build(c, p, minR, luck) {
  if (c.kind === 'hero') {
    return { key: c.key, kind: 'hero', rarity: 'hero', label: 'Signature', name: c.def.name, icon: c.def.icon, desc: c.def.desc,
      pips: c.def.max > 1 ? { max: c.def.max, have: c.taken } : null,
      apply: () => { c.def.apply(p); p.cards[c.def.id] = (p.cards[c.def.id] || 0) + 1; } };
  }
  if (c.kind === 'weapon') {
    const def = WEAPONS[c.id], next = c.lv + 1;
    return { key: c.key, kind: 'weapon', rarity: 'weapon', label: c.lv === 0 ? 'New gear' : `Gear  ·  Level ${next}`, name: def.name, icon: def.icon,
      desc: c.lv === 0 ? def.desc : def.lv[next - 1].text, isNew: c.lv === 0, pips: { max: 5, have: c.lv },
      apply: () => { G.weapons.add(c.id); } };
  }
  if (c.kind === 'heal') {
    return { key: c.key, kind: 'heal', rarity: 'common', label: 'Supplies', name: c.def.name, icon: c.def.icon, desc: c.def.desc(), apply: () => c.def.apply(p) };
  }
  const s = c.def;
  let ri = rollRarity(Math.max(minR, s.minRarity || 0), luck);
  const v = s.vals[ri];
  if (!v && s.id === 'multi') return null;
  const rarity = RARITIES[ri];
  return { key: c.key, kind: 'stat', rarity, label: RARITY[rarity].name, name: s.name, icon: s.icon, desc: s.desc(v),
    apply: () => { s.apply(p, v); p.cards[s.id] = (p.cards[s.id] || 0) + 1; } };
}
