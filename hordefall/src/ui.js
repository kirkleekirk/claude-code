// DOM user interface: HUD, banners, the prepare phase's card sets, menus, and the screens between runs
// (skill trees, deck, Black Market, bunker) with their bottom sheet.
import { G } from './state.js';
import { HEROES, PERKS, perkCost, WEAPONS, MAX_WEAPONS, STAT_CARDS, RARITY, LANES, heroTree, GEARS, gearPayout } from './data.js';
import { CATS, SPECIALS, SPECIAL, SPECIAL_MAX_LV, DECK_MAX, DEAL_OFF, PRESETS, deckPts } from './specials.js';
import { STRAIN } from './strains.js';
import { MAPS, mapOf, mapRec } from './maps.js';
import * as meta from './meta.js';
import { icon, hydrateIcons } from './icons.js';
import { fmtTime } from './util.js';

const $ = (id) => document.getElementById(id);
const show = (id) => $(id).classList.remove('hidden');
const hide = (id) => $(id).classList.add('hidden');
const isShown = (id) => !$(id).classList.contains('hidden');
const COG = () => `<span class="ico">${icon('scrap')}</span>`;
const price = (v) => `${COG()}${v}`;
const heroName = (id) => (HEROES.find((x) => x.id === id) || { name: id }).name;
const catName = (id) => (CATS.find((k) => k.id === id) || { name: '' }).name;
const statName = (id) => (STAT_CARDS.find((x) => x.id === id) || { name: id }).name;

export function createUI(h) {
  hydrateIcons();
  $('bPause').innerHTML = icon('pause');
  $('bSettings').innerHTML = icon('sliders');
  $('bHow').innerHTML = icon('help');

  const click = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); if (G.audio) { G.audio.unlock(); G.audio.play('click'); } fn(e); });
  click('bPlay', () => h.play());
  // map picker on the menu
  $('mMaps').addEventListener('click', (e) => {
    const b = e.target.closest('.map'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.map !== G.mapId) { if (G.audio) G.audio.play('click'); h.map(b.dataset.map); }
  });
  click('bUnlock', () => h.unlock());
  click('bPrev', () => h.hero(-1));
  click('bNext', () => h.hero(1));
  click('bBunker', () => { UI.renderBunker(); show('bunker'); });
  click('bSkills', () => { UI.renderSkills(h.heroIdx()); show('skills'); });
  click('bDeck', () => { UI.renderDeck(); show('deck'); });
  click('bShop', () => { UI.renderShop(); show('shop'); });
  click('bDeckShop', () => { hide('deck'); UI.renderShop(); show('shop'); });
  click('bShopDeck', () => { hide('shop'); UI.renderDeck(); show('deck'); });
  click('skPrev', () => { h.hero(-1); UI.renderSkills(h.heroIdx()); });
  click('skNext', () => { h.hero(1); UI.renderSkills(h.heroIdx()); });
  click('bExpand', () => h.expandDeck());
  click('shSort', () => { shopSort = (shopSort + 1) % SORTS.length; UI.renderShop(); });
  const onChip = (elId, fn) => $(elId).addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    e.stopPropagation(); if (G.audio) G.audio.play('click');
    fn(b.dataset.cat);
  });
  onChip('shCats', (c) => { shopCat = c; UI.renderShop(); });
  onChip('dkCats', (c) => { deckCat = c; UI.renderDeck(); });
  click('bHow', () => show('how'));
  click('bSettings', () => UI.openSettings('menu'));
  click('bPauseSettings', () => UI.openSettings('pause'));
  click('bResume', () => h.resume());
  click('bQuit', () => h.quit());
  click('bRetry', () => h.retry());
  click('bMenu', () => h.toMenu());
  click('bReroll', () => h.reroll());
  $('bPause').addEventListener('pointerdown', (e) => { e.stopPropagation(); h.pause(); });
  // the ability button reports both edges: held abilities (Rivet's missiles) fire until it comes up.
  // The pointer is captured so sliding a thumb off the button still lets go of it.
  const abBtn = $('bAbility');
  abBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); e.preventDefault();
    try { abBtn.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    h.ability();
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) abBtn.addEventListener(ev, (e) => { e.stopPropagation(); h.abilityUp(); });
  abBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation(); if (G.audio) G.audio.play('click');
    const id = b.dataset.close; hide(id);
    if (id === 'settings' && settingsFrom === 'pause') show('pause');
    if (G.mode === 'menu') UI.renderMenu(h.heroIdx());
  }));
  // tiles in the shop / deck / tree open the bottom sheet
  const onTile = (gridId, sel, fn) => $(gridId).addEventListener('click', (e) => {
    const b = e.target.closest(sel); if (!b) return;
    e.stopPropagation(); if (G.audio) G.audio.play('click');
    fn(b.dataset.id);
  });
  onTile('shGrid', '.stile', (id) => cardSheet(id));
  onTile('shStock', '.stile', (id) => cardSheet(id));
  click('shTabStock', () => { shopTab = 0; UI.renderShop(); });
  click('shTabCat', () => { shopTab = 1; UI.renderShop(); });
  click('bRestock', () => h.restock());
  onTile('dkIn', '.stile', (id) => cardSheet(id));
  onTile('dkOwn', '.stile', (id) => cardSheet(id));
  onTile('dkPre', '.preset', (id) => presetSheet(+id));
  onTile('skTree', '.node', (id) => nodeSheet(id));
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') UI.closeSheet(); });
  // swipe between survivors on the menu
  let sx = null;
  $('menu').addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) sx = e.clientX; });
  $('menu').addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 60) h.hero(e.clientX < sx ? 1 : -1); sx = null; });

  // ---------------------------------------------------------- settings ----
  let settingsFrom = 'menu', resetArmed = 0;
  $('sQuality').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    G.settings.quality = b.dataset.v; syncSettings(); h.settings('quality');
  });
  for (const [id, key] of [['sMusic', 'music'], ['sSfx', 'sfx'], ['sVibe', 'vibe'], ['sNums', 'nums'], ['sFps', 'fps']]) {
    $(id).addEventListener('click', () => { G.settings[key] = !G.settings[key]; syncSettings(); h.settings(key); if (G.audio) G.audio.play('click'); });
  }
  $('sReset').addEventListener('click', () => {
    const now = performance.now();
    if (now - resetArmed < 2500) { resetArmed = 0; $('sReset').textContent = 'DONE'; h.resetProgress(); setTimeout(() => { $('sReset').textContent = 'RESET'; }, 1500); }
    else { resetArmed = now; $('sReset').textContent = 'TAP AGAIN'; setTimeout(() => { if (resetArmed) { resetArmed = 0; $('sReset').textContent = 'RESET'; } }, 2500); }
  });
  function syncSettings() {
    const s = G.settings;
    $('sQuality').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.quality));
    $('sMusic').classList.toggle('on', s.music); $('sSfx').classList.toggle('on', s.sfx); $('sVibe').classList.toggle('on', s.vibe);
    $('sNums').classList.toggle('on', s.nums); $('sFps').classList.toggle('on', s.fps);
    $('fps').classList.toggle('hidden', !s.fps);
  }

  // ----------------------------------------------------------- banners ----
  const bannerQ = [];
  let bannerT = 0, bannerOn = false;
  const bannerEl = $('banner');

  // --------------------------------------------------------------- HUD ----
  const C = {}; // cached text values
  const set = (id, v) => { if (C[id] !== v) { C[id] = v; $(id).textContent = v; } };
  const xpEl = $('hXp'), bossFill = $('bossFill'), abEl = $('bAbility'), abCd = $('abCd'), comboEl = $('combo');
  let lastXp = -1, lastBank = -1, lastBoss = -1, lastCd = '', lastP = -1, abState = '', comboShown = false, lastCombo = -1, lastGears = -1, abHeld = false;
  let hintT = 0;

  // ------------------------------------------------- shop / deck filters ----
  // (they last for the session; the save does not keep them)
  let shopCat = 'all', shopSort = 0, deckCat = 'all', shopTab = 0;
  const SORTS = ['TYPE', 'RARITY', 'PRICE'];
  const RANK = { legendary: 0, epic: 1, rare: 2, common: 3 };
  const catIdx = (c) => CATS.findIndex((k) => k.id === c.cat);
  const priceKey = (c) => { const v = meta.cardPrice(c.id); return v === Infinity ? 1e9 : v; };
  // stable sorts, so cards keep their list order within a group
  function sortCards(list, mode) {
    const by = mode === 1 ? (a, b) => RANK[a.rarity] - RANK[b.rarity] || catIdx(a) - catIdx(b)
      : mode === 2 ? (a, b) => priceKey(a) - priceKey(b)
      : (a, b) => catIdx(a) - catIdx(b);
    return list.slice().sort(by);
  }
  // a row of category chips; counts: cards per category to show beside the names
  function chips(elId, cur, counts) {
    $(elId).innerHTML = [{ id: 'all', name: 'ALL' }, ...CATS].map((k) => {
      const n = counts ? (k.id === 'all' ? Object.values(counts).reduce((a, b) => a + b, 0) : counts[k.id] || 0) : null;
      return `<button class="chipb${k.id === cur ? ' on' : ''}" data-cat="${k.id}">${k.name}${n !== null ? `<small>${n}</small>` : ''}</button>`;
    }).join('');
  }
  const countBy = (list) => { const o = {}; for (const c of list) o[c.cat] = (o[c.cat] || 0) + 1; return o; };

  // ------------------------------------------------------- bottom sheet ----
  let sheetRender = null;
  function openSheet(render) { sheetRender = render; render(); show('sheet'); }
  // top: { cls, icon, label, name }, body: html, buttons: [{ html, cls, disabled, on }]
  function fillSheet(top, body, buttons) {
    const box = $('sheetBox');
    box.className = 'sheet-box ' + (top.cls || '');
    box.innerHTML = `<div class="sh-top"><div class="sh-ico">${icon(top.icon)}</div><div class="sh-ti"><div class="sh-lab">${top.label}</div><div class="sh-name">${top.name}</div></div>`
      + `<button class="sh-x" aria-label="Close">&times;</button></div><div class="sh-body">${body}</div><div class="sh-btns"></div>`;
    box.querySelector('.sh-x').addEventListener('click', (e) => { e.stopPropagation(); UI.closeSheet(); });
    const row = box.querySelector('.sh-btns');
    for (const b of buttons) {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || ''); el.innerHTML = b.html; el.disabled = !!b.disabled;
      el.addEventListener('click', (e) => { e.stopPropagation(); if (G.audio) G.audio.play('click'); if (b.on) b.on(); });
      row.appendChild(el);
    }
  }

  function cardSheet(id) {
    openSheet(() => {
      const c = SPECIAL[id], lv = meta.cardLevel(id), cost = meta.cardPrice(id), deal = meta.dealOn(id), gears = G.save.gears;
      let body = `<div class="lvls">`;
      for (let i = 0; i < SPECIAL_MAX_LV; i++) {
        const state = i < lv ? (i === lv - 1 ? 'cur' : 'past') : (i === lv ? 'next' : '');
        body += `<div class="lv-row ${state}"><span>LV ${i + 1}</span><p>${c.desc(c.vals[i])}</p></div>`;
      }
      body += '</div>';
      if (c.weapon) {
        const ev = WEAPONS[c.weapon].evo;
        body += `<p class="sh-note">A Black Market weapon: it rides in its <b>own slot</b>, levels up to 5 from Arsenal sets, and evolves into <b>${ev.name}</b> with <b>${statName(ev.needs)}</b>.</p>`;
      }
      if (c.start) body += `<p class="sh-note"><b class="t-start">START</b> card: applied as a run begins instead of being dealt.${c.kit ? ' Kits fill free weapon slots, in deck order.' : ''}</p>`;
      if (c.hero) body += `<p class="sh-note">Survivor card: only dealt to <b>${heroName(c.hero)}</b>.</p>`;
      if (!lv && !meta.inStock(id)) body += `<p class="sh-note">New cards can only be bought while the Black Market stocks them. The stock changes after every run.</p>`;
      if (lv && !meta.inDeck(id) && !meta.deckFits(id)) body += `<p class="sh-note">Not enough deck power: remove a card or expand your deck.</p>`;
      const btns = [];
      const was = deal ? `<s>${meta.cardBasePrice(id)}</s> ` : '';
      if (!lv && meta.inStock(id)) btns.push({ html: `BUY &nbsp;${was}${price(cost)}`, cls: 'gold', disabled: gears < cost, on: () => h.buyCard(id) });
      else if (!lv) btns.push({ html: 'NOT IN STOCK', disabled: true });
      else if (lv < SPECIAL_MAX_LV) btns.push({ html: `LEVEL ${lv + 1} &nbsp;${was}${price(cost)}`, cls: 'gold', disabled: gears < cost, on: () => h.buyCard(id) });
      else btns.push({ html: 'MAX LEVEL', disabled: true });
      if (lv) {
        const inD = meta.inDeck(id);
        btns.push({ html: inD ? 'REMOVE FROM DECK' : 'ADD TO DECK', cls: inD ? 'ghost' : 'primary-lite', disabled: !inD && !meta.deckFits(id), on: () => h.toggleDeck(id) });
      }
      fillSheet({ cls: 'r-' + c.rarity, icon: c.icon, label: `${catName(c.cat)}  ·  ${RARITY[c.rarity].name}  ·  ${c.pts} deck power${deal ? `  ·  ON SALE -${Math.round(DEAL_OFF * 100)}%` : ''}`, name: c.name }, body, btns);
    });
  }

  // a saved loadout: load it, overwrite it with the current deck, or clear it
  let presetNote = '';
  function presetSheet(i) {
    presetNote = '';
    openSheet(() => {
      const pr = meta.preset(i), s = G.save, cards = pr ? pr.deck.filter((id) => SPECIAL[id]) : [];
      const same = pr && cards.length === s.deck.length && cards.every((id) => s.deck.includes(id));
      let body = '';
      if (cards.length) {
        body += `<p class="sh-note">${cards.length} cards  ·  ${deckPts(cards)} deck power${same ? '  ·  <b>in use</b>' : ''}</p><div class="pre-list">`;
        for (const id of cards) { const c = SPECIAL[id], own = s.cards[id]; body += `<span class="chip sp r-${c.rarity}${own ? '' : ' gone'}">${icon(c.icon)}<span>${c.name}</span></span>`; }
        body += '</div>';
        if (cards.some((id) => !s.cards[id])) body += `<p class="sh-note">Faded cards are not in your collection any more.</p>`;
      } else body += `<p class="sh-note">Empty. Build a deck, then save it here to swap it back in with one tap.</p>`;
      if (presetNote) body += `<p class="sh-note ok">${presetNote}</p>`;
      const btns = [
        { html: 'LOAD', cls: 'primary-lite', disabled: !cards.length || same, on: () => {
          const left = h.loadPreset(i);
          presetNote = left > 0 ? `Loaded. ${left} ${left === 1 ? 'card did' : 'cards did'} not fit or ${left === 1 ? 'is' : 'are'} not owned.` : 'Loaded.';
          if (sheetRender) sheetRender();
        } },
        { html: cards.length ? 'SAVE OVER' : 'SAVE DECK', cls: 'gold', disabled: !s.deck.length || same, on: () => { h.savePreset(i); presetNote = 'Saved.'; if (sheetRender) sheetRender(); } },
      ];
      if (cards.length) btns.push({ html: 'CLEAR', cls: 'ghost', on: () => { h.clearPreset(i); presetNote = ''; if (sheetRender) sheetRender(); } });
      fillSheet({ cls: 'k-stat', icon: 'deck', label: 'Saved loadout', name: `LOADOUT ${i + 1}` }, body, btns);
    });
  }

  function nodeSheet(nodeId) {
    openSheet(() => {
      const hero = HEROES[h.heroIdx()], n = heroTree(hero).find((x) => x.id === nodeId), st = meta.nodeState(hero, n), gears = G.save.gears;
      let label, body = '';
      if (n.kind === 'stat') {
        label = `${LANES[n.lane]}  ·  ${n.max > 1 ? `Rank ${st.rank} / ${n.max}` : 'Passive'}`;
        if (st.rank) body += `<div class="lv-row cur"><span>NOW</span><p>${n.desc(st.rank)}</p></div>`;
        if (!st.maxed) body += `<div class="lv-row next"><span>${st.rank ? 'NEXT' : 'RANK 1'}</span><p>${n.desc(st.rank + 1)}</p></div>`;
      } else if (n.kind === 'upgrade') {
        const base = n.card;
        label = `${LANES[n.lane]}  ·  Card upgrade`;
        body += `<p class="sh-note">Upgrades the signature card <b>${base.name}</b> whenever it is dealt.</p>`;
        body += `<div class="lv-row past"><span>${st.rank ? 'BEFORE' : 'NOW'}</span><p>${base.desc}${base.max > 1 ? ` Up to ${base.max} times.` : ''}</p></div>`;
        body += `<div class="lv-row ${st.rank ? 'cur' : 'next'}"><span>MK II</span><p>${base.up.desc}${(base.up.max || base.max) > 1 ? ` Up to ${base.up.max || base.max} times.` : ''}</p></div>`;
      } else {
        label = `${LANES[n.lane]}  ·  ${n.card.mastery ? 'Mastery card' : 'New card'}`;
        body += `<div class="lv-row ${st.rank ? 'cur' : 'next'}"><span>CARD</span><p>${n.card.desc}${n.card.max > 1 ? ` Up to ${n.card.max} times.` : ''}</p></div>`;
        body += `<p class="sh-note">Adds this card to ${hero.name}'s Ability sets.</p>`;
      }
      const btns = [];
      if (st.maxed) btns.push({ html: n.kind === 'stat' && n.max > 1 ? 'MAXED' : 'OWNED', disabled: true });
      else if (st.lock) btns.push({ html: `<span class="ico">${icon('lock')}</span> ${st.lock}`, disabled: true });
      else btns.push({ html: `${st.rank ? 'UPGRADE' : 'UNLOCK'} &nbsp;${price(st.cost)}`, cls: 'gold', disabled: gears < st.cost, on: () => h.buyNode(n.id) });
      fillSheet({ cls: n.kind === 'stat' ? 'k-stat' : n.card && n.card.mastery ? 'k-mastery' : 'k-hero', icon: n.icon, label, name: n.name }, body, btns);
    });
  }

  // a shop / deck tile for a special card
  function tile(c, o = {}) {
    const lv = meta.cardLevel(c.id);
    let pts = ''; for (let i = 0; i < c.pts; i++) pts += '<i></i>';
    const tag = c.hero ? `<span class="tag hero">${heroName(c.hero)}</span>` : c.start ? '<span class="tag start">START</span>' : c.weapon ? '<span class="tag wpn">WEAPON</span>' : '';
    return `<button class="stile r-${c.rarity}${lv ? ' owned' : ''}${o.cls || ''}" data-id="${c.id}">${o.badge || ''}${tag}`
      + `<span class="st-ico">${icon(c.icon)}</span><span class="st-name">${c.name}</span>`
      + `<span class="st-meta"><span class="pts" title="deck power">${pts}</span>${lv ? `<span class="st-lv">LV ${lv}</span>` : ''}</span>${o.foot || ''}</button>`;
  }
  const pop = (sel) => document.querySelectorAll(sel).forEach((el) => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); });

  const UI = {
    show, hide, isShown,
    syncSettings,
    openSettings(from) { settingsFrom = from; syncSettings(); if (from === 'pause') hide('pause'); show('settings'); },
    closeAllModals() { for (const id of ['levelup', 'pause', 'over', 'bunker', 'settings', 'how', 'skills', 'deck', 'shop', 'sheet']) hide(id); sheetRender = null; },
    closeSheet() { sheetRender = null; hide('sheet'); },

    banner(title, sub = '', dur = 2, boss = false) {
      if (bannerQ.length > 2) bannerQ.shift();
      bannerQ.push({ title, sub, dur, boss });
      if (!bannerOn) nextBanner();
    },
    clearBanners() { bannerQ.length = 0; bannerOn = false; bannerEl.classList.remove('show'); },
    bossSpawn(b) { UI.banner(b.d.name, 'Boss incoming', 2.4, true); },
    bossDead() {
      const g = Math.round(GEARS.boss * (G.run ? G.run.gearMul || 1 : 1));
      if (G.run) G.run.gearsSeen += g;
      UI.banner('BOSS SLAIN', `Supply crate dropped  ·  +${g} gears`, 2.6);
    },
    // WAVE N CLEARED, with the gears earned since the last announcement
    waveCleared(wave) {
      const run = G.run, total = run ? gearPayout(run).total : 0, gain = total - (run ? run.gearsSeen : 0);
      if (run) run.gearsSeen = total;
      UI.banner(`WAVE ${wave} CLEARED`, gain > 0 ? `+${gain} gears` : 'Catch your breath', 2.4);
    },

    updateSlots() {
      const el = $('hSlots'); let html = '';
      const owned = G.weapons ? G.weapons.owned : [];
      const max = G.player ? G.player.maxWeapons : MAX_WEAPONS;
      const slot = (w, cls) => `<div class="slot${cls}${w.evo ? ' evo' : ''}" title="${w.evo ? WEAPONS[w.id].evo.name : WEAPONS[w.id].name}">${icon(WEAPONS[w.id].icon)}<em>${w.evo ? '★' : w.lv}</em></div>`;
      // regular slots first, then Black Market weapons in their own (gold) slots
      const reg = owned.filter((w) => !WEAPONS[w.id].deck);
      for (let i = 0; i < max; i++) html += reg[i] ? slot(reg[i], '') : '<div class="slot empty"></div>';
      for (const w of owned) if (WEAPONS[w.id].deck) html += slot(w, ' bm');
      const st = G.player && G.player.strain;
      if (st) { const d = STRAIN[st.id]; html += `<div class="slot strain" style="--sc:${d.color}" title="${st.stage > 1 ? d.mut : d.name}">${icon(d.icon)}<em id="hStrain">${st.stage > 1 ? 'II' : 'I'}</em></div>`; }
      el.innerHTML = html;
    },

    startRun(def) {
      UI.closeAllModals(); hide('menu'); show('hud');
      $('bAbility').querySelector('.ab-icon').innerHTML = icon(def.ability.icon);
      const gm = G.run ? G.run.gearMul || 1 : 1;
      $('hGearMul').textContent = `×${gm}`; $('hGearMul').classList.toggle('hidden', gm <= 1);
      set('abName', (def.ability.hud || def.ability.name).toUpperCase());
      hide('bossBar'); UI.updateSlots(); UI.clearBanners();
      $('hint').innerHTML = def.ability.hold ? 'Drag to move &middot; your cannons fire on their own &middot; <b>hold</b> the missile button' : 'Drag anywhere to move &middot; your gun fires automatically';
      $('hint').classList.remove('gone'); hintT = 0;
      for (const k in C) delete C[k];
      lastXp = lastBoss = lastP = lastGears = lastBank = -1; lastCd = ''; abState = ''; comboShown = false; lastCombo = -1;
      abHeld = false; abEl.classList.remove('held');
      comboEl.classList.remove('show');
    },

    hud(dt) {
      const run = G.run, p = G.player, W = G.waves;
      if (!run || !p) return;
      // banners
      if (bannerOn) { bannerT -= dt; if (bannerT <= 0) { bannerEl.classList.remove('show'); bannerOn = false; setTimeout(() => { if (!bannerOn) nextBanner(); }, 280); } }
      // xp
      const xf = Math.min(1, run.xp / run.xpNext);
      if (Math.abs(xf - lastXp) > 0.002) { lastXp = xf; xpEl.style.transform = `scaleX(${xf.toFixed(3)})`; }
      set('hLevel', String(run.level));
      // level-ups and crates waiting for the prepare phase
      const bank = run.pendingLevels + run.pendingCrates;
      if (bank !== lastBank) {
        lastBank = bank;
        const el = $('hBank'); el.textContent = `+${bank}`; el.classList.toggle('hidden', bank <= 0);
        if (bank > 0) pop('#hBank');
      }
      // a strain's live counter (Rage stacks, kills to the next rift)
      if (p.strain && STRAIN[p.strain.id].hud) set('hStrain', STRAIN[p.strain.id].hud(p.strain));
      set('hKills', String(run.kills));
      set('hTime', fmtTime(run.time));
      // gears earned so far: what the run would pay if it ended now
      const g = gearPayout(run).total;
      if (g !== lastGears) {
        if (lastGears >= 0 && g > lastGears) pop('#hGearsRow');
        lastGears = g; set('hGears', String(g));
      }
      set('hWave', `WAVE ${W.wave}`);
      let sub = '';
      if (W.state === 'break' || W.state === 'prep') sub = 'Wave cleared';
      else if (W.state === 'count') sub = `Next wave in ${Math.ceil(W.breakT)}`;
      else if (W.isBoss && G.zombies.boss && G.zombies.boss.alive) sub = `Kill the ${G.zombies.boss.d.name.toLowerCase()}`;
      else sub = `${W.remaining} undead left`;
      set('hWaveSub', sub);
      // boss
      const b = G.zombies.boss;
      if (b && b.alive && b.y > -2.5) {
        if (lastBoss < 0) { show('bossBar'); lastBoss = 2; }
        const f = Math.max(0, b.hp / b.maxHp);
        if (Math.abs(f - lastBoss) > 0.002) { lastBoss = f; bossFill.style.transform = `scaleX(${f.toFixed(3)})`; }
        set('bossName', b.tag ? `${b.d.name}  ·  ${b.tag}` : b.d.name);
      } else if (lastBoss >= 0) { hide('bossBar'); lastBoss = -1; }
      // ability
      if (p.def.ability.hold) {
        // missile pods: the dark sweep is the part of the magazine that is spent, the number is
        // what is left; empty pods lock (dimmed) until they have reloaded
        const max = p.ammoMax(), n = Math.floor(p.ammo);
        const state = p.podLock ? 'cooling' : 'ready';
        if (state !== abState) { abState = state; abEl.classList.toggle('ready', state === 'ready'); abEl.classList.toggle('cooling', state === 'cooling'); }
        const held = p.holdAb && !p.podLock;
        if (held !== abHeld) { abHeld = held; abEl.classList.toggle('held', held); }
        const pct = Math.round(Math.max(0, 1 - p.ammo / max) * 100);
        if (pct !== lastP) { lastP = pct; abCd.style.setProperty('--p', pct + '%'); }
        const txt = n < max ? String(n) : '';
        if (txt !== lastCd) { lastCd = txt; abCd.textContent = txt; }
        set('abName', p.podLock ? 'RELOADING' : (p.def.ability.hud || p.def.ability.name).toUpperCase());
      } else {
      const max = p.mods.charges;
      let state;
      if (p.charges > 0) state = 'ready'; else state = 'cooling';
      if (state !== abState) { abState = state; abEl.classList.toggle('ready', state === 'ready'); abEl.classList.toggle('cooling', state === 'cooling'); }
      if (state === 'cooling') {
        const pct = Math.round(Math.max(0, p.abCd / p.abilityMax()) * 100);
        if (pct !== lastP) { lastP = pct; abCd.style.setProperty('--p', pct + '%'); }
        const txt = String(Math.ceil(p.abCd));
        if (txt !== lastCd) { lastCd = txt; abCd.textContent = txt; }
      } else if (lastCd !== '' || lastP !== 0) { lastCd = ''; lastP = 0; abCd.textContent = ''; abCd.style.setProperty('--p', '0%'); }
      set('abName', (p.def.ability.name.toUpperCase()) + (max > 1 ? `  ${p.charges}/${max}` : ''));
      }
      // combo
      if (run.combo >= 8 && run.comboT > 0) {
        if (!comboShown) { comboShown = true; comboEl.classList.add('show'); }
        if (run.combo !== lastCombo) { lastCombo = run.combo; comboEl.innerHTML = `x${run.combo}<small>KILL STREAK</small>`; }
      } else if (comboShown) { comboShown = false; comboEl.classList.remove('show'); }
      // hint
      if (hintT >= 0) {
        hintT += dt;
        const done = p.def.ability.hold ? p.mslN > 0 || hintT > 14 : (G.input && G.input.moved > 1.2) || hintT > 9;
        if (done) { $('hint').classList.add('gone'); hintT = -1; }
      }
    },

    // --------------------------------------------------------- menu ------
    renderMenu(idx) {
      const d = HEROES[idx], save = G.save;
      const locked = !save.unlocked.includes(d.id);
      $('mHeroName').innerHTML = locked ? `<span class="ico">${icon('lock')}</span> ${d.name}` : d.name;
      set('mHeroTitle', d.title);
      set('mPrimary', d.primary.name); set('mPrimaryDesc', d.primary.desc);
      set('mAbility', d.ability.name); set('mAbilityDesc', d.ability.desc);
      $('mGears').textContent = save.gears;
      if (locked) {
        hide('bPlay'); show('bUnlock');
        const can = save.gears >= d.cost;
        $('bUnlock').disabled = !can;
        $('bUnlock').innerHTML = `UNLOCK &nbsp;${price(d.cost)}`;
      } else { show('bPlay'); hide('bUnlock'); }
      $('mMaps').innerHTML = MAPS.map((m) => `<button class="map${m.id === G.mapId ? ' on' : ''}${m.hard ? ' hard' : ''}" data-map="${m.id}">`
        + `<span class="mi">${icon(m.hard ? 'snow' : 'drop')}</span><span class="mt"><b>${m.name}</b>`
        + `<small>${m.hard ? `HARD · ${icon('scrap')}×${m.gears} · XP ×${m.xp}` : 'NORMAL'}</small></span></button>`).join('');
      const b = mapRec(save, G.mapId).best, M = mapOf(G.mapId);
      $('mBest').textContent = b.wave > 0 ? `Best: wave ${b.wave}  ·  ${b.kills} kills  ·  ${fmtTime(b.time)}`
        : M.hard ? 'No one has walked out of the whiteout.' : 'The dead are waiting.';
      const can = meta.affordable(idx);
      $('dSkills').classList.toggle('hidden', !can.skills);
      $('dShop').classList.toggle('hidden', !can.shop);
      $('dBunker').classList.toggle('hidden', !can.bunker);
      $('dDeck').classList.toggle('hidden', !can.deck);
    },
    // after a purchase: redraw the menu, any open screen, and the sheet
    refreshMeta(idx) {
      UI.renderMenu(idx);
      if (isShown('skills')) UI.renderSkills(idx);
      if (isShown('deck')) UI.renderDeck();
      if (isShown('shop')) UI.renderShop();
      if (isShown('bunker')) UI.renderBunker();
      if (sheetRender) sheetRender();
    },

    // ------------------------------------------------------ skill tree ----
    renderSkills(idx) {
      const hero = HEROES[idx], nodes = heroTree(hero), gears = G.save.gears;
      $('skTitle').textContent = hero.name;
      const t = meta.treeOf(hero.id), spent = nodes.reduce((a, n) => a + (t[n.id] || 0), 0), total = nodes.reduce((a, n) => a + n.max, 0);
      $('skSub').textContent = G.save.unlocked.includes(hero.id) ? `${hero.title}  ·  ${spent} / ${total} ranks` : `${hero.title}  ·  locked`;
      $('skGears').textContent = gears;
      let html = '';
      for (let lane = 0; lane < 3; lane++) {
        html += `<div class="lane"><div class="lane-h">${LANES[lane]}</div>`;
        nodes.filter((n) => n.lane === lane).forEach((n, i) => {
          const st = meta.nodeState(hero, n);
          if (i) html += `<i class="link${t[n.req.id] ? ' on' : ''}"></i>`;
          const state = st.maxed ? 'max' : st.rank ? 'part' : st.lock ? 'locked' : 'avail';
          const afford = !st.lock && !st.maxed && st.cost <= gears;
          const kind = n.kind === 'stat' ? '' : n.card.mastery ? ' mastery' : ' cardn';
          const tag = n.max > 1 ? `${st.rank}/${n.max}` : st.maxed ? `<span class="ico">${icon('check')}</span>` : n.kind === 'upgrade' ? 'MK II' : n.kind === 'unlock' ? (n.card.mastery ? 'MASTERY' : 'NEW CARD') : '';
          html += `<button class="node ${state}${afford ? ' afford' : ''}${kind}" data-id="${n.id}"><span class="n-ring">${icon(n.icon)}${st.lock && !st.rank ? `<span class="n-lock">${icon('lock')}</span>` : ''}</span>`
            + `<span class="n-tag">${tag}</span><span class="n-name">${n.name}</span></button>`;
        });
        html += '</div>';
      }
      $('skTree').innerHTML = html;
    },

    // ------------------------------------------------------------ deck ----
    renderDeck() {
      const s = G.save, used = meta.deckUsed();
      $('dkPts').textContent = `${used} / ${s.deckCap}`;
      $('dkBar').style.transform = `scaleX(${Math.min(1, used / s.deckCap).toFixed(3)})`;
      const cost = meta.expandCost(), ex = $('bExpand');
      ex.innerHTML = s.deckCap >= DECK_MAX ? 'MAX' : `+1 &nbsp;${price(cost)}`;
      ex.disabled = s.deckCap >= DECK_MAX || s.gears < cost;
      // saved loadouts
      let pre = '';
      for (let i = 0; i < PRESETS; i++) {
        const pr = meta.preset(i), cards = pr ? pr.deck.filter((id) => SPECIAL[id]) : [];
        const on = cards.length && cards.length === s.deck.length && cards.every((id) => s.deck.includes(id));
        const icons = cards.slice(0, 4).map((id) => `<i class="r-${SPECIAL[id].rarity}">${icon(SPECIAL[id].icon)}</i>`).join('');
        pre += `<button class="preset${on ? ' on' : ''}${cards.length ? '' : ' empty'}" data-id="${i}"><b>LOADOUT ${i + 1}</b><small>${cards.length ? `${cards.length} cards  ·  ${deckPts(cards)} power` : 'EMPTY'}</small><span class="pre-ico">${icons}</span></button>`;
      }
      $('dkPre').innerHTML = pre;
      const deck = s.deck.map((id) => SPECIAL[id]);
      $('dkIn').innerHTML = deck.length ? deck.map((c) => tile(c, { cls: ' indeck' })).join('') : '<p class="empty">Your deck is empty. Tap a card in your collection to add it.</p>';
      const own = SPECIALS.filter((c) => s.cards[c.id] && !s.deck.includes(c.id));
      $('dkCount').textContent = `·  ${Object.keys(s.cards).length} / ${SPECIALS.length} owned`;
      chips('dkCats', deckCat, countBy(own));
      const rest = own.filter((c) => deckCat === 'all' || c.cat === deckCat);
      $('dkOwn').innerHTML = rest.length ? sortCards(rest, 0).map((c) => tile(c, { cls: meta.deckFits(c.id) ? '' : ' nofit' })).join('')
        : `<p class="empty">${own.length ? 'Nothing of this kind left in your collection.' : Object.keys(s.cards).length ? 'Every card you own is in your deck.' : 'You own no special cards yet.'} The Black Market sells more.</p>`;
    },

    // ---------------------------------------------------- black market ----
    renderShop() {
      const s = G.save;
      $('shGears').textContent = s.gears;
      $('shOwned').textContent = `${Object.keys(s.cards).length} / ${SPECIALS.length} owned`;
      $('shTabStock').classList.toggle('on', shopTab === 0); $('shTabCat').classList.toggle('on', shopTab === 1);
      $('shStockWrap').classList.toggle('hidden', shopTab !== 0); $('shCatWrap').classList.toggle('hidden', shopTab !== 1);
      const off = `-${Math.round(DEAL_OFF * 100)}%`;
      if (shopTab === 0) {
        // the stock: nine cards, three on sale; bought ones stay as SOLD until the next stock
        const stock = s.shop.stock;
        $('shStock').innerHTML = stock.length ? stock.map((e) => {
          const c = SPECIAL[e.id], lv = meta.cardLevel(c.id), cost = meta.cardPrice(c.id);
          let foot;
          if (e.sold) foot = '<span class="st-foot done">SOLD</span>';
          else if (lv >= SPECIAL_MAX_LV) foot = '<span class="st-foot done">MAX</span>';
          else foot = `<span class="st-foot${s.gears >= cost ? ' can' : ''}">${e.deal ? `<s>${meta.cardBasePrice(c.id)}</s>` : ''}${lv ? `<span class="ico">${icon('up')}</span>` : ''}${price(cost)}</span>`;
          const badge = e.sold ? '' : e.deal ? `<span class="badge sale">${off}</span>` : lv ? '<span class="badge indeck">UPGRADE</span>' : '';
          return tile(c, { foot, badge, cls: e.sold ? ' sold' : e.deal ? ' ondeal' : '' });
        }).join('') : '<p class="empty">Sold out: you own every card at its highest level.</p>';
        const rp = meta.restockPrice(), more = SPECIALS.some((c) => meta.cardLevel(c.id) < SPECIAL_MAX_LV);
        $('bRestock').innerHTML = rp ? `<span class="ico">${icon('dice')}</span> RESTOCK &nbsp;${price(rp)}` : `<span class="ico">${icon('dice')}</span> RESTOCK &nbsp;FREE`;
        $('bRestock').disabled = !more || s.gears < rp;
        set('shRestockTxt', rp ? 'Free restock used. New stock after your next run.' : 'One free restock before your next run.');
      } else {
        chips('shCats', shopCat, countBy(SPECIALS));
        $('shSort').textContent = `SORT: ${SORTS[shopSort]}`;
        const list = sortCards(SPECIALS.filter((c) => shopCat === 'all' || c.cat === shopCat), shopSort);
        $('shGrid').innerHTML = list.map((c) => {
          const lv = meta.cardLevel(c.id), cost = meta.cardPrice(c.id), deal = meta.dealOn(c.id), stocked = meta.inStock(c.id);
          let foot;
          if (lv >= SPECIAL_MAX_LV) foot = '<span class="st-foot done">MAX</span>';
          else if (!lv && !stocked) foot = '<span class="st-foot">NOT IN STOCK</span>';
          else foot = `<span class="st-foot${s.gears >= cost ? ' can' : ''}">${lv ? `<span class="ico">${icon('up')}</span>` : ''}${price(cost)}</span>`;
          const badge = deal ? `<span class="badge sale">${off}</span>` : stocked && !lv ? '<span class="badge stock">IN STOCK</span>' : meta.inDeck(c.id) ? '<span class="badge indeck">IN DECK</span>' : '';
          return tile(c, { foot, badge, cls: !lv && !stocked ? ' locked' : '' });
        }).join('');
      }
    },

    // --------------------------------------------------------- bunker -----
    renderBunker() {
      const save = G.save;
      $('bkGears').textContent = save.gears;
      const el = $('perks'); el.innerHTML = '';
      for (const pk of PERKS) {
        const lv = save.perks[pk.id] || 0, cost = perkCost(lv), maxed = lv >= pk.max;
        const row = document.createElement('div'); row.className = 'perk';
        let pips = '<div class="pips">'; for (let i = 0; i < pk.max; i++) pips += `<i class="${i < lv ? 'on' : ''}"></i>`; pips += '</div>';
        row.innerHTML = `<div class="pi">${icon(pk.icon)}</div><div class="pt"><b>${pk.name}</b><small>${lv > 0 ? pk.desc(lv) : 'Not upgraded'}${maxed ? '' : '  →  ' + pk.desc(lv + 1)}</small>${pips}</div>`;
        const btn = document.createElement('button'); btn.className = 'btn';
        btn.innerHTML = maxed ? 'MAX' : price(cost);
        btn.disabled = maxed || save.gears < cost;
        btn.addEventListener('click', (e) => { e.stopPropagation(); h.buyPerk(pk.id); });
        row.appendChild(btn); el.appendChild(row);
      }
    },

    // ------------------------------------------------------- cards -------
    showCards(cards, opts, onPick) {
      const el = $('cards');
      const title = $('luTitle');
      title.textContent = opts.title; title.classList.toggle('crate', !!opts.crate);
      title.style.animation = 'none'; void title.offsetWidth; title.style.animation = '';
      set('luSub', opts.sub);
      set('luHead', opts.head || '');
      $('levelup').dataset.set = opts.kind || '';
      // strains carry their own colour
      const sc = cards[0] && cards[0].color;
      title.style.color = sc || ''; title.style.textShadow = sc ? `0 0 22px ${sc}, 0 4px 0 #000` : '';
      let dots = '';
      for (let i = 1; i <= (opts.steps || 0); i++) dots += `<i class="${i < opts.step ? 'done' : i === opts.step ? 'on' : ''}"></i>`;
      $('luDots').innerHTML = opts.steps > 1 ? dots : '';
      el.innerHTML = '';
      el.classList.toggle('four', cards.length > 3);
      // ignore taps for a moment so a finger lifting off the joystick cannot pick a card by accident
      const armAt = performance.now() + 450;
      let picked = false;
      cards.forEach((c) => {
        const b = document.createElement('button');
        const cls = c.kind === 'special' ? `k-special r-${c.rarity}${c.bm ? ' bm' : ''}` : c.kind === 'hero' ? (c.mastery ? 'k-hero k-mastery' : 'k-hero') : c.kind === 'weapon' ? 'k-weapon' : c.kind === 'evo' ? 'k-evo'
          : c.kind === 'strain' || c.kind === 'mutate' ? 'k-strain' : (c.rarity && c.rarity !== 'common' ? 'r-' + c.rarity : '');
        b.className = 'card ' + cls;
        if (c.color) b.style.setProperty('--rc', c.color);
        let pips = '';
        if (c.pips) {
          pips = '<div class="lvl">';
          for (let i = 0; i < c.pips.max; i++) pips += `<i class="${i < c.pips.have ? 'on' : i === c.pips.have ? 'new' : ''}"></i>`;
          pips += '</div>';
        }
        const badge = c.deck ? '<span class="new-badge">DECK</span>' : c.isNew ? '<span class="new-badge">NEW</span>' : c.kind === 'evo' ? '<span class="new-badge">EVOLVE</span>'
          : c.kind === 'mutate' ? '<span class="new-badge">MUTATE</span>' : '';
        b.innerHTML = `<div class="ci">${icon(c.icon)}</div><div class="ct"><div class="cr">${c.label}</div><div class="cn">${c.name}</div><div class="cd">${c.desc}</div>${pips}</div>${badge}`;
        el.appendChild(b);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          if (performance.now() < armAt || picked) return;
          picked = true;
          b.classList.add('picked');
          el.querySelectorAll('.card').forEach((o) => { if (o !== b) o.classList.add('fade'); });
          setTimeout(() => onPick(c), 330);
        });
      });
      const free = G.run ? G.run.free : 0, rr = (G.run ? G.run.rerolls : 0) + free;
      $('bReroll').disabled = rr <= 0;
      $('bReroll').classList.toggle('hidden', !!opts.noReroll);
      set('rerollTxt', free > 0 ? `REFRESH (${free} FREE${rr > free ? ` +${rr - free}` : ''})` : `REFRESH (${rr})`);
      show('levelup');
    },
    hideCards() { hide('levelup'); },

    // -------------------------------------------------------- pause ------
    showPause() {
      const p = G.player, el = $('pBuild');
      let html = '';
      for (const w of G.weapons.owned) {
        const bm = WEAPONS[w.id].deck ? ' bm' : '';
        html += w.evo ? `<span class="chip evo">${icon(WEAPONS[w.id].icon)}${WEAPONS[w.id].evo.name} <b>★</b></span>` : `<span class="chip${bm}">${icon(WEAPONS[w.id].icon)}${WEAPONS[w.id].name} <b>${w.lv}</b></span>`;
      }
      // weapon cards and kits already show as weapons
      if (p.strain) { const d = STRAIN[p.strain.id]; html += `<span class="chip" style="color:${d.color}">${icon(d.icon)}<span style="color:var(--bone)">${p.strain.stage > 1 ? `${d.name}: ${d.mut}` : d.name}</span></span>`; }
      for (const id in p.specials) { const c = SPECIAL[id]; if (c.weapon || c.kit) continue; html += `<span class="chip sp r-${c.rarity}">${icon(c.icon)}<span>${c.name}${p.specials[id] > 1 ? ' ' + p.specials[id] : ''}</span></span>`; }
      for (const c of p.heroCards) if (p.cards[c.id]) html += `<span class="chip" style="color:var(--c-hero)">${icon(c.icon)}<span style="color:var(--bone)">${c.name}${p.cards[c.id] > 1 ? ' x' + p.cards[c.id] : ''}</span></span>`;
      for (const s of STAT_CARDS) if (p.cards[s.id]) html += `<span class="chip">${icon(s.icon)}${s.name}${p.cards[s.id] > 1 ? ' x' + p.cards[s.id] : ''}</span>`;
      el.innerHTML = html || '<span class="muted">No upgrades yet</span>';
      show('pause');
    },

    // ------------------------------------------------------ game over ----
    showGameOver(r) {
      const st = $('oStats');
      st.innerHTML = [
        ['WAVE', r.wave], ['KILLS', r.kills], ['SURVIVED', fmtTime(r.time)], ['LEVEL', r.level],
        ['BOSSES', r.bosses], ['BEST STREAK', r.combo],
      ].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
      $('oRecord').classList.toggle('hidden', !r.record);
      const pay = r.pay;
      $('oBreak').innerHTML = [
        [`Wave ${r.wave}`, pay.waves], [`${r.bosses} ${r.bosses === 1 ? 'boss' : 'bosses'}`, pay.bosses], [`${r.kills} kills`, pay.kills],
        ...(pay.record ? [['New best', pay.record]] : []),
        ...(pay.extra ? [['Bounties', pay.extra]] : []),
        ...(pay.bonus ? [[`Salvager +${Math.round(r.gearBonus * 100)}%`, pay.bonus]] : []),
        ...(pay.map ? [[`${mapOf(r.map).name} ×${mapOf(r.map).gears}`, pay.map]] : []),
      ].map(([k, v]) => `<span>${k} <b>+${v}</b></span>`).join('');
      const el = $('oGears'); el.textContent = '0';
      const t0 = performance.now(), dur = 900;
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / dur);
        el.textContent = String(Math.round(pay.total * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      hide('hud'); show('over');
    },

    // ---------------------------------------------------------- misc -----
    boot(frac, msg) { $('bootFill').style.width = Math.round(frac * 100) + '%'; if (msg) $('bootMsg').textContent = msg; },
    bootDone() { $('boot').classList.add('done'); setTimeout(() => hide('boot'), 700); },
    fps(v) { $('fps').textContent = v; },
    pop,
  };

  function nextBanner() {
    const b = bannerQ.shift();
    if (!b) return;
    bannerEl.innerHTML = `${b.title}${b.sub ? `<small>${b.sub}</small>` : ''}`;
    bannerEl.classList.toggle('boss-alert', !!b.boss);
    void bannerEl.offsetWidth;
    bannerEl.classList.add('show');
    bannerOn = true; bannerT = b.dur;
  }

  syncSettings();
  return UI;
}
