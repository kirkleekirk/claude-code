// DOM user interface: HUD, banners, level-up cards, menus, bunker and settings.
import { G } from './state.js';
import { HEROES, PERKS, perkCost, WEAPONS, MAX_WEAPONS, STAT_CARDS } from './data.js';
import { icon, hydrateIcons } from './icons.js';
import { fmtTime } from './util.js';

const $ = (id) => document.getElementById(id);
const show = (id) => $(id).classList.remove('hidden');
const hide = (id) => $(id).classList.add('hidden');
const isShown = (id) => !$(id).classList.contains('hidden');

export function createUI(h) {
  hydrateIcons();
  $('bPause').innerHTML = icon('pause');
  $('bSettings').innerHTML = icon('gear');

  const click = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); if (G.audio) { G.audio.unlock(); G.audio.play('click'); } fn(e); });
  click('bPlay', () => h.play());
  click('bUnlock', () => h.unlock());
  click('bPrev', () => h.hero(-1));
  click('bNext', () => h.hero(1));
  click('bBunker', () => { UI.renderBunker(); show('bunker'); });
  click('bHow', () => show('how'));
  click('bSettings', () => UI.openSettings('menu'));
  click('bPauseSettings', () => UI.openSettings('pause'));
  click('bResume', () => h.resume());
  click('bQuit', () => h.quit());
  click('bRetry', () => h.retry());
  click('bMenu', () => h.toMenu());
  click('bReroll', () => h.reroll());
  $('bPause').addEventListener('pointerdown', (e) => { e.stopPropagation(); h.pause(); });
  $('bAbility').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); h.ability(); });
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation(); if (G.audio) G.audio.play('click');
    const id = b.dataset.close; hide(id);
    if (id === 'settings' && settingsFrom === 'pause') show('pause');
  }));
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
  let lastXp = -1, lastBoss = -1, lastCd = '', lastP = -1, abState = '', comboShown = false, lastCombo = -1;
  let hintT = 0;

  const UI = {
    show, hide, isShown,
    syncSettings,
    openSettings(from) { settingsFrom = from; syncSettings(); if (from === 'pause') hide('pause'); show('settings'); },
    closeAllModals() { for (const id of ['levelup', 'pause', 'over', 'bunker', 'settings', 'how']) hide(id); },

    banner(title, sub = '', dur = 2, boss = false) {
      if (bannerQ.length > 2) bannerQ.shift();
      bannerQ.push({ title, sub, dur, boss });
      if (!bannerOn) nextBanner();
    },
    clearBanners() { bannerQ.length = 0; bannerOn = false; bannerEl.classList.remove('show'); },
    bossSpawn() { UI.banner('ABOMINATION', 'Boss incoming', 2.4, true); },
    bossDead() { UI.banner('BOSS SLAIN', 'A supply crate dropped', 2.6); },

    updateSlots() {
      const el = $('hSlots'); let html = '';
      const owned = G.weapons ? G.weapons.owned : [];
      for (let i = 0; i < MAX_WEAPONS; i++) {
        const w = owned[i];
        html += w ? `<div class="slot" title="${WEAPONS[w.id].name}">${icon(WEAPONS[w.id].icon)}<em>${w.lv}</em></div>` : '<div class="slot empty"></div>';
      }
      el.innerHTML = html;
    },

    startRun(def) {
      UI.closeAllModals(); hide('menu'); show('hud');
      $('bAbility').querySelector('.ab-icon').innerHTML = icon(def.ability.icon);
      set('abName', def.ability.name.toUpperCase());
      hide('bossBar'); UI.updateSlots(); UI.clearBanners();
      $('hint').classList.remove('gone'); hintT = 0;
      for (const k in C) delete C[k];
      lastXp = lastBoss = lastP = -1; lastCd = ''; abState = ''; comboShown = false; lastCombo = -1;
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
      set('hKills', String(run.kills));
      set('hTime', fmtTime(run.time));
      set('hWave', `WAVE ${W.wave}`);
      let sub = '';
      if (W.state === 'break') sub = `Next wave in ${Math.ceil(W.breakT)}`;
      else if (W.isBoss && G.zombies.boss && G.zombies.boss.alive) sub = 'Kill the abomination';
      else sub = `${W.remaining} undead left`;
      set('hWaveSub', sub);
      // boss
      const b = G.zombies.boss;
      if (b && b.alive && b.y > -2.5) {
        if (lastBoss < 0) { show('bossBar'); lastBoss = 2; }
        const f = Math.max(0, b.hp / b.maxHp);
        if (Math.abs(f - lastBoss) > 0.002) { lastBoss = f; bossFill.style.transform = `scaleX(${f.toFixed(3)})`; }
        set('bossName', b.enraged ? 'ABOMINATION  ·  ENRAGED' : 'ABOMINATION');
      } else if (lastBoss >= 0) { hide('bossBar'); lastBoss = -1; }
      // ability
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
      // combo
      if (run.combo >= 8 && run.comboT > 0) {
        if (!comboShown) { comboShown = true; comboEl.classList.add('show'); }
        if (run.combo !== lastCombo) { lastCombo = run.combo; comboEl.innerHTML = `x${run.combo}<small>KILL STREAK</small>`; }
      } else if (comboShown) { comboShown = false; comboEl.classList.remove('show'); }
      // hint
      if (hintT >= 0) {
        hintT += dt;
        if ((G.input && G.input.moved > 1.2) || hintT > 9) { $('hint').classList.add('gone'); hintT = -1; }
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
      $('mScrap').textContent = save.scrap;
      if (locked) {
        hide('bPlay'); show('bUnlock');
        const can = save.scrap >= d.cost;
        $('bUnlock').disabled = !can;
        $('bUnlock').innerHTML = `UNLOCK &nbsp;<span class="ico">${icon('scrap')}</span> ${d.cost}`;
      } else { show('bPlay'); hide('bUnlock'); }
      const b = save.best;
      $('mBest').textContent = b.wave > 0 ? `Best: wave ${b.wave}  ·  ${b.kills} kills  ·  ${fmtTime(b.time)}` : 'The dead are waiting.';
    },

    // ------------------------------------------------------- cards -------
    showCards(cards, opts, onPick) {
      const el = $('cards');
      const title = $('luTitle');
      title.textContent = opts.title; title.classList.toggle('crate', !!opts.crate);
      title.style.animation = 'none'; void title.offsetWidth; title.style.animation = '';
      set('luSub', opts.sub);
      el.innerHTML = '';
      // ignore taps for a moment so a finger lifting off the joystick cannot pick a card by accident
      const armAt = performance.now() + 450;
      let picked = false;
      cards.forEach((c) => {
        const b = document.createElement('button');
        const cls = c.kind === 'hero' ? 'k-hero' : c.kind === 'weapon' ? 'k-weapon' : (c.rarity && c.rarity !== 'common' ? 'r-' + c.rarity : '');
        b.className = 'card ' + cls;
        let pips = '';
        if (c.pips) {
          pips = '<div class="lvl">';
          for (let i = 0; i < c.pips.max; i++) pips += `<i class="${i < c.pips.have ? 'on' : i === c.pips.have ? 'new' : ''}"></i>`;
          pips += '</div>';
        }
        b.innerHTML = `<div class="ci">${icon(c.icon)}</div><div class="ct"><div class="cr">${c.label}</div><div class="cn">${c.name}</div><div class="cd">${c.desc}</div>${pips}</div>${c.isNew ? '<span class="new-badge">NEW</span>' : ''}`;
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
      const rr = G.run ? G.run.rerolls : 0;
      $('bReroll').disabled = rr <= 0;
      $('bReroll').classList.toggle('hidden', !!opts.noReroll);
      set('rerollTxt', `REROLL (${rr})`);
      show('levelup');
    },
    hideCards() { hide('levelup'); },

    // -------------------------------------------------------- pause ------
    showPause() {
      const p = G.player, el = $('pBuild');
      let html = '';
      for (const w of G.weapons.owned) html += `<span class="chip">${icon(WEAPONS[w.id].icon)}${WEAPONS[w.id].name} <b>${w.lv}</b></span>`;
      const hero = HEROES.find((d) => d.id === p.def.id);
      for (const c of hero.cards) if (p.cards[c.id]) html += `<span class="chip" style="color:var(--c-hero)">${icon(c.icon)}<span style="color:var(--bone)">${c.name}${p.cards[c.id] > 1 ? ' x' + p.cards[c.id] : ''}</span></span>`;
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
      const el = $('oScrap'); el.textContent = '0';
      const t0 = performance.now(), dur = 900;
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / dur);
        el.textContent = String(Math.round(r.scrap * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      hide('hud'); show('over');
    },

    // -------------------------------------------------------- bunker -----
    renderBunker() {
      const save = G.save;
      $('bkScrap').textContent = save.scrap;
      const el = $('perks'); el.innerHTML = '';
      for (const pk of PERKS) {
        const lv = save.perks[pk.id] || 0, cost = perkCost(lv), maxed = lv >= pk.max;
        const row = document.createElement('div'); row.className = 'perk';
        let pips = '<div class="pips">'; for (let i = 0; i < pk.max; i++) pips += `<i class="${i < lv ? 'on' : ''}"></i>`; pips += '</div>';
        row.innerHTML = `<div class="pi">${icon(pk.icon)}</div><div class="pt"><b>${pk.name}</b><small>${lv > 0 ? pk.desc(lv) : 'Not upgraded'}${maxed ? '' : '  →  ' + pk.desc(lv + 1)}</small>${pips}</div>`;
        const btn = document.createElement('button'); btn.className = 'btn';
        btn.innerHTML = maxed ? 'MAX' : `<span class="ico">${icon('scrap')}</span>${cost}`;
        btn.disabled = maxed || save.scrap < cost;
        btn.addEventListener('click', (e) => { e.stopPropagation(); h.buyPerk(pk.id); });
        row.appendChild(btn); el.appendChild(row);
      }
    },

    // ---------------------------------------------------------- misc -----
    boot(frac, msg) { $('bootFill').style.width = Math.round(frac * 100) + '%'; if (msg) $('bootMsg').textContent = msg; },
    bootDone() { $('boot').classList.add('done'); setTimeout(() => hide('boot'), 700); },
    fps(v) { $('fps').textContent = v; },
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
