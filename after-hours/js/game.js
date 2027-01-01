/* After Hours: game flow, input, and the ?dev=1 panel. */
window.AH = window.AH || {};

(function (AH) {
  'use strict';

  const E = AH.engine;
  const UI = AH.ui;

  let running = false; // a run is in progress (false on the title and ending screens)
  let pending = 0;     // transitions queued or running: ignore input while > 0
  let queue = Promise.resolve();
  let seq = null;      // the beat or scene being played
  let skipTimer = 0;
  let returnTo = showTitle;

  /* ── screens outside a run ─────────────────────────────────────────── */

  const isBusy = () => pending > 0;

  // Fade out, run `midpoint`, fade in. Calls queue up, so a screen change is never dropped.
  function go(midpoint) {
    pending += 1;
    queue = queue
      .then(() => UI.transition(midpoint))
      .catch((err) => console.error(err))
      .then(() => {
        pending -= 1;
        queueSkip();
      });
    return queue;
  }

  function drawTitle() {
    running = false;
    seq = null;
    UI.stopTyping();
    UI.stage.clear();
    UI.stage.bg('bg_cafe');
    UI.title({ resume: resumeLatest, newGame: askNewGame, gallery: () => openGallery(showTitle), endings: () => openEndings(showTitle) });
    UI.show('title');
    UI.audio.music('music_title');
  }

  function showTitle() {
    return go(drawTitle);
  }

  function openGallery(back) {
    returnTo = back;
    go(() => { UI.gallery(back); UI.show('gallery'); });
  }

  function openEndings(back) {
    returnTo = back;
    go(() => { UI.endings(back); UI.show('endings'); });
  }

  function quitToTitle() {
    if (running) E.autosave(AH.state);
    showTitle();
  }

  /* ── starting and resuming ─────────────────────────────────────────── */

  function newGame() {
    AH.state = E.newState();
    running = true;
    E.autosave(AH.state);
    UI.audio.sfx('sfx_confirm');
    enterPhase();
  }

  function askNewGame() {
    const auto = E.loadSaves().auto;
    if (auto && auto.phase !== 'ending') {
      UI.confirm('Start a new game?', 'Your autosave (night ' + auto.night + ') will be replaced. Your three slots are kept.', 'New game', newGame);
    } else newGame();
  }

  function resumeLatest() {
    const save = E.latestSave();
    if (save) load(save);
  }

  function load(save) {
    const state = E.cleanState(save);
    if (!state) return UI.toast('That save couldn’t be read.');
    AH.state = state;
    running = true;
    UI.audio.sfx('sfx_confirm');
    enterPhase();
  }

  function enterPhase() {
    const s = AH.state;
    preloadNight(s.night);
    if (s.phase === 'beat') return playSequence(E.beatById(s.pos.id), 'beat', s.pos);
    if (s.phase === 'scene') return s.pos ? playSequence(E.sceneById(s.pos.id), 'scene', s.pos) : startScene();
    if (s.phase === 'wrap') return showWrap();
    if (s.phase === 'ending') return showEnding();
    return showShift();
  }

  function preloadNight(night) {
    const ids = new Set();
    AH.BEATS.concat(AH.SCENES).filter((d) => d.night === night || d.night === 'any').forEach((d) => {
      ids.add(d.bg || AH.LOCATIONS[d.loc].bg);
      if (d.escalation) ids.add(d.escalation.cg);
      const lines = d.lines.concat(...d.choices.map((c) => c.responseLines || []));
      lines.forEach((l) => { ids.add(l.sprite); ids.add(l.cg); });
    });
    UI.preload(Array.from(ids));
  }

  /* ── shift phase ───────────────────────────────────────────────────── */

  const SHIFT_CLOCK = { 2: '8:00 PM', 1: '11:20 PM' };

  function showShift() {
    const s = AH.state;
    s.phase = 'shift';
    s.pos = null;
    seq = null;
    if (s.energy <= 0) return startScene();
    E.autosave(s);
    return go(() => {
      UI.stage.clear();
      UI.stage.bg('bg_cafe');
      UI.hud(s);
      UI.plate('cafe', s, SHIFT_CLOCK[s.energy]);
      UI.shift(s, E.beatsFor(s), startBeat);
      UI.show('shift');
      UI.audio.music('music_night');
    });
  }

  function startBeat(beat) {
    AH.state.energy -= 1;
    playSequence(beat, 'beat', null);
  }

  /* ── scene phase ───────────────────────────────────────────────────── */

  function startScene() {
    const scene = E.pickScene(AH.state);
    AH.state.phase = 'scene';
    AH.state.pos = null;
    return scene ? playSequence(scene, 'scene', null) : showWrap();
  }

  /* ── playing a beat or scene ───────────────────────────────────────── */

  function playSequence(def, kind, pos) {
    const s = AH.state;
    s.phase = kind;
    s.pos = pos || { id: def.id, part: 'lines', choice: null, line: null, anchor: null, repeat: s.tonight.includes(def.id) };
    seq = { def: def, kind: kind, frames: [], index: 0 };
    buildPart();
    E.autosave(s);
    return go(() => {
      UI.clearChoices();
      UI.stage.clear();
      UI.stage.bg(def.bg || AH.LOCATIONS[def.loc].bg);
      UI.hud(s);
      UI.show('play');
      if (!seq.frames.length) return endPart();
      showFrame();
      if (s.pos.part === 'choices') showChoices();
    });
  }

  // (Re)builds the current part's frames and finds our place in them by line id.
  function buildPart() {
    const pos = AH.state.pos;
    seq.frames = E.buildFrames(seq.def, seq.kind, AH.state, { part: pos.part, choice: pos.choice, repeat: pos.repeat });
    if (pos.part === 'choices') {
      seq.index = Math.max(0, seq.frames.length - 1);
      return;
    }
    const at = (id) => seq.frames.findIndex((f) => f.line.id === id);
    seq.index = Math.max(0, at(pos.line) >= 0 ? at(pos.line) : at(pos.anchor));
  }

  function showFrame() {
    const frame = seq.frames[seq.index];
    const item = frame.line;
    const pos = AH.state.pos;
    const alreadySeen = E.isSeen(item.id);
    pos.line = item.id;
    pos.anchor = frame.anchor;

    UI.plate(seq.def.loc, AH.state, frame.clock || SHIFT_CLOCK[AH.state.energy + 1]);
    UI.stage.sprite(frame.sprite, !!frame.sprite && frame.sprite.startsWith(item.who + '_'));
    UI.stage.cg(frame.cg, frame.intensity);
    [frame.cg, frame.unlock].forEach((id) => {
      if (E.unlockCg(id)) UI.toast('Gallery: ' + AH.ART[id].title);
    });
    UI.audio.music(frame.music);
    UI.audio.sfx(item.sfx);
    UI.fx(item.fx);
    UI.say(item, E.settings.skipSeen && alreadySeen);
    seq.skippable = alreadySeen;
    E.markSeen(item.id);
    queueSkip();
  }

  // Skip-seen: lines you've read before move along by themselves. Choices always stop it.
  function queueSkip() {
    clearTimeout(skipTimer);
    if (!E.settings.skipSeen || !seq || !seq.skippable || AH.state.pos === null || AH.state.pos.part === 'choices') return;
    skipTimer = setTimeout(() => {
      if (UI.modalOpen() || isBusy()) return queueSkip();
      next();
    }, 110);
  }

  // Space, Enter, or a tap on the stage.
  function advance() {
    if (isBusy() || UI.modalOpen() || UI.screen() !== 'play' || !seq) return;
    if (UI.finishTyping()) return;
    next();
  }

  function next() {
    if (!seq || !AH.state.pos || AH.state.pos.part === 'choices') return;
    if (seq.index < seq.frames.length - 1) {
      seq.index += 1;
      showFrame();
    } else endPart();
  }

  function endPart() {
    const pos = AH.state.pos;
    if (pos.part === 'lines' && E.choicesFor(seq.def, AH.state).length) {
      pos.part = 'choices';
      E.autosave(AH.state);
      showChoices();
    } else finishSequence();
  }

  function showChoices() {
    clearTimeout(skipTimer);
    UI.finishTyping();
    UI.choices(E.choicesFor(seq.def, AH.state), pickChoice);
  }

  function pickChoice(entry) {
    const s = AH.state;
    const deltas = E.applyChoice(s, entry.choice);
    UI.hud(s, deltas);
    Object.assign(s.pos, { part: 'response', choice: entry.index, line: null, anchor: null });
    buildPart();
    E.autosave(s);
    if (seq.frames.length) showFrame();
    else finishSequence();
  }

  function finishSequence() {
    const s = AH.state;
    const def = seq.def;
    const kind = seq.kind;
    seq = null;
    s.pos = null;
    clearTimeout(skipTimer);
    if (kind === 'scene') return showWrap();
    s.tonight.push(def.id);
    if (def.once && !s.doneBeats.includes(def.id)) s.doneBeats.push(def.id);
    return showShift();
  }

  /* ── wrap + ending ─────────────────────────────────────────────────── */

  function showWrap() {
    const s = AH.state;
    s.phase = 'wrap';
    s.pos = null;
    E.autosave(s);
    return go(() => {
      UI.stage.clear();
      UI.stage.bg('bg_cafe');
      UI.hud(s);
      UI.plate('cafe', s, 'closed');
      UI.show('wrap');
      UI.wrap(s, leaveWrap);
      UI.audio.music('music_night');
    });
  }

  function leaveWrap() {
    if (isBusy()) return;
    UI.audio.sfx('sfx_confirm');
    if (AH.state.night >= E.NIGHTS) return showEnding();
    E.startNight(AH.state, AH.state.night + 1);
    enterPhase();
  }

  function showEnding(forced) {
    const s = AH.state;
    const def = forced || E.endingById(s.endingId) || E.pickEnding(s);
    s.phase = 'ending';
    s.endingId = def.id;
    s.pos = null;
    E.autosave(s);
    const isNew = E.recordEnding(def.id);
    E.unlockCg(def.art);
    const draw = (fresh) => () => {
      running = false;
      UI.stage.clear();
      UI.stage.bg('bg_cafe');
      const back = () => go(draw(false));
      UI.ending(def, fresh, { title: showTitle, newGame: askNewGame, endings: () => openEndings(back), gallery: () => openGallery(back) });
      UI.show('ending');
      UI.audio.music('music_ending');
    };
    return go(draw(isNew));
  }

  /* ── input ─────────────────────────────────────────────────────────── */

  function onKey(e) {
    UI.audio.unlock();
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (UI.closeTop()) return;
      if (['gallery', 'endings'].includes(UI.screen())) returnTo();
      else if (!isBusy()) UI.openSettings();
      return;
    }
    if (UI.modalOpen() || isBusy()) return;
    const target = e.target instanceof Element ? e.target : document.body;
    if (target.closest('input, textarea, select')) return;
    if (/^[1-9]$/.test(e.key) && ['play', 'shift'].includes(UI.screen())) {
      if (!e.repeat && UI.pickNumber(Number(e.key))) e.preventDefault();
      return;
    }
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (UI.screen() !== 'play' || target.closest('button')) return; // focused buttons handle themselves
    e.preventDefault();
    if (!e.repeat) advance();
  }

  function onStageClick(e) {
    if (e.target.closest('button, #choices')) return;
    advance();
  }

  /* ── dev panel (?dev=1 only) ───────────────────────────────────────── */

  function devPanel() {
    const { el, button } = UI;
    const select = (items, label) => el('select', { 'aria-label': label }, items.map(([value, text]) => el('option', { value: value }, text)));
    const jump = (fn) => () => { UI.closeAll(); running = true; seq = null; fn(); };

    const night = select([1, 2, 3, 4, 5].map((n) => [n, 'Night ' + n]), 'Night');
    const scene = select(AH.SCENES.map((s) => [s.id, s.id]).concat(AH.BEATS.map((b) => [b.id, b.id])), 'Scene or beat');
    const end = select(AH.ENDINGS.map((e) => [e.id, e.id]), 'Ending');
    const stats = ['bond', 'heat', 'tips'].map((key) => {
      const input = el('input', { type: 'number', min: 0, max: key === 'tips' ? 9999 : 100, 'aria-label': key });
      input.addEventListener('change', () => {
        AH.state.stats[key] = E.cleanState({ stats: { [key]: input.value } }).stats[key];
        refresh();
      });
      return [key, input];
    });
    const flags = Object.keys(AH.FLAGS).map((flag) => {
      const input = el('input', { type: 'checkbox' });
      input.addEventListener('change', () => {
        if (input.checked) E.addFlag(AH.state, flag);
        else AH.state.flags = AH.state.flags.filter((f) => f !== flag);
        refresh();
      });
      return [flag, input];
    });
    const report = el('pre', {});

    function sync() {
      stats.forEach(([key, input]) => { if (document.activeElement !== input) input.value = AH.state.stats[key]; });
      flags.forEach(([flag, input]) => { input.checked = AH.state.flags.includes(flag); });
      const s = AH.state;
      report.textContent = `n${s.night} ${s.phase} e${s.energy} ${s.contentLevel}\n${s.pos ? s.pos.id + ' ' + s.pos.part + ' ' + (s.pos.line || '') : ''}`;
    }

    // Redraw whatever depends on stats or flags.
    function refresh() {
      UI.hud(AH.state);
      if (UI.screen() === 'shift') UI.shift(AH.state, E.beatsFor(AH.state), startBeat);
      if (UI.screen() === 'play' && seq && AH.state.pos.part === 'choices') showChoices();
      sync();
    }

    const problems = E.validate();
    if (problems.length) console.warn('After Hours data check:\n' + problems.join('\n'));

    const panel = el('details', { id: 'dev', open: true },
      el('summary', {}, 'dev · ' + (problems.length ? problems.length + ' data problems' : 'data OK')),
      el('div', { class: 'dev__row' }, night, button('Go', jump(() => { E.startNight(AH.state, Number(night.value)); enterPhase(); }))),
      el('div', { class: 'dev__row' }, scene, button('Go', jump(() => {
        const def = E.sceneById(scene.value) || E.beatById(scene.value);
        const kind = E.sceneById(scene.value) ? 'scene' : 'beat';
        E.startNight(AH.state, def.night === 'any' ? AH.state.night : def.night);
        if (kind === 'beat') AH.state.energy -= 1;
        else AH.state.energy = 0;
        playSequence(def, kind, null);
      }))),
      el('div', { class: 'dev__row' }, end, button('Go', jump(() => showEnding(E.endingById(end.value))))),
      el('div', { class: 'dev__row' }, stats.map(([key, input]) => el('label', {}, key, input))),
      el('div', { class: 'dev__flags' }, flags.map(([flag, input]) => el('label', {}, input, flag))),
      el('div', { class: 'dev__row' }, button('Unlock gallery', () => {
        Object.values(AH.ART).filter((a) => a.kind === 'cg').forEach((a) => E.unlockCg(a.id));
        UI.toast('Gallery unlocked.');
      })),
      report);
    document.body.append(panel);
    setInterval(sync, 400);
    sync();
  }

  /* ── boot ──────────────────────────────────────────────────────────── */

  UI.init({
    inRun: () => running,
    toTitle: quitToTitle,
    load: load,
    save(index) {
      E.saveSlot(index, AH.state);
      UI.toast(E.isPersistent() ? 'Saved to slot ' + (index + 1) + '.' : 'Saved until you close this tab.');
    },
    reset() {
      E.resetProgress();
      AH.state = E.newState();
      running = false;
      UI.toast('Progress reset.');
      showTitle();
    },
    imported() {
      running = false;
      showTitle();
    },
    settingChanged(key) {
      // Content level can change mid-scene: rebuild around the line on screen.
      if (key === 'contentLevel' && seq && AH.state.pos) {
        const before = AH.state.pos.line;
        buildPart();
        if (AH.state.pos.part !== 'choices' && seq.frames[seq.index] && seq.frames[seq.index].line.id !== before) showFrame();
      }
      if (key === 'skipSeen') queueSkip();
    }
  });

  document.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', () => UI.audio.unlock());
  document.getElementById('screen-play').addEventListener('click', onStageClick);

  // Closing the tab or switching apps mid-line keeps your place.
  const keepPlace = () => { if (running) E.autosave(AH.state); };
  window.addEventListener('pagehide', keepPlace);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepPlace(); });

  UI.preload(['bg_cafe', 'roxy_grin', 'wren_smile', 'malo_tilt']);
  drawTitle();
  if (new URLSearchParams(window.location.search).get('dev') === '1') devPanel();

  AH.game = { newGame, load, advance, showTitle };
})(window.AH);
