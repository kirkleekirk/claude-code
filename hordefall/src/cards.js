// Run cards: survivor signature cards, weapons, universal stat boosts, special cards from the
// player's deck and strains. They are dealt in sets of one kind (see rollSet).
import { G } from './state.js';
import { STAT_CARDS, HEAL_CARD, WEAPONS, RARITY, RARITIES } from './data.js';
import { SPECIAL } from './specials.js';
import { strainCards, mutateCard } from './strains.js';
import { weightedPick } from './util.js';

function rollRarity(minIdx = 0, luck = 0) {
  const ws = RARITIES.map((r, i) => (i < minIdx ? 0 : RARITY[r].w * (i > 0 ? 1 + luck * i : 1)));
  let t = ws.reduce((a, b) => a + b, 0), r = Math.random() * t;
  for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; }
  return minIdx;
}

// deck cards brought into this run that have not been picked yet. START cards were applied when
// the run began, and survivor specials only turn up for their own survivor.
export const deckLeft = (p) => (G.run ? G.run.deck.filter((id) => {
  const c = SPECIAL[id];
  return c && !c.start && !p.specials[id] && (!c.hero || c.hero === p.def.id);
}) : []);

// ---- pools: one per kind of card ----
function heroPool(p, crate) {
  const out = [];
  for (const c of p.heroCards) {
    const taken = p.cards[c.id] || 0;
    if (taken < c.max) out.push({ key: 'h:' + c.id, kind: 'hero', w: (c.mastery ? 1.0 : 1.25) + (crate ? 1 : 0), def: c, taken });
  }
  return out;
}
// weapons. New ones share the weight 7 weapons had, so more weapons do not crowd out other cards.
// Black Market weapons only join from the deck, but level up like any other once they are in.
function weaponPool(p) {
  const out = [], regular = G.weapons.regular();
  const ids = Object.keys(WEAPONS), share = 7 / ids.filter((id) => !WEAPONS[id].deck).length;
  for (const id of ids) {
    const lv = G.weapons.level(id);
    if (lv >= 5) continue;
    if (lv === 0 && (WEAPONS[id].deck || regular >= p.maxWeapons)) continue;
    out.push({ key: 'w:' + id, kind: 'weapon', w: lv > 0 ? 2.0 : (regular === 0 ? 1.6 : 0.85) * share, id, lv });
  }
  return out;
}
// weapon evolutions: a level 5 weapon plus its catalyst stat card
function evoPool(p) {
  const out = [];
  for (const w of G.weapons.owned) {
    const ev = WEAPONS[w.id].evo;
    if (ev && w.lv === 5 && !w.evo && p.cards[ev.needs]) out.push({ key: 'e:' + w.id, kind: 'evo', id: w.id });
  }
  return out;
}
function statPool(p) {
  const out = STAT_CARDS.map((s) => ({ key: 's:' + s.id, kind: 'stat', w: s.id === 'multi' ? 0.5 : 0.72, def: s }));
  if (p.hp < p.st.maxHp * 0.5) out.push({ key: 'heal', kind: 'heal', w: 2.5, def: HEAL_CARD });
  return out;
}
// a big deck shares the weight a deck of 6 would have, so it does not crowd out everything else
function deckPool(p, crate) {
  const left = deckLeft(p), dw = 0.55 * Math.min(1, 6 / Math.max(1, left.length));
  return left.map((id) => ({ key: 'x:' + id, kind: 'special', w: dw + (crate ? 0.6 : 0), def: SPECIAL[id] }));
}
function draw(pool, n, p, minR, luck, out = []) {
  pool = pool.filter((c) => !out.some((o) => o.key === c.key));
  let guard = 0;
  while (out.length < n && pool.length && guard++ < 60) {
    const c = weightedPick(pool, (x) => x.w);
    pool.splice(pool.indexOf(c), 1);
    const card = build(c, p, minR, luck, false);
    if (card) out.push(card);
  }
  return out;
}

// ---- card sets: every pick in a run deals cards of ONE kind ----
export const SET_INFO = {
  ability: { title: 'ABILITY CARDS', sub: 'Signature upgrades for your survivor' },
  training: { title: 'TRAINING', sub: 'Universal upgrades' },
  arsenal: { title: 'ARSENAL', sub: 'Add a weapon, or upgrade one you carry' },
  market: { title: 'BLACK MARKET', sub: 'A card from your deck' },
  stock: { title: 'BLACK MARKET', sub: 'Your deck is spent: rare stock instead' },
  strain: { title: 'THE STRAIN AWAKENS', sub: 'Choose what grows in your blood' },
  mutate: { title: 'MUTATION', sub: 'Your strain grows stronger' },
};
// type: ability | training | arsenal | market | crate | strain | mutate. A set that has nothing
// left to deal falls back to another kind; the result says which kind it became.
export function rollSet(p, type, n = 3, opts = {}) {
  const run = G.run;
  const minR = Math.max(opts.minRarity || 0, (run && run.minRarity) || 0);
  const luck = (opts.luck || 0) + ((run && run.luck) || 0);
  const crate = type === 'crate';
  if (type === 'strain') return { kind: 'strain', cards: strainCards(p, n, opts.not || []) };
  if (type === 'mutate') return { kind: 'mutate', cards: [mutateCard(p)] };
  if (type === 'ability') {
    const pool = heroPool(p, false);
    if (pool.length) return { kind: 'ability', cards: draw(statPool(p), n, p, minR, luck, draw(pool, n, p, minR, luck)) };
    type = 'training';
  }
  if (type === 'arsenal') {
    const evos = evoPool(p), pool = weaponPool(p), out = [];
    // evolutions first; then at least one upgrade and one new weapon when there are both
    while (evos.length && out.length < n) out.push(build(evos.splice((Math.random() * evos.length) | 0, 1)[0], p, minR, luck, false));
    const ups = pool.filter((c) => c.lv > 0), fresh = pool.filter((c) => c.lv === 0);
    if (out.length < n && ups.length) draw(ups, out.length + 1, p, minR, luck, out);
    if (out.length < n && fresh.length) draw(fresh, out.length + 1, p, minR, luck, out);
    draw(pool, n, p, minR, luck, out);
    if (out.length) return { kind: 'arsenal', cards: out };
    type = 'training';  // every slot full and every weapon maxed
  }
  if (type === 'market' || crate) {
    const pool = deckPool(p, crate);
    if (pool.length) return { kind: 'market', cards: draw(pool, n, p, minR, luck) };
    // no deck cards left: rare stock, epic or better (a crate: rare or better, Quartermaster epic)
    return { kind: 'stock', cards: draw(statPool(p), n, p, Math.max(minR, crate ? (p.sp.crateMin || 1) : 2), luck + 0.8) };
  }
  return { kind: 'training', cards: draw(statPool(p), n, p, minR, luck) };
}

// The old mixed deal (debug and tests): opts: minRarity, luck, crate, deckDraw
export function rollCards(p, n = 3, opts = {}) {
  const minR = Math.max(opts.minRarity || 0, (G.run && G.run.minRarity) || 0);
  const luck = (opts.luck || 0) + ((G.run && G.run.luck) || 0);
  const deck = deckPool(p, opts.crate), evos = evoPool(p);
  const pool = [...heroPool(p, opts.crate), ...weaponPool(p), ...statPool(p), ...deck];
  const out = [];
  if (opts.deckDraw && deck.length) {
    const c = deck[(Math.random() * deck.length) | 0];
    pool.splice(pool.indexOf(c), 1);
    out.push(build(c, p, minR, luck, true));
  }
  if (evos.length && out.length < n) out.push(build(evos[(Math.random() * evos.length) | 0], p, minR, luck, false));
  return draw(pool, n, p, minR, luck, out);
}

function build(c, p, minR, luck, drawn) {
  if (c.kind === 'hero') {
    const d = c.def;
    return { key: c.key, kind: 'hero', rarity: 'hero', label: d.mastery ? 'Signature  ·  Mastery' : d.upgraded ? 'Signature  ·  Upgraded' : 'Signature',
      name: d.name, icon: d.icon, desc: d.desc, mastery: !!d.mastery,
      pips: d.max > 1 ? { max: d.max, have: c.taken } : null,
      apply: () => { d.apply(p); p.cards[d.id] = (p.cards[d.id] || 0) + 1; } };
  }
  if (c.kind === 'evo') {
    const def = WEAPONS[c.id];
    return { key: c.key, kind: 'evo', rarity: 'evo', label: `Evolution  ·  ${def.name}`, name: def.evo.name, icon: def.icon, desc: def.lv[5].text,
      apply: () => { G.weapons.evolve(c.id); } };
  }
  if (c.kind === 'weapon') {
    const def = WEAPONS[c.id], next = c.lv + 1;
    let desc = c.lv === 0 ? def.desc : def.lv[next - 1].text;
    if (next === 5 && def.evo) desc += `<span class="evo-hint">Evolves with ${STAT_CARDS.find((s) => s.id === def.evo.needs).name}${p.cards[def.evo.needs] ? ' (owned)' : ''}</span>`;
    return { key: c.key, kind: 'weapon', rarity: 'weapon', label: c.lv === 0 ? 'New weapon' : `Weapon  ·  Level ${next}`, name: def.name, icon: def.icon,
      desc, isNew: c.lv === 0, pips: { max: 5, have: c.lv },
      apply: () => { G.weapons.add(c.id); } };
  }
  if (c.kind === 'special') {
    const d = c.def, lv = G.run.deckLv[d.id] || 1, v = d.vals[lv - 1];
    let desc = d.desc(v);
    if (d.weapon && WEAPONS[d.weapon].evo) desc += `<span class="evo-hint">Evolves with ${STAT_CARDS.find((s) => s.id === WEAPONS[d.weapon].evo.needs).name}${p.cards[WEAPONS[d.weapon].evo.needs] ? ' (owned)' : ''}</span>`;
    return { key: c.key, kind: 'special', rarity: d.rarity, label: `${drawn ? 'Deck draw' : 'Deck'}  ·  ${d.weapon ? 'Weapon' : RARITY[d.rarity].name}${lv > 1 ? `  ·  Lv ${lv}` : ''}`,
      name: d.name, icon: d.icon, desc, deck: true, bm: !!d.weapon,
      apply: () => { d.apply(p, v, G.run); p.specials[d.id] = lv; if (G.ui) G.ui.updateSlots(); } };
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
