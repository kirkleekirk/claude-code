// Level-up cards: survivor signature cards, weapons, universal stat boosts and special cards
// from the player's deck.
import { G } from './state.js';
import { STAT_CARDS, HEAL_CARD, WEAPONS, RARITY, RARITIES, SPECIAL } from './data.js';
import { weightedPick } from './util.js';

function rollRarity(minIdx = 0, luck = 0) {
  const ws = RARITIES.map((r, i) => (i < minIdx ? 0 : RARITY[r].w * (i > 0 ? 1 + luck * i : 1)));
  let t = ws.reduce((a, b) => a + b, 0), r = Math.random() * t;
  for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; }
  return minIdx;
}

// deck cards brought into this run that have not been picked yet
export const deckLeft = (p) => (G.run ? G.run.deck.filter((id) => SPECIAL[id] && !p.specials[id]) : []);

// opts: minRarity, luck, crate (supply crate), deckDraw (one card is dealt from the deck)
export function rollCards(p, n = 3, opts = {}) {
  const minR = opts.minRarity || 0;
  const luck = (opts.luck || 0) + ((G.run && G.run.luck) || 0);
  const pool = [];
  // signature cards (after skill-tree upgrades and unlocks)
  for (const c of p.heroCards) {
    const taken = p.cards[c.id] || 0;
    if (taken < c.max) pool.push({ key: 'h:' + c.id, kind: 'hero', w: (c.mastery ? 1.0 : 1.25) + (opts.crate ? 1 : 0), def: c, taken });
  }
  // weapons. New ones share the weight 7 weapons had, so more weapons do not crowd out other cards.
  const owned = G.weapons.owned, ids = Object.keys(WEAPONS), share = 7 / ids.length;
  for (const id of ids) {
    const lv = G.weapons.level(id);
    if (lv >= 5) continue;
    if (lv === 0 && owned.length >= p.maxWeapons) continue;
    pool.push({ key: 'w:' + id, kind: 'weapon', w: lv > 0 ? 2.0 : (owned.length === 0 ? 1.6 : 0.85) * share, id, lv });
  }
  // weapon evolutions: a level 5 weapon plus its catalyst stat card. One is always dealt.
  const evos = [];
  for (const w of owned) {
    const ev = WEAPONS[w.id].evo;
    if (ev && w.lv === 5 && !w.evo && p.cards[ev.needs]) evos.push({ key: 'e:' + w.id, kind: 'evo', id: w.id });
  }
  // stats
  for (const s of STAT_CARDS) pool.push({ key: 's:' + s.id, kind: 'stat', w: s.id === 'multi' ? 0.5 : 0.72, def: s });
  if (p.hp < p.st.maxHp * 0.5) pool.push({ key: 'heal', kind: 'heal', w: 2.5, def: HEAL_CARD });
  // the deck
  const deck = deckLeft(p).map((id) => ({ key: 'x:' + id, kind: 'special', w: 0.55 + (opts.crate ? 0.6 : 0), def: SPECIAL[id] }));
  pool.push(...deck);

  const out = [];
  if (opts.deckDraw && deck.length) {
    const c = deck[(Math.random() * deck.length) | 0];
    pool.splice(pool.indexOf(c), 1);
    out.push(build(c, p, minR, luck, true));
  }
  if (evos.length && out.length < n) out.push(build(evos[(Math.random() * evos.length) | 0], p, minR, luck, false));
  let guard = 0;
  while (out.length < n && pool.length && guard++ < 60) {
    const c = weightedPick(pool, (x) => x.w);
    pool.splice(pool.indexOf(c), 1);
    const card = build(c, p, minR, luck, false);
    if (card) out.push(card);
  }
  return out;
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
    return { key: c.key, kind: 'special', rarity: d.rarity, label: `${drawn ? 'Deck draw' : 'Deck'}  ·  ${RARITY[d.rarity].name}${lv > 1 ? `  ·  Lv ${lv}` : ''}`,
      name: d.name, icon: d.icon, desc: d.desc(v), deck: true,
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
