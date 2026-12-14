// Meta progression between runs: prices and purchases for the skill trees, the Black Market,
// the deck and the bunker. Every purchase changes G.save; the caller writes it to storage.
import { G } from './state.js';
import { HEROES, PERKS, perkCost, heroTree, treeCost } from './data.js';
import { SPECIALS, SPECIAL, SPECIAL_MAX_LV, specialUpCost, DECK_MAX, deckCapCost, deckPts, DEALS, DEAL_OFF, PRESETS } from './specials.js';

const S = () => G.save;
const discount = (v) => Math.round((v * (1 - DEAL_OFF)) / 10) * 10;

// ------------------------------------------------------- special cards ----
export const cardLevel = (id) => S().cards[id] || 0;
export const dealOn = (id) => S().deals.some((d) => d.id === id && !d.used);
// price of the next step for a card: buying it, or raising its level; Infinity when maxed
export function cardBasePrice(id) {
  const c = SPECIAL[id], lv = cardLevel(id);
  return lv === 0 ? c.price : specialUpCost(c, lv);
}
export function cardPrice(id) {
  const base = cardBasePrice(id);
  return dealOn(id) && base !== Infinity ? discount(base) : base;
}
export function buyCard(id) {
  const s = S(), lv = cardLevel(id), cost = cardPrice(id);
  if (!SPECIAL[id] || lv >= SPECIAL_MAX_LV || s.gears < cost) return false;
  s.gears -= cost; s.cards[id] = lv + 1;
  for (const d of s.deals) if (d.id === id) d.used = true;
  // a newly bought card goes straight into the deck when it fits
  if (lv === 0 && deckFits(id)) s.deck.push(id);
  return true;
}

// ---------------------------------------------------------------- deck ----
export const deckUsed = () => deckPts(S().deck);
export const deckFits = (id) => deckPts([...S().deck, id]) <= S().deckCap;
export const inDeck = (id) => S().deck.includes(id);
export function toggleDeck(id) {
  const s = S();
  if (!cardLevel(id)) return false;
  if (inDeck(id)) { s.deck = s.deck.filter((x) => x !== id); return true; }
  if (!deckFits(id)) return false;
  s.deck.push(id);
  return true;
}
export const expandCost = () => (S().deckCap >= DECK_MAX ? Infinity : deckCapCost(S().deckCap));
export function expandDeck() {
  const s = S(), cost = expandCost();
  if (s.gears < cost) return false;
  s.gears -= cost; s.deckCap++;
  return true;
}

// Saved loadouts: a preset remembers a deck so it can be swapped back in with one tap.
export const preset = (i) => S().presets[i] || null;
export function savePreset(i) {
  if (i < 0 || i >= PRESETS) return false;
  S().presets[i] = { deck: [...S().deck] };
  return true;
}
// loads the cards of a preset that you still own and that fit your deck power; returns how many
// cards had to be left out
export function loadPreset(i) {
  const s = S(), pr = preset(i);
  if (!pr) return -1;
  const deck = [];
  let left = 0;
  for (const id of pr.deck) {
    if (s.cards[id] && !deck.includes(id) && deckPts([...deck, id]) <= s.deckCap) deck.push(id); else left++;
  }
  s.deck = deck;
  return left;
}
export const clearPreset = (i) => { S().presets[i] = null; };

// The Black Market puts DEALS cards on sale after every run: mostly ones you do not own yet.
// With keep, the deals already on offer stay and only the empty spots are filled.
export function rollDeals(keep = false) {
  const s = S(), deals = keep ? s.deals.slice(0, DEALS) : [];
  while (deals.length < DEALS) {
    const taken = (c) => deals.some((d) => d.id === c.id);
    const fresh = SPECIALS.filter((c) => !s.cards[c.id] && !taken(c));
    const upgrade = SPECIALS.filter((c) => s.cards[c.id] && s.cards[c.id] < SPECIAL_MAX_LV && !taken(c));
    const from = fresh.length && (!upgrade.length || Math.random() < 0.7) ? fresh : upgrade;
    if (!from.length) break;
    deals.push({ id: from[(Math.random() * from.length) | 0].id, used: false });
  }
  s.deals = deals;
}

// ----------------------------------------------------------- skill tree ----
export const treeOf = (heroId) => S().trees[heroId] || (S().trees[heroId] = {});
// state of a node for the tree screen
export function nodeState(h, n) {
  const t = treeOf(h.id), rank = t[n.id] || 0, maxed = rank >= n.max;
  let lock = null;
  if (!S().unlocked.includes(h.id)) lock = `Unlock ${h.name} first`;
  else if (n.req && !t[n.req.id]) lock = `Needs ${n.req.name}`;
  return { rank, maxed, lock, cost: maxed ? Infinity : treeCost(n, rank) };
}
export function buyNode(h, nodeId) {
  const n = heroTree(h).find((x) => x.id === nodeId);
  if (!n) return false;
  const st = nodeState(h, n);
  if (st.maxed || st.lock || S().gears < st.cost) return false;
  S().gears -= st.cost; treeOf(h.id)[n.id] = st.rank + 1;
  return true;
}

// ---------------------------------------------------------------- bunker ----
export function buyPerk(id) {
  const s = S(), lv = s.perks[id] || 0, pk = PERKS.find((p) => p.id === id), cost = perkCost(lv);
  if (!pk || lv >= pk.max || s.gears < cost) return false;
  s.gears -= cost; s.perks[id] = lv + 1;
  return true;
}

// what the player could buy right now, for the dots on the menu buttons
export function affordable(heroIdx) {
  const s = S(), g = s.gears, h = HEROES[heroIdx];
  const skills = s.unlocked.includes(h.id) && heroTree(h).some((n) => { const st = nodeState(h, n); return !st.lock && st.cost <= g; });
  const shop = SPECIALS.some((c) => cardPrice(c.id) <= g);
  const bunker = PERKS.some((pk) => (s.perks[pk.id] || 0) < pk.max && perkCost(s.perks[pk.id] || 0) <= g);
  const deck = expandCost() <= g;
  return { skills, shop, bunker, deck };
}
