/* After Hours: engine. State, rules, sequencing, saves. No DOM in this file. */
window.AH = window.AH || {};

(function (AH) {
  'use strict';

  const SAVE_KEY = 'afterhours_v1';
  const META_KEY = 'afterhours_meta_v1';
  const SETTINGS_KEY = 'afterhours_settings_v1';
  const NIGHTS = 5;
  const ENERGY = 2;
  const SLOTS = 3;
  const PHASES = ['shift', 'beat', 'scene', 'wrap', 'ending'];
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  /* ── storage: localStorage with an in-memory fallback ──────────────── */

  const memory = {};
  let persistent = true;

  function readKey(key) {
    if (persistent) {
      try {
        return window.localStorage.getItem(key);
      } catch (err) {
        persistent = false;
      }
    }
    return has(memory, key) ? memory[key] : null;
  }

  function writeKey(key, value) {
    memory[key] = value;
    if (!persistent) return false;
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (err) {
      persistent = false;
      return false;
    }
  }

  function removeKey(key) {
    delete memory[key];
    try {
      window.localStorage.removeItem(key);
    } catch (err) {
      persistent = false;
    }
  }

  function readJSON(key) {
    try {
      return JSON.parse(readKey(key));
    } catch (err) {
      return null;
    }
  }

  /* ── small helpers ─────────────────────────────────────────────────── */

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

  function toInt(value, lo, hi, fallback) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? clamp(n, lo, hi) : fallback;
  }

  function idList(value) {
    if (!Array.isArray(value)) return [];
    return Array.from(new Set(value.filter((v) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v))));
  }

  const findById = (list, id) => (list || []).find((item) => item.id === id) || null;
  const beatById = (id) => findById(AH.BEATS, id);
  const sceneById = (id) => findById(AH.SCENES, id);
  const endingById = (id) => findById(AH.ENDINGS, id);

  /* ── settings ──────────────────────────────────────────────────────── */

  const DEFAULT_SETTINGS = {
    textSpeed: 'Normal',
    skipSeen: false,
    music: 0.7,
    sfx: 0.8,
    reducedMotion: null, // null = follow the OS preference
    contentLevel: 'Suggestive'
  };

  function cleanSettings(raw) {
    const s = isObject(raw) ? raw : {};
    const volume = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 1) : d);
    return {
      textSpeed: ['Slow', 'Normal', 'Fast', 'Instant'].includes(s.textSpeed) ? s.textSpeed : DEFAULT_SETTINGS.textSpeed,
      skipSeen: s.skipSeen === true,
      music: volume(s.music, DEFAULT_SETTINGS.music),
      sfx: volume(s.sfx, DEFAULT_SETTINGS.sfx),
      reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : null,
      contentLevel: s.contentLevel === 'Explicit' ? 'Explicit' : 'Suggestive'
    };
  }

  const settings = cleanSettings(readJSON(SETTINGS_KEY));

  function setSetting(key, value) {
    const next = Object.assign({}, settings);
    next[key] = value;
    Object.assign(settings, cleanSettings(next));
    // The adult layer reads state.contentLevel, so keep the live run in step.
    if (AH.state) AH.state.contentLevel = settings.contentLevel;
    return writeKey(SETTINGS_KEY, JSON.stringify(settings));
  }

  /* ── meta: endings seen, gallery, seen lines (outlives a run) ──────── */

  function cleanMeta(raw) {
    const m = isObject(raw) ? raw : {};
    return { v: 1, endings: idList(m.endings), gallery: idList(m.gallery), seen: idList(m.seen) };
  }

  let meta = cleanMeta(readJSON(META_KEY));
  let seenSet = new Set(meta.seen);

  const saveMeta = () => writeKey(META_KEY, JSON.stringify(meta));

  function markSeen(lineId) {
    if (!lineId || seenSet.has(lineId)) return;
    seenSet.add(lineId);
    meta.seen.push(lineId);
    saveMeta();
  }

  // Returns true only when this call is what unlocked it.
  function unlockCg(cgId) {
    if (!cgId || !AH.ART[cgId] || meta.gallery.includes(cgId)) return false;
    meta.gallery.push(cgId);
    saveMeta();
    return true;
  }

  function recordEnding(endingId) {
    if (meta.endings.includes(endingId)) return false;
    meta.endings.push(endingId);
    saveMeta();
    return true;
  }

  /* ── run state ─────────────────────────────────────────────────────── */

  function newState() {
    return {
      v: 1,
      night: 1,
      phase: 'shift',
      energy: ENERGY,
      stats: { bond: 0, heat: 0, tips: 0 },
      nightStart: { bond: 0, heat: 0, tips: 0 },
      nightFlags: [],
      flags: [],
      doneBeats: [],
      tonight: [],
      pos: null,
      endingId: null,
      contentLevel: settings.contentLevel,
      savedAt: 0
    };
  }

  function cleanStats(raw) {
    const s = isObject(raw) ? raw : {};
    return {
      bond: toInt(s.bond, 0, 100, 0),
      heat: toInt(s.heat, 0, 100, 0),
      tips: toInt(s.tips, 0, 9999, 0)
    };
  }

  /* pos = where we are inside a beat or scene:
   * { id, part:'lines'|'choices'|'response', choice:number|null,
   *   line:'<line id>'|null, anchor:'<last base line id>'|null, repeat:boolean } */
  function cleanPos(raw, phase) {
    if (!isObject(raw)) return null;
    const def = phase === 'beat' ? beatById(raw.id) : phase === 'scene' ? sceneById(raw.id) : null;
    if (!def) return null;
    const count = (def.choices || []).length;
    const part = ['lines', 'choices', 'response'].includes(raw.part) ? raw.part : 'lines';
    const choice = Number.isInteger(raw.choice) && raw.choice >= 0 && raw.choice < count ? raw.choice : null;
    return {
      id: def.id,
      part: part === 'response' && choice === null ? 'lines' : part,
      choice: choice,
      line: typeof raw.line === 'string' ? raw.line : null,
      anchor: typeof raw.anchor === 'string' ? raw.anchor : null,
      repeat: raw.repeat === true
    };
  }

  // Accepts anything (old saves, hand-edited JSON) and returns a playable state or null.
  function cleanState(raw) {
    if (!isObject(raw) || !isObject(raw.stats)) return null;
    const s = newState();
    s.night = toInt(raw.night, 1, NIGHTS, 1);
    s.phase = PHASES.includes(raw.phase) ? raw.phase : 'shift';
    s.energy = toInt(raw.energy, 0, ENERGY, ENERGY);
    s.stats = cleanStats(raw.stats);
    s.nightStart = cleanStats(raw.nightStart);
    s.nightFlags = idList(raw.nightFlags);
    s.flags = idList(raw.flags);
    s.doneBeats = idList(raw.doneBeats).filter(beatById);
    s.tonight = Array.isArray(raw.tonight) ? raw.tonight.filter((id) => !!beatById(id)).slice(0, ENERGY) : [];
    s.pos = cleanPos(raw.pos, s.phase);
    s.endingId = endingById(raw.endingId) ? raw.endingId : null;
    s.savedAt = toInt(raw.savedAt, 0, Number.MAX_SAFE_INTEGER, 0);
    if (s.phase === 'beat' && !s.pos) s.phase = 'shift';
    return s;
  }

  function startNight(state, night) {
    state.night = clamp(night, 1, NIGHTS);
    state.phase = 'shift';
    state.energy = ENERGY;
    state.tonight = [];
    state.pos = null;
    state.endingId = null;
    state.nightStart = Object.assign({}, state.stats);
    state.nightFlags = [];
  }

  /* ── conditions ────────────────────────────────────────────────────── */

  const flagLabel = (flag) => (AH.FLAGS && AH.FLAGS[flag] && AH.FLAGS[flag].label) || flag.replace(/_/g, ' ');

  // Returns { ok, missing:[human-readable requirement, ...] }
  function check(cond, state) {
    const c = cond || {};
    const missing = [];
    if (has(c, 'minBond') && state.stats.bond < c.minBond) missing.push('Bond ' + c.minBond);
    if (has(c, 'minHeat') && state.stats.heat < c.minHeat) missing.push('Heat ' + c.minHeat);
    if (has(c, 'minTips') && state.stats.tips < c.minTips) missing.push('$' + c.minTips + ' in tips');
    (c.flags || []).forEach((f) => {
      if (!state.flags.includes(f)) missing.push(flagLabel(f));
    });
    (c.notFlags || []).forEach((f) => {
      if (state.flags.includes(f)) missing.push('Not after: ' + flagLabel(f));
    });
    return { ok: missing.length === 0, missing: missing };
  }

  // A choice can never be picked if its tip cost is more than you have,
  // even if the author forgot to add cond.minTips.
  function checkChoice(choice, state) {
    const result = check(choice.cond, state);
    const cost = -((choice.effects && choice.effects.tips) || 0);
    if (cost > state.stats.tips && !(choice.cond && has(choice.cond, 'minTips'))) {
      result.ok = false;
      result.missing.push('$' + cost + ' in tips');
    }
    return result;
  }

  // Choices as the UI should draw them. `index` is the position in def.choices.
  function choicesFor(def, state) {
    return (def.choices || [])
      .map((choice, index) => {
        const result = checkChoice(choice, state);
        const hint = result.ok ? '' : choice.hint || 'Needs: ' + result.missing.join(' · ');
        return { choice: choice, index: index, ok: result.ok, hint: hint };
      })
      .filter((entry) => entry.ok || !entry.choice.hidden);
  }

  function pickByPriority(list, state) {
    return (
      list
        .filter((item) => check(item.cond, state).ok)
        .sort((a, b) => b.priority - a.priority)[0] || null
    );
  }

  const pickScene = (state) => pickByPriority(AH.SCENES.filter((s) => s.night === state.night), state);
  const pickEnding = (state) => pickByPriority(AH.ENDINGS, state);

  function beatsFor(state) {
    return AH.BEATS.filter((b) => b.night === 'any' || b.night === state.night)
      .filter((b) => !(b.once && state.doneBeats.includes(b.id)))
      .map((beat) => {
        const result = check(beat.cond, state);
        return {
          beat: beat,
          ok: result.ok,
          hint: result.ok ? '' : 'Needs: ' + result.missing.join(' · '),
          again: state.tonight.includes(beat.id)
        };
      });
  }

  /* ── applying a choice ─────────────────────────────────────────────── */

  function addFlag(state, flag) {
    if (state.flags.includes(flag)) return false;
    state.flags.push(flag);
    if (!state.nightFlags.includes(flag)) state.nightFlags.push(flag);
    return true;
  }

  // Mutates state, returns the actual (post-clamp) deltas.
  function applyChoice(state, choice) {
    const fx = choice.effects || {};
    const before = Object.assign({}, state.stats);
    state.stats.bond = clamp(before.bond + (fx.bond || 0), 0, 100);
    state.stats.heat = clamp(before.heat + (fx.heat || 0), 0, 100);
    state.stats.tips = Math.max(0, before.tips + (fx.tips || 0));
    (choice.setFlags || []).forEach((flag) => addFlag(state, flag));
    return {
      bond: state.stats.bond - before.bond,
      heat: state.stats.heat - before.heat,
      tips: state.stats.tips - before.tips
    };
  }

  /* ── sequencing: turn a beat or scene into resolved frames ─────────── */

  /* The optional adult layer. Returns the entry only when every gate is open:
   * content level is Explicit AND window.AH.ADULT has a usable entry for this scene. */
  function adultEntry(def, kind, state) {
    if (kind !== 'scene' || state.contentLevel !== 'Explicit' || !isObject(AH.ADULT)) return null;
    const entry = has(AH.ADULT, def.id) ? AH.ADULT[def.id] : null;
    if (!isObject(entry) || !Array.isArray(entry.lines) || entry.lines.length === 0) return null;
    const ids = (def.lines || []).map((l) => l.id);
    (def.choices || []).forEach((c) => (c.responseLines || []).forEach((l) => ids.push(l.id)));
    if (ids.includes(entry.insertAfter)) return { entry: entry, after: entry.insertAfter };
    const fallback = def.escalation && def.escalation.afterLine;
    if (!ids.includes(fallback)) return null;
    console.warn('AH.ADULT.' + def.id + ': unknown insertAfter "' + entry.insertAfter + '", using ' + fallback);
    return { entry: entry, after: fallback };
  }

  // Sprite rule: explicit sprite wins; same speaker keeps theirs; a new speaker
  // gets <who>_neutral if that art id exists, otherwise the sprite hides.
  function resolveSprite(line, carry) {
    if (has(line, 'sprite')) return line.sprite || null;
    if (line.who === carry.who) return carry.sprite;
    return AH.ART[line.who + '_neutral'] ? line.who + '_neutral' : null;
  }

  // CG rule: a line's cg stays up until a line with cg:null (or another cg), or the sequence ends.
  function step(line, carry) {
    carry.sprite = resolveSprite(line, carry);
    carry.who = line.who;
    if (has(line, 'cg')) carry.cg = line.cg || null;
    if (!carry.cg) carry.intensity = 0;
    if (line.music) carry.music = line.music;
    if (line.clock) carry.clock = line.clock;
  }

  function toFrame(line, carry, extra) {
    return Object.assign(
      { line: line, sprite: carry.sprite, cg: carry.cg, music: carry.music, clock: carry.clock, intensity: carry.intensity, adult: false, unlock: null, anchor: line.id },
      extra
    );
  }

  function resolveLines(lines, carry, def, adult) {
    const frames = [];
    (lines || []).forEach((line) => {
      step(line, carry);
      frames.push(toFrame(line, carry));

      const esc = def.escalation;
      if (esc && esc.afterLine === line.id) {
        carry.cg = esc.cg;
        carry.intensity = esc.intensity;
      }

      if (adult && adult.after === line.id) {
        // Separate carry, so the base scene resumes exactly as if nothing was spliced in.
        const inner = Object.assign({}, carry, { cg: adult.entry.cg || carry.cg, intensity: adult.entry.intensity || carry.intensity });
        adult.entry.lines.forEach((extraLine, i) => {
          step(extraLine, inner);
          frames.push(toFrame(extraLine, inner, { adult: true, anchor: line.id, unlock: i === 0 ? adult.entry.unlockGallery || null : null }));
        });
      }
    });
    return frames;
  }

  // part: 'lines' (everything up to the choice) or 'response' (after choiceIndex).
  function buildFrames(def, kind, state, opts) {
    const o = opts || {};
    const carry = { who: null, sprite: null, cg: def.cg || null, music: def.music || 'music_night', clock: def.clock || null, intensity: 0 };
    const adult = adultEntry(def, kind, state);
    const opening = o.repeat && def.repeatLines && def.repeatLines.length ? def.repeatLines : def.lines;
    const main = resolveLines(opening, carry, def, adult);
    if (o.part !== 'response') return main;
    const choice = (def.choices || [])[o.choice];
    return resolveLines(choice && choice.responseLines, carry, def, adult);
  }

  /* ── saves ─────────────────────────────────────────────────────────── */

  function cleanSaves(raw) {
    const s = isObject(raw) ? raw : {};
    const slots = Array.isArray(s.slots) ? s.slots : [];
    return {
      v: 1,
      auto: cleanState(s.auto),
      slots: Array.from({ length: SLOTS }, (_, i) => cleanState(slots[i]))
    };
  }

  const loadSaves = () => cleanSaves(readJSON(SAVE_KEY));
  const writeSaves = (saves) => writeKey(SAVE_KEY, JSON.stringify(saves));

  function snapshot(state) {
    const copy = JSON.parse(JSON.stringify(state));
    copy.savedAt = Date.now();
    return copy;
  }

  function autosave(state) {
    const saves = loadSaves();
    saves.auto = snapshot(state);
    return writeSaves(saves);
  }

  function saveSlot(index, state) {
    const saves = loadSaves();
    saves.slots[index] = snapshot(state);
    return writeSaves(saves);
  }

  function deleteSlot(index) {
    const saves = loadSaves();
    saves.slots[index] = null;
    return writeSaves(saves);
  }

  // Continue = whichever save is newest, autosave winning ties.
  function latestSave() {
    const saves = loadSaves();
    return [saves.auto].concat(saves.slots).filter(Boolean).sort((a, b) => b.savedAt - a.savedAt)[0] || null;
  }

  function exportText() {
    const saves = loadSaves();
    return JSON.stringify({ game: 'after-hours', v: 1, auto: saves.auto, slots: saves.slots, meta: meta }, null, 2);
  }

  // Replaces saves, merges endings/gallery. Throws Error with a readable message.
  function importText(text) {
    let raw;
    try {
      raw = JSON.parse(text);
    } catch (err) {
      throw new Error('That isn’t valid JSON.');
    }
    if (!isObject(raw) || raw.game !== 'after-hours') throw new Error('That isn’t an After Hours save.');
    const saves = cleanSaves(raw);
    const found = [saves.auto].concat(saves.slots).filter(Boolean).length;
    const incoming = cleanMeta(raw.meta);
    if (!found && !incoming.endings.length && !incoming.gallery.length) throw new Error('There’s nothing to load in that save.');
    const union = (a, b) => Array.from(new Set(a.concat(b)));
    meta = {
      v: 1,
      endings: union(meta.endings, incoming.endings),
      gallery: union(meta.gallery, incoming.gallery),
      seen: union(meta.seen, incoming.seen)
    };
    seenSet = new Set(meta.seen);
    saveMeta();
    writeSaves(saves);
    return found;
  }

  // Wipes runs, endings, gallery and seen text. Settings survive.
  function resetProgress() {
    removeKey(SAVE_KEY);
    removeKey(META_KEY);
    meta = cleanMeta(null);
    seenSet = new Set();
  }

  /* ── self-check (run by ?dev=1) ────────────────────────────────────── */

  function validate() {
    const problems = [];
    const seen = new Set();
    const note = (where, what) => problems.push(where + ': ' + what);
    const needArt = (where, id) => id && !AH.ART[id] && note(where, 'unknown art ' + id);
    const needAudio = (where, id) => id && !AH.AUDIO[id] && note(where, 'unknown audio ' + id);
    const unique = (where, id) => {
      if (!id) return note(where, 'missing id');
      if (seen.has(id)) note(where, 'duplicate id ' + id);
      seen.add(id);
    };
    const speakers = ['narr', 'wren', 'roxy', 'malo', 'you', 'cameo'];
    const checkLines = (where, lines) =>
      (lines || []).forEach((l) => {
        unique(where, l.id);
        if (!speakers.includes(l.who)) note(l.id, 'unknown speaker ' + l.who);
        if (!l.text) note(l.id, 'empty text');
        needArt(l.id, l.sprite);
        needArt(l.id, l.cg);
        needAudio(l.id, l.sfx);
        needAudio(l.id, l.music);
        if (l.fx && !['heart', 'flash', 'steam'].includes(l.fx)) note(l.id, 'unknown fx ' + l.fx);
      });
    const checkCond = (where, cond) => {
      const c = cond || {};
      (c.flags || []).concat(c.notFlags || []).forEach((f) => !AH.FLAGS[f] && note(where, 'unknown flag ' + f));
    };
    const checkDef = (def) => {
      unique(def.id, def.id);
      if (!AH.LOCATIONS[def.loc]) note(def.id, 'unknown location ' + def.loc);
      checkCond(def.id, def.cond);
      checkLines(def.id, def.lines);
      checkLines(def.id, def.repeatLines);
      (def.choices || []).forEach((c, i) => {
        checkCond(def.id + ' choice ' + (i + 1), c.cond);
        (c.setFlags || []).forEach((f) => !AH.FLAGS[f] && note(def.id, 'sets unknown flag ' + f));
        checkLines(def.id, c.responseLines);
      });
      if (!(def.choices || []).some((c) => !c.cond)) note(def.id, 'has no ungated choice (possible dead end)');
    };
    AH.BEATS.forEach(checkDef);
    AH.SCENES.forEach((s) => {
      checkDef(s);
      needArt(s.id, s.bg);
      needAudio(s.id, s.music);
      const esc = s.escalation;
      if (!esc || !s.lines.some((l) => l.id === esc.afterLine)) note(s.id, 'escalation anchor not found');
      else needArt(s.id, esc.cg);
    });
    AH.ENDINGS.forEach((e) => {
      unique(e.id, e.id);
      needArt(e.id, e.art);
      checkCond(e.id, e.cond);
    });
    for (let n = 1; n <= NIGHTS; n++) {
      if (!AH.SCENES.some((s) => s.night === n && !s.cond)) note('night ' + n, 'has no unconditional main scene');
    }
    if (!AH.ENDINGS.some((e) => !Object.keys(e.cond || {}).length)) note('endings', 'no unconditional fallback');
    if (isObject(AH.ADULT)) {
      Object.keys(AH.ADULT).forEach((id) => {
        const entry = AH.ADULT[id];
        if (!sceneById(id)) return note('AH.ADULT.' + id, 'no such scene');
        checkLines('AH.ADULT.' + id, entry.lines);
        needArt('AH.ADULT.' + id, entry.cg);
        needArt('AH.ADULT.' + id, entry.unlockGallery);
      });
    }
    return problems;
  }

  AH.state = newState();

  AH.engine = {
    NIGHTS, ENERGY, SLOTS, SAVE_KEY, META_KEY, SETTINGS_KEY,
    settings, setSetting,
    getMeta: () => meta,
    isSeen: (id) => seenSet.has(id),
    markSeen, unlockCg, recordEnding,
    newState, cleanState, startNight,
    check, checkChoice, choicesFor, beatsFor, pickScene, pickEnding,
    beatById, sceneById, endingById, flagLabel,
    applyChoice, addFlag, buildFrames,
    loadSaves, latestSave, autosave, saveSlot, deleteSlot, exportText, importText, resetProgress,
    isPersistent: () => persistent,
    validate
  };
})(window.AH);
