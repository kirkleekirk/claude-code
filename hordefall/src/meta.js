// Meta progression between runs: prices and purchases for the skill trees, the Black Market,
// the deck and the bunker. Every purchase changes G.save; the caller writes it to storage.
import { G } from './state.js';
import { HEROES, PERKS, perkCost, heroTree, treeCost } from './data.js';
import { SPECIALS, SPECIAL, SPECIAL_MAX_LV, specialUpCost, DECK_MAX, deckCapCost, deckPts, SHOP_SIZE, DEALS, DEAL_OFF, PRESETS, restockCost } from './specials.js';
import { weightedPick } from './util.js';

const S = () => G.save;
const discount = (v) => Math.round((v * (1 - DEAL_OFF)) / 10) * 10;

// ------------------------------------------------------- special cards ----
export const cardLevel = (id) => S().cards[id] || 0;
// the Black Market's stock: SHOP_SIZE entries { id, deal, sold }
const stockOf = (id) => S().shop.stock.find((e) => e.id === id && !e.sold);
export const inStock = (id) => !!stockOf(id);
export const dealOn = (id) => { const e = stockOf(id); return !!(e && e.deal); };
// price of the next step for a card: buying it, or raising its level; Infinity when maxed
export function cardBasePrice(id) {
  const c = SPECIAL[id], lv = cardLevel(id);
  return lv === 0 ? c.price : specialUpCost(c, lv);
}
export function cardPrice(id) {
  const base = cardBasePrice(id);
  return dealOn(id) && base !== Infinity ? discount(base) : base;
}
// new cards can only be bought while the Black Market stocks them; owned ones level up any time
export const canBuy = (id) => cardLevel(id) > 0 || inStock(id);
export function buyCard(id) {
  const s = S(), lv = cardLevel(id), cost = cardPrice(id);
  if (!SPECIAL[id] || lv >= SPECIAL_MAX_LV || s.gears < cost || !canBuy(id)) return false;
  s.gears -= cost; s.cards[id] = lv + 1;
  const e = stockOf(id); if (e) e.sold = true;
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

// A fresh stock: cards you do not own yet, rares more often than legendaries, at most 3 of a
// category. A nearly complete collection fills the rest with upgrades. DEALS of them go on sale.
// seed: entries to keep (used when an old save is migrated).
const SHOP_W = { rare: 5, epic: 3, legendary: 1.6 };
export function rollShop(seed = []) {
  const s = S(), stock = seed.filter((e) => SPECIAL[e.id] && cardLevel(e.id) < SPECIAL_MAX_LV).slice(0, SHOP_SIZE), per = {};
  const has = (c) => stock.some((e) => e.id === c.id);
  for (const e of stock) per[SPECIAL[e.id].cat] = (per[SPECIAL[e.id].cat] || 0) + 1;
  let fresh = SPECIALS.filter((c) => !s.cards[c.id] && !has(c));
  while (stock.length < SHOP_SIZE && fresh.length) {
    const spread = fresh.filter((c) => (per[c.cat] || 0) < 3);
    const c = weightedPick(spread.length ? spread : fresh, (x) => SHOP_W[x.rarity] || 1);
    fresh = fresh.filter((x) => x !== c); per[c.cat] = (per[c.cat] || 0) + 1;
    stock.push({ id: c.id, deal: false, sold: false });
  }
  const ups = SPECIALS.filter((c) => s.cards[c.id] && s.cards[c.id] < SPECIAL_MAX_LV && !has(c));
  while (stock.length < SHOP_SIZE && ups.length) stock.push({ id: ups.splice((Math.random() * ups.length) | 0, 1)[0].id, deal: false, sold: false });
  // deals: keep the seed's, then put random others on sale until there are DEALS
  const off = stock.filter((e) => !e.deal);
  for (let n = stock.filter((e) => e.deal).length; n < DEALS && off.length; n++) off.splice((Math.random() * off.length) | 0, 1)[0].deal = true;
  const rank = { rare: 0, epic: 1, legendary: 2 };
  stock.sort((a, b) => rank[SPECIAL[a.id].rarity] - rank[SPECIAL[b.id].rarity] || SPECIAL[a.id].price - SPECIAL[b.id].price);
  s.shop.stock = stock;
}
// after every run: new stock, and the free restock comes back
export function newStock() { const sh = S().shop; sh.free = 1; sh.paid = 0; rollShop(); }
export const restockPrice = () => (S().shop.free > 0 ? 0 : restockCost(S().shop.paid));
export function restock() {
  const s = S(), cost = restockPrice();
  if (s.gears < cost) return false;
  if (s.shop.free > 0) s.shop.free--; else { s.gears -= cost; s.shop.paid++; }
  rollShop();
  return true;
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
  const shop = s.shop.stock.some((e) => !e.sold && cardPrice(e.id) <= g);
  const bunker = PERKS.some((pk) => (s.perks[pk.id] || 0) < pk.max && perkCost(s.perks[pk.id] || 0) <= g);
  const deck = expandCost() <= g || SPECIALS.some((c) => s.cards[c.id] && cardPrice(c.id) <= g);
  return { skills, shop, bunker, deck };
}
