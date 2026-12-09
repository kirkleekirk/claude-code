// The story builder's director: takes the story structure from the reader
// plus the user's pictures and sounds, then stages everything — casting,
// backgrounds, character positions and expressions, music by mood, sound
// effects and transitions — and writes a clean, readable Novella script.
// Every decision is listed in a report so nothing happens behind your back.
import { words, terms, placeScore, emotionOf, CHARACTER_COLORS, VOICES, readableColor, fuzzyFind, idFor, titleCase } from './text.js';

const FALLBACK_KEYWORDS =
  'label jump call return end scene show hide move animate camera shake flash weather music sound voice ambience ambient play stop video wait pause set default define js if elif else while choice menu input textbox window mode nvl adv clear centered extend character image hotspots hud html screen notify unlock with init python transform style pass'.split(' ');
const keywords = () => new Set((globalThis.Novella && globalThis.Novella.Script && globalThis.Novella.Script.KEYWORDS) || FALLBACK_KEYWORDS);

const MOODS = {
  calm: 'calm peaceful relax relaxing gentle soft quiet morning day cafe home acoustic chill lofi slow easy warm cozy daily everyday main theme',
  happy: 'happy upbeat cheerful bright fun joy joyful playful comedy silly light sunny',
  sad: 'sad melancholy sorrow tears rain lonely emotional memory memories farewell goodbye blue',
  tense: 'tense danger suspense dark battle fight boss chase horror scary mystery action fear tension creepy ominous',
  romantic: 'love romance romantic heart tender sweet',
  epic: 'epic adventure hero triumph victory journey',
};
const MOOD_OF_EMOTION = { happy: 'happy', smug: 'happy', love: 'romantic', sad: 'sad', tired: 'calm', angry: 'tense', scared: 'tense', surprised: 'tense', shy: 'romantic', serious: 'tense' };
// words that make a sound effect fit a line ("the door creaked" -> "door creak")
const SOUND_WORDS = new Set(
  'creak knock slam crash bang ring buzz thunder scream footstep step splash click beep explosion explode gunshot shot whistle laugh applause bell chime clap crack bark meow purr sigh gasp heartbeat thud thump pop shatter glass break rumble roar growl howl wind rain storm siren alarm phone ding drip pour sizzle crunch tap rustle swoosh whoosh zip punch kick slap hit kiss yawn sneeze cough snore giggle cheer boom honk engine car train bird crow wave splash'.split(' ')
);
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1');
const TITLE_TRACK = /\b(title|theme|main|menu|opening|intro|op)\b/;
const GENERIC_WORD = /^(img|image|dsc|pxl|photo|pic|picture|screenshot|scan|background|backgrounds|bg|backdrop|untitled|copy|final|new|file|art|v\d+|\d+)$/;
// what an unnamed background photo should look like for a place (picture tags from vision.js)
const PLACE_HINTS = {
  park: ['outside', 'nature', 'green'], forest: ['outside', 'nature', 'green'], beach: ['outside', 'sky', 'blue', 'bright'],
  street: ['outside'], city: ['outside'], rooftop: ['outside', 'sky'], sky: ['outside', 'sky'], station: ['outside'],
  field: ['outside', 'nature', 'green'], mountain: ['outside', 'nature', 'sky'], lake: ['outside', 'blue', 'nature'], river: ['outside', 'blue', 'nature'],
  cafe: ['indoor', 'warm'], home: ['indoor', 'warm'], bedroom: ['indoor'], school: ['indoor'], office: ['indoor'], shop: ['indoor'],
  library: ['indoor', 'warm'], kitchen: ['indoor', 'warm'], bar: ['indoor', 'dark', 'warm'], church: ['indoor'], hospital: ['indoor', 'bright'],
  castle: ['indoor'], space: ['dark', 'night'],
  night: ['night', 'dark'], day: ['day', 'bright'], sunset: ['sunset', 'warm'], sunrise: ['warm'], snow: ['snow'], rain: ['dark'],
  outside: ['outside'], indoor: ['indoor'],
};
const POSITIONS = { 1: ['center'], 2: ['left', 'right'], 3: ['left', 'center', 'right'] };
const GRADIENTS = {
  night: ['#0f1030', '#3a2a6b'],
  day: ['#7ec8ff', '#e6f4ff'],
  sunset: ['#ff9a6b', '#6a3d9a'],
  morning: ['#ffd3a5', '#fd6585'],
  inside: ['#2b1d4a', '#e07a9b'],
  dark: ['#050508', '#2a2438'],
};

const esc = (s) => String(s || '').replace(/\{/g, '{{').replace(/\[/g, '[[');
const quote = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';

/**
 * story: from parseStory(); assets: the project's asset records.
 * Returns { script, characters, renames: Map(assetId -> name), settings, report }.
 */
export function directStory(story, assets, opts = {}) {
  const KW = keywords();
  const report = [];
  const note = (kind, text) => report.push({ kind, text });
  const renames = new Map();
  const nameOf = (a) => renames.get(a.id) || a.name;
  const images = assets.filter((a) => a.type === 'image');
  const takenNames = new Set(images.map((a) => a.name));
  const rename = (a, name) => {
    if (!name || name === nameOf(a)) return nameOf(a);
    takenNames.delete(nameOf(a));
    let n = name, k = 2;
    while (takenNames.has(n)) n = name + ' ' + k++;
    takenNames.add(n);
    renames.set(a.id, n);
    return n;
  };

  // ---------------------------------------------------------------- cast
  const speakers = [...story.speakers.values()].sort((a, b) => a.order - b.order);
  const usedIds = new Set([...KW, 'start', 'gradient', 'color', 'text', 'you'].map(String));
  const cast = [];
  const byKey = new Map();
  speakers.forEach((sp, i) => {
    let id = idFor(sp.name).replace(/_/g, '') || 'char';
    if (/^\d/.test(id)) id = 'c' + id;
    let base = id, k = 2;
    while (usedIds.has(id)) id = base + k++;
    usedIds.add(id);
    const c = { id, name: sp.name, lines: sp.lines, color: CHARACTER_COLORS[i % CHARACTER_COLORS.length], blip: VOICES[i % VOICES.length], sprites: [], guessed: false };
    cast.push(c);
    byKey.set(sp.name.toLowerCase(), c);
  });
  const castOf = (who) => byKey.get(String(who || '').toLowerCase()) || null;

  // ---------------------------------------------------------------- sprites -> characters
  const sprites = images.filter((a) => a.category === 'sprite');
  const unassigned = [];
  for (const a of sprites) {
    const v = a.vision || {};
    const hint = v.character || words(a.name).filter((w) => !emotionOf(w)).join(' ');
    const m = hint ? fuzzyFind(hint, cast, (c) => c.name) || fuzzyFind(hint, cast, (c) => c.id) : null;
    if (m && m.score >= 0.6) m.item.sprites.push({ asset: a, expr: v.expression || exprFromName(a.name) });
    else unassigned.push(a);
  }
  // Unnamed pictures: group look-alikes (same hair/clothes colour) and give
  // each group to the most talkative character who has no picture yet.
  const groups = [];
  for (const a of unassigned) {
    const acc = (a.vision && a.vision.accent) || '';
    const g = groups.find((x) => colorDistance(x.accent, acc) < 80);
    if (g) g.items.push(a);
    else groups.push({ accent: acc, items: [a] });
  }
  const needy = cast.filter((c) => !c.sprites.length).sort((a, b) => b.lines - a.lines);
  for (const g of groups) {
    const c = needy.shift();
    if (!c) break;
    c.guessed = true;
    g.items.forEach((a) => c.sprites.push({ asset: a, expr: (a.vision && a.vision.expression) || exprFromName(a.name) }));
  }
  for (const c of cast) {
    // name sprites "<id> <expression>" so the script reads naturally
    const seen = new Set();
    c.sprites.forEach((s, k) => {
      let expr = s.expr || (k === 0 || !seen.has('neutral') ? 'neutral' : 'pose' + (k + 1));
      if (seen.has(expr)) expr = expr + ' ' + (k + 1);
      seen.add(expr);
      s.expr = expr;
      rename(s.asset, c.id + ' ' + expr);
    });
    c.neutral = (c.sprites.find((s) => /^(neutral|normal|default|calm|idle|base)/.test(s.expr)) || c.sprites[0] || {}).expr || '';
    const acc = c.sprites.length && c.sprites[0].asset.vision && c.sprites[0].asset.vision.accent;
    if (acc) c.color = readableColor(acc);
  }
  if (cast.length) {
    note('ok', 'Cast: ' + cast.map((c) => c.name + (c.sprites.length ? ' (' + c.sprites.length + ' picture' + (c.sprites.length > 1 ? 's' : '') + ')' : '')).join(', ') + '.');
    const guessed = cast.filter((c) => c.guessed);
    if (guessed.length) note('guess', 'I matched unnamed character pictures by their colours: ' + guessed.map((c) => c.sprites.map((s) => '“' + s.asset.name + '”').join(', ') + ' → ' + c.name).join('; ') + '. Check them in Pictures.');
    const missing = cast.filter((c) => !c.sprites.length);
    if (missing.length && sprites.length) note('tip', 'No pictures for ' + missing.map((c) => c.name).join(', ') + ' — they speak with just a name box. Add pictures named like “' + missing[0].id + ' happy” any time.');
  }

  // ---------------------------------------------------------------- backgrounds
  const bgs = images.filter((a) => a.category === 'background').map((a) => {
    const ws = words(a.name);
    const generic = !ws.length || ws.every((w) => GENERIC_WORD.test(w) || /^\d+$/.test(w));
    const tags = new Set((a.vision && a.vision.tags) || []);
    return { asset: a, generic, tags, terms: new Set([...terms(ws.join(' ')), ...[...tags].map((t) => [...terms(t)][0]).filter(Boolean)]), uses: 0, places: new Set() };
  });
  const hintsFor = (pl) => {
    const out = new Set();
    for (const t of terms((pl.text || '') + ' ' + (pl.hint || '') + ' ' + (pl.time || '') + ' ' + (pl.weather || ''))) for (const h of PLACE_HINTS[t] || []) out.add(h);
    if (pl.io) out.add(pl.io);
    return out;
  };
  const nameMatch = (pl) => {
    const want = terms((pl.text || '') + ' ' + (pl.time || '') + ' ' + (pl.weather || ''));
    let best = null, bestScore = 0;
    for (const b of bgs) {
      let sc = placeScore(want, b.terms);
      if (pl.time && b.terms.has([...terms(pl.time)][0])) sc += 0.1;
      if (sc > bestScore) {
        bestScore = sc;
        best = b;
      }
    }
    return bestScore >= 0.25 && !(best.generic && bestScore < 0.5) ? best : null;
  };
  // pictures that some place in the story asks for by name are kept for it
  const claimed = new Set();
  const walkPlaces = (beats) => {
    for (const b of beats) {
      if (b.t === 'place' && b.text) {
        const m = nameMatch(b);
        if (m) claimed.add(m);
      } else if (b.t === 'choice') for (const o of b.options) walkPlaces(o.beats);
    }
  };
  story.sections.forEach((s) => walkPlaces(s.beats));
  const placeBg = new Map(); // place key -> bg record
  const bgNotes = [];
  const pickBg = (pl) => {
    const key = [...terms(pl.text)].sort().join(' ') || (pl.break ? '' : '?');
    if (key && placeBg.has(key)) return placeBg.get(key);
    let best = nameMatch(pl.text ? pl : { text: pl.hint || '' });
    let how = pl.text ? 'name' : 'guess';
    if (!best) {
      // no picture named after this place: the unused picture that looks most
      // like it (outdoors/indoors, greenery, night...), then any unclaimed one
      const hints = hintsFor(pl);
      const fitScore = (b) => [...hints].filter((h) => b.tags.has(h)).length - (hints.has('indoor') && b.tags.has('outside') ? 1 : 0) - (hints.has('outside') && b.tags.has('indoor') ? 1 : 0);
      const rank = (pool) => pool.map((b, i) => ({ b, s: fitScore(b) * 10 - b.uses * 3 - (b.generic ? 0 : 1) - i * 0.01 })).sort((x, y) => y.s - x.s)[0];
      const fresh = rank(bgs.filter((b) => !b.places.size && !claimed.has(b)));
      const any = rank(bgs.filter((b) => !claimed.has(b))) || rank(bgs);
      const pick = fresh && (fresh.s >= 0 || !any || any.s <= fresh.s) ? fresh : any;
      best = pick ? pick.b : null;
      how = pick === fresh ? 'guess' : 'reuse';
    }
    if (!best) return null;
    if (best.generic && !best.places.size && pl.text) {
      const nm = words(pl.text).filter((w) => !/^(the|a|an|of|int|ext)$/.test(w)).slice(0, 3).join(' ');
      if (nm) rename(best.asset, nm + (pl.time && /night|evening|morning|day|sunset|dawn|dusk/.test(pl.time) ? ' ' + words(pl.time)[0] : ''));
    }
    best.places.add(key);
    best.uses++;
    if (key) placeBg.set(key, best);
    const place = !pl.text ? 'the opening' : /\p{Ll}/u.test(pl.text) ? pl.text : titleCase(pl.text.toLowerCase());
    bgNotes.push({ place, bg: nameOf(best.asset), from: best.asset.name, how });
    return best;
  };

  // give every named place its picture first (in story order), so a scene
  // without a place can't take the picture a later place needs
  const preassign = (beats) =>
    beats.forEach((b, i) => {
      if (b.t === 'place' && b.text) pickBg(placeAt(beats, i));
      else if (b.t === 'choice') b.options.forEach((o) => preassign(o.beats));
    });
  if (bgs.length) story.sections.forEach((s) => preassign(s.beats));

  // ---------------------------------------------------------------- music & sounds
  const tracks = assets.filter((a) => a.type === 'audio' && a.category === 'music').map((a) => ({ asset: a, ws: new Set(words(a.name)) }));
  const moodOfTrack = (t) => {
    let best = '', n = 0;
    for (const [mood, list] of Object.entries(MOODS)) {
      const k = list.split(' ').filter((w) => t.ws.has(w)).length;
      if (k > n) {
        n = k;
        best = mood;
      }
    }
    return best;
  };
  tracks.forEach((t) => (t.mood = moodOfTrack(t)));
  const titleTrack = tracks.find((t) => [...t.ws].some((w) => TITLE_TRACK.test(w))) || tracks.find((t) => t.mood === 'calm') || tracks[0] || null;
  const trackFor = (mood, current) => {
    if (!tracks.length) return null;
    if (tracks.length === 1) return tracks[0];
    return tracks.find((t) => t.mood === mood) || (current ? current : null) || tracks.find((t) => t !== titleTrack) || tracks[0];
  };
  const sounds = assets
    .filter((a) => a.type === 'audio' && a.category === 'sound')
    .map((a) => ({ asset: a, keys: words(a.name).filter((w) => !/^(sfx|se|sound|effect|fx|\d+|the|a)$/.test(w) && w.length > 2) }));
  const ambiences = assets
    .filter((a) => a.type === 'audio' && a.category === 'ambience')
    .map((a) => ({ asset: a, terms: terms(words(a.name).filter((w) => !/^(ambience|ambient|amb|loop|bg|background|sfx|sound|noise|atmosphere|atmo|\d+)$/.test(w)).join(' ')) }));
  const soundUses = new Map();
  const soundFor = (text) => {
    const ws = new Set(words(text).map(stem));
    for (const s of sounds) {
      const keys = s.keys.map(stem);
      if (!keys.length) continue;
      // every word of the file name appears, or its sound word does ("creaked" for "door creak")
      if (keys.every((k) => ws.has(k)) || keys.some((k) => SOUND_WORDS.has(k) && ws.has(k))) return s;
    }
    return null;
  };

  // ---------------------------------------------------------------- writing
  const out = [];
  const defaults = [];
  const line = (ind, s) => out.push('  '.repeat(ind) + s);
  const stats = { expressions: 0, shows: 0, scenes: 0, sounds: 0, gradients: 0, music: [] };
  const stage = { bg: null, onStage: [], expr: new Map(), music: null, ambience: null, weather: '', pendingTrans: null, pendingMusic: null, unknown: false };
  const flushMusic = (ind) => {
    if (!stage.pendingMusic) return;
    line(ind, 'music ' + stage.pendingMusic + ' fade=2');
    stage.music = stage.pendingMusic;
    stage.pendingMusic = null;
  };
  const passageStory = story.sections.some((s) => s.passage);

  const speakerToken = (c, who) => {
    const name = c ? c.name : who;
    const first = String(name).split(/\s+/)[0].toLowerCase();
    if (!KW.has(first) && /^[\p{L}][\p{L}\p{N} .'’-]*$/u.test(name) && !/:/.test(name)) return name;
    return c ? c.id : quote(name);
  };

  const sceneLine = (ind, pl, trans) => {
    const b = bgs.length ? pickBg(pl) : null;
    let target;
    if (b) target = nameOf(b.asset);
    else {
      const g = gradientFor(pl);
      target = 'gradient ' + g[0] + ' ' + g[1];
      stats.gradients++;
    }
    if (target === stage.bg && !pl.break) return;
    const t = stage.pendingTrans || trans || (stage.bg ? 'dissolve' : 'fade');
    stage.pendingTrans = null;
    line(ind, 'scene ' + target + (t === 'none' ? '' : ' with ' + t));
    stats.scenes++;
    stage.bg = target;
    stage.onStage = [];
    stage.expr.clear();
    const weather = pl.weather || '';
    if (weather !== stage.weather) {
      line(ind, 'weather ' + (weather || 'none'));
      stage.weather = weather;
    }
    if (ambiences.length) {
      const amb = ambiences.find((a) => placeScore(terms(pl.text + ' ' + (pl.weather || '')), a.terms) >= 0.5) || null;
      const name = amb ? nameOf(amb.asset) : null;
      if (name !== stage.ambience) {
        line(ind, name ? 'ambience ' + name + ' fade=2' : 'stop ambience fade=2');
        stage.ambience = name;
      }
    }
  };

  // a story that starts mid-conversation still needs a background: guess one
  // from the first line ("You wake up in a dark room" -> a bedroom picture)
  const openingScene = (ind, text) => {
    sceneLine(ind, { text: '', hint: text, terms: [] }, 'fade');
  };

  const spoke = new Map(); // character id -> when they last spoke
  let tick = 0;
  const layout = (ind, entering) => {
    const n = stage.onStage.length;
    const slots = POSITIONS[Math.min(3, n)] || POSITIONS[3];
    stage.onStage.forEach((id, k) => {
      const c = cast.find((x) => x.id === id);
      if (id === entering.id) return;
      const pos = slots[k];
      if (c && c.pos !== pos) {
        line(ind, 'move ' + id + ' to ' + pos + ' 0.5s');
        c.pos = pos;
      }
    });
    const k = stage.onStage.indexOf(entering.id);
    return slots[k];
  };

  const ensureShown = (ind, c, emotion) => {
    if (!c || !c.sprites.length) return '';
    const known = stage.onStage.includes(c.id) && !stage.unknown;
    if (known) return '';
    if (stage.onStage.includes(c.id)) {
      // after a branch we are not sure: show again without a transition
      line(ind, 'show ' + c.id + ' ' + (stage.expr.get(c.id) || c.neutral) + ' at ' + (c.pos || 'center'));
      return '';
    }
    const expr = variantFor(c, emotion) || c.neutral;
    let pos;
    if (stage.onStage.length >= 3) {
      // a full stage: whoever spoke longest ago steps out and the newcomer takes their spot
      const leave = stage.onStage.slice().sort((a, b) => (spoke.get(a) || 0) - (spoke.get(b) || 0))[0];
      line(ind, 'hide ' + leave + ' with dissolve');
      stage.expr.delete(leave);
      stage.onStage[stage.onStage.indexOf(leave)] = c.id;
      pos = (cast.find((x) => x.id === leave) || {}).pos || 'right';
    } else {
      stage.onStage.push(c.id);
      pos = layout(ind, c);
    }
    c.pos = pos;
    line(ind, 'show ' + c.id + ' ' + expr + ' at ' + pos + ' with dissolve');
    stage.expr.set(c.id, expr);
    stats.shows++;
    return expr;
  };

  const writeBeats = (beats, ind) => {
    let lastSound = -5;
    beats.forEach((b, idx) => {
      if (stage.pendingMusic && b.t !== 'place' && !(b.t === 'cue' && (b.kind === 'transition' || b.kind === 'fade'))) flushMusic(ind);
      switch (b.t) {
        case 'place': {
          if (b.break && !b.text && stage.bg) {
            // a scene break in the same place: a short fade marks time passing
            line(ind, 'scene ' + stage.bg + ' with fade');
            stage.onStage = [];
            stage.expr.clear();
            break;
          }
          sceneLine(ind, placeAt(beats, idx), null);
          flushMusic(ind);
          break;
        }
        case 'narrate': {
          if (!stage.bg) openingScene(ind, b.text);
          const s = soundFor(b.text);
          if (s && idx - lastSound > 2) {
            line(ind, 'sound ' + nameOf(s.asset));
            soundUses.set(nameOf(s.asset), (soundUses.get(nameOf(s.asset)) || 0) + 1);
            stats.sounds++;
            lastSound = idx;
          }
          line(ind, narration(b.text, KW));
          break;
        }
        case 'say': {
          const c = castOf(b.who);
          if (!stage.bg) openingScene(ind, b.text);
          let attr = '';
          const shownExpr = ensureShown(ind, c, b.emotion);
          if (c && c.sprites.length && b.emotion && !shownExpr) {
            const v = variantFor(c, b.emotion);
            if (v && v !== stage.expr.get(c.id)) {
              attr = ' (' + v + ')';
              stage.expr.set(c.id, v);
              stats.expressions++;
            }
          }
          if (c) spoke.set(c.id, ++tick);
          line(ind, speakerToken(c, b.who) + attr + ': ' + esc(b.text));
          break;
        }
        case 'choice': {
          const before = { onStage: stage.onStage.slice(), bg: stage.bg, expr: new Map(stage.expr) };
          line(ind, 'choice' + (b.prompt ? ' ' + quote(b.prompt) : ''));
          let changed = false;
          for (const o of b.options) {
            const text = quote(String(o.text || 'Continue').replace(/->/g, '→'));
            const hasBody = o.beats.length > 0;
            if (!hasBody && o.label) {
              line(ind + 1, text + ' -> ' + o.label);
              continue;
            }
            line(ind + 1, text + ':');
            const mark = out.length;
            if (o.target && !o.label) line(ind + 2, '# (couldn\'t find "' + o.target + '" — add a label with that name and jump to it)');
            writeBeats(o.beats, ind + 2);
            if (o.label && !endsFlow(o.beats)) line(ind + 2, 'jump ' + o.label);
            if (out.length === mark) line(ind + 2, 'pass');
            if (stage.bg !== before.bg || stage.onStage.join() !== before.onStage.join()) changed = true;
            stage.onStage = before.onStage.slice();
            stage.bg = before.bg;
            stage.expr = new Map(before.expr);
          }
          if (changed) stage.unknown = true;
          break;
        }
        case 'jump':
          if (b.label) line(ind, 'jump ' + b.label);
          else line(ind, '# (couldn\'t find "' + b.target + '" — add a label with that name)');
          break;
        case 'end':
          line(ind, b.text ? 'end ' + quote(b.text) : 'end');
          break;
        case 'set':
          line(ind, 'set ' + b.src);
          break;
        case 'default':
          defaults.push('default ' + b.src);
          break;
        case 'cue':
          writeCue(ind, b);
          break;
        default:
          break;
      }
    });
  };

  const writeCue = (ind, b) => {
    const v = b.value || '';
    switch (b.kind) {
      case 'transition':
        stage.pendingTrans = /cut/.test(v) ? 'none' : /white/.test(v) ? 'fadewhite' : /dissolve/.test(v) ? 'dissolve' : 'fade';
        break;
      case 'music': {
        if (/^(stop|off|none)$/i.test(v)) {
          line(ind, 'stop music fade=2');
          stage.music = null;
          break;
        }
        const m = fuzzyFind(v, tracks.map((t) => t.asset), nameOf) || (tracks.length ? { item: (tracks.find((t) => t.mood === moodWord(v)) || {}).asset } : null);
        if (m && m.item) {
          line(ind, 'music ' + nameOf(m.item) + ' fade=2');
          stage.music = nameOf(m.item);
        } else line(ind, '# music: ' + v + ' (add a music file with that name)');
        break;
      }
      case 'sound': {
        const m = fuzzyFind(v, sounds.map((s) => s.asset), nameOf);
        line(ind, m ? 'sound ' + nameOf(m.item) : '# sound: ' + v + ' (add a sound file with that name)');
        break;
      }
      case 'image':
      case 'cg': {
        const m = fuzzyFind(v, images, nameOf);
        if (!m) {
          line(ind, '# picture: ' + v + ' (add a picture with that name)');
          break;
        }
        const a = m.item;
        if (a.category === 'sprite') {
          const c = cast.find((x) => x.sprites.some((s) => s.asset === a));
          if (c) {
            const s = c.sprites.find((x) => x.asset === a);
            line(ind, 'show ' + c.id + ' ' + s.expr + ' with dissolve');
            break;
          }
        }
        line(ind, 'scene ' + nameOf(a) + ' with dissolve');
        stage.bg = nameOf(a);
        stage.onStage = [];
        break;
      }
      case 'show': {
        const ws = words(v);
        const c = cast.find((x) => ws.includes(x.id) || ws.join(' ').startsWith(words(x.name).join(' ')));
        if (c && c.sprites.length) {
          const emo = ws.map(emotionOf).find(Boolean) || '';
          if (!stage.onStage.includes(c.id)) ensureShown(ind, c, emo);
          else {
            const ex = variantFor(c, emo);
            if (ex) line(ind, 'show ' + c.id + ' ' + ex);
          }
        }
        break;
      }
      case 'hide': {
        const ws = words(v);
        const c = cast.find((x) => ws.includes(x.id) || ws.join(' ').startsWith(words(x.name).join(' ')));
        if (c && stage.onStage.includes(c.id)) {
          line(ind, 'hide ' + c.id + ' with dissolve');
          stage.onStage = stage.onStage.filter((x) => x !== c.id);
        }
        break;
      }
      case 'weather': {
        const w = words(v)[0] || 'none';
        line(ind, 'weather ' + (['rain', 'snow', 'petals', 'leaves', 'fireflies', 'stars', 'none'].includes(w) ? w : 'none'));
        break;
      }
      case 'wait':
        line(ind, 'wait ' + (parseFloat(v) || 1));
        break;
      case 'flash':
        line(ind, 'flash white');
        break;
      case 'shake':
        line(ind, 'shake');
        break;
      case 'fade':
        stage.pendingTrans = 'fade';
        break;
      case 'video': {
        const vids = assets.filter((a) => a.type === 'video');
        const m = fuzzyFind(v, vids, nameOf);
        line(ind, m ? 'video ' + nameOf(m.item) : '# video: ' + v + ' (add a video with that name)');
        break;
      }
      case 'title':
        break;
      default:
        break;
    }
  };

  // sections
  story.sections.forEach((sec, k) => {
    out.push('');
    if (sec.title && k > 0 || (k === 0 && sec.title && sec.title !== 'Start')) out.push('# ── ' + sec.title + ' ' + '─'.repeat(Math.max(3, 50 - sec.title.length)));
    out.push('label ' + sec.label);
    if (passageStory) {
      stage.unknown = k > 0;
    }
    // music by the mood of this part
    if (tracks.length) {
      const mood = sectionMood(sec.beats);
      const t = k === 0 && titleTrack && (mood === 'calm' || !tracks.some((x) => x.mood === mood)) ? titleTrack : trackFor(mood, stage.music && tracks.find((x) => nameOf(x.asset) === stage.music));
      if (t && nameOf(t.asset) !== stage.music) {
        stage.pendingMusic = nameOf(t.asset);
        stats.music.push({ section: sec.title, track: nameOf(t.asset), mood: t.mood });
      }
    }
    writeBeats(sec.beats, 0);
    flushMusic(0);
    const last = sec.beats[sec.beats.length - 1];
    const isLast = k === story.sections.length - 1;
    if ((passageStory || isLast) && !endsFlow(sec.beats) && !(last && last.t === 'choice')) out.push('end');
  });

  // header: defaults and a note for the writer
  const header = [
    '# ' + (story.title || opts.title || 'My story'),
    '# Built by the Novella story builder from your ' + (story.format === 'prose' ? 'story' : story.format || 'script') + '.',
    '# Everything below is yours to change — press Play to try it.',
  ];
  if (defaults.length) header.push('', ...defaults);
  const script = header.concat(out).join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';

  // ---------------------------------------------------------------- report & settings
  const placeNotes = dedupe(bgNotes, (n) => n.place + '|' + n.bg);
  const named = placeNotes.filter((n) => n.how === 'name');
  const guessedBgs = placeNotes.filter((n) => n.how !== 'name');
  if (named.length) note('ok', 'Backgrounds: ' + named.slice(0, 6).map((n) => '“' + n.bg + '” for ' + n.place).join(', ') + (named.length > 6 ? '…' : '') + '.');
  if (guessedBgs.length)
    note('guess', 'I picked backgrounds by how they look for: ' + guessedBgs.slice(0, 6).map((n) => n.place + ' → “' + n.from + '”' + (n.from !== n.bg ? ' (renamed “' + n.bg + '”)' : '')).join(', ') + '. Swap them in the script if they don\'t fit.');
  if (stats.gradients) note('tip', 'Some scenes have no background picture yet, so they use a soft colour gradient. Add backgrounds and run the builder again, or change the “scene” lines.');
  if (stats.expressions) note('ok', 'Changed faces ' + stats.expressions + (stats.expressions === 1 ? ' time' : ' times') + ' to match the mood of the lines.');
  if (stats.music.length) note('ok', 'Music: ' + dedupe(stats.music, (m) => m.track).map((m) => '“' + m.track + '”' + (m.mood ? ' (' + m.mood + ')' : '')).join(', ') + '.');
  if (soundUses.size) note('ok', 'Sound effects: ' + [...soundUses].map(([n, k]) => '“' + n + '” ×' + k).join(', ') + '.');
  const titleBg = images.find((a) => a.vision && a.vision.title && a.category !== 'sprite') || (bgs.find((b) => b.places.size) || bgs[0] || {}).asset || null;
  const settings = {
    title: { background: titleBg ? nameOf(titleBg) : '', music: titleTrack ? nameOf(titleTrack.asset) : '' },
  };
  const characters = cast.map((c) => ({ id: c.id, name: c.name, color: c.color, blip: c.blip }));
  return { script, characters, renames, settings, report, stats };
}

// ------------------------------------------------------------------ helpers

/** A place beat plus weather mentioned in the lines right after it. */
function placeAt(beats, idx) {
  const pl = Object.assign({}, beats[idx]);
  const look = beats.slice(idx + 1, idx + 4).filter((x) => x.t === 'narrate').map((x) => x.text).join(' ');
  if (!pl.weather && /\b(rain|raining|rainy|downpour|drizzle)\b/i.test(look)) pl.weather = 'rain';
  if (!pl.weather && /\b(snow|snowing|snowflakes|blizzard)\b/i.test(look)) pl.weather = 'snow';
  return pl;
}

function exprFromName(name) {
  const w = words(name).find((x) => emotionOf(x));
  return w || '';
}

function variantFor(c, emotion) {
  if (!emotion || !c.sprites.length) return '';
  const exact = c.sprites.find((s) => words(s.expr)[0] === emotion);
  if (exact) return exact.expr;
  const same = c.sprites.find((s) => emotionOf(words(s.expr)[0]) === emotion);
  return same ? same.expr : '';
}

function moodWord(v) {
  const ws = words(v);
  for (const [mood, list] of Object.entries(MOODS)) if (list.split(' ').some((w) => ws.includes(w))) return mood;
  return '';
}

function sectionMood(beats) {
  const counts = {};
  const walk = (bs) => {
    for (const b of bs) {
      if (b.t === 'say' && b.emotion) {
        const m = MOOD_OF_EMOTION[b.emotion];
        if (m) counts[m] = (counts[m] || 0) + 1;
      } else if (b.t === 'narrate') {
        const ws = words(b.text);
        if (ws.some((w) => /^(dark|blood|scream|danger|monster|run|ran|chase|fight|shadow|afraid|knife|gun)$/.test(w))) counts.tense = (counts.tense || 0) + 1;
        if (ws.some((w) => /^(tears|cried|grave|funeral|goodbye|alone|lonely|loss)$/.test(w))) counts.sad = (counts.sad || 0) + 1;
      } else if (b.t === 'choice') for (const o of b.options) walk(o.beats);
    }
  };
  walk(beats);
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= 2 ? best[0] : 'calm';
}

function gradientFor(pl) {
  const s = [pl.text, pl.hint, pl.time, pl.io].filter(Boolean).join(' ').toLowerCase();
  if (/\b(night|midnight|evening|dark|darkness)\b/.test(s)) return GRADIENTS.night;
  if (/\b(sunset|dusk|twilight)\b/.test(s)) return GRADIENTS.sunset;
  if (/\b(morning|dawn|sunrise)\b/.test(s)) return GRADIENTS.morning;
  if (/\b(day|noon|afternoon|outside|park|beach|street|sky|garden|forest|field)\b/.test(s)) return GRADIENTS.day;
  return GRADIENTS.inside;
}

function narration(text, KW) {
  const t = esc(text);
  const first = (/^[\p{L}_]+/u.exec(t) || [''])[0].toLowerCase();
  const risky = /^[#$@"“'‘]/.test(t) || (KW.has(first) && !/^\p{Lu}/u.test(t)) || /^[\p{L}][\p{L}\p{N} .'’-]{0,30}:\s/u.test(t) || /:\s*$/.test(t) || /^-?>/.test(t);
  return risky ? quote(t) : t;
}

function endsFlow(beats) {
  const last = beats[beats.length - 1];
  return !!last && (last.t === 'jump' || last.t === 'end');
}

function colorDistance(a, b) {
  const p = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null);
  const x = p(a), y = p(b);
  if (!x || !y) return a === b ? 0 : 999;
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

function dedupe(list, key) {
  const seen = new Set();
  return list.filter((x) => {
    const k = key(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ------------------------------------------------------------------ adapting existing scripts

/**
 * For stories that are already Novella or Ren'Py scripts: keeps the script
 * and connects the user's files to the names it uses (renaming files to
 * match), and lists anything still missing.
 */
export function adaptScript(text, assets, opts = {}) {
  const NV = globalThis.Novella;
  const report = [];
  const renames = new Map();
  const nameOf = (a) => renames.get(a.id) || a.name;
  const program = NV.Script.compile([{ name: 'start', text }], { characters: [] });
  const wanted = { image: new Map(), audio: new Map(), video: new Map() };
  const want = (type, name, how) => {
    if (name && !wanted[type].has(name)) wanted[type].set(name, how);
  };
  for (const ins of program.code) {
    if (ins.op === 'scene' && ins.bg && ins.bg.kind === 'image') want('image', ins.bg.name, 'background');
    else if (ins.op === 'show' && ins.kind === 'image') want('image', ins.name, 'sprite');
    else if (ins.op === 'audio') want('audio', ins.name, ins.channel);
    else if (ins.op === 'video') want('video', ins.name, 'video');
    else if (ins.op === 'say' && ins.attrs && ins.speaker) want('image', ins.speaker.toLowerCase() + ' ' + ins.attrs, 'sprite');
  }
  // "image eileen happy = eileen_smile.png": the file's own name is what we look for
  const aliasOf = new Map(Object.entries(program.aliases || {}));
  const used = new Set();
  const missing = [];
  const guessed = [];
  let matched = 0;
  for (const [type, names] of Object.entries(wanted)) {
    const pool = assets.filter((a) => a.type === type);
    for (const [name, how] of names) {
      const target = aliasOf.get(name) || name;
      if (pool.some((a) => nameOf(a) === name || nameOf(a) === target)) continue;
      const candidates = pool.filter((a) => !used.has(a.id));
      const m = bestFileMatch(target, candidates) || bestFileMatch(name, candidates);
      const look = !m && how === 'background' ? lookMatch(target, candidates) : null;
      if (m || look) {
        const a = m || look;
        renames.set(a.id, target);
        used.add(a.id);
        if (look) guessed.push('“' + target + '” → “' + a.name + '”');
        else matched++;
        if (how === 'background' && a.category !== 'background' && a.category !== 'cg') a.category = 'background';
        if (how === 'sprite' && a.category !== 'sprite') a.category = 'sprite';
      } else missing.push({ type, name, how });
    }
  }
  if (matched) report.push({ kind: 'ok', text: 'Connected ' + matched + ' file' + (matched > 1 ? 's' : '') + ' to the names your script uses (renamed to match).' });
  if (guessed.length) report.push({ kind: 'guess', text: 'Picked backgrounds by how they look: ' + guessed.join(', ') + '. Check them in Pictures.' });
  if (missing.length)
    report.push({
      kind: 'tip',
      text: 'Your script also uses: ' + missing.slice(0, 10).map((m) => '“' + m.name + '”').join(', ') + (missing.length > 10 ? ' and ' + (missing.length - 10) + ' more' : '') + '. Add files with those names in Pictures & Sounds — until then the game shows a placeholder.',
    });
  const info = program.issues.filter((i) => i.severity === 'info');
  if (info.length) report.push({ kind: 'tip', text: 'Some Ren\'Py-only parts (like python code or screens) were skipped — see the notes in the Problems list.' });
  // characters spoken by name without a definition get a colour
  const defined = new Set(program.characters.map((c) => String(c.id).toLowerCase()).concat(program.characters.map((c) => String(c.name || '').toLowerCase())));
  const speakers = [];
  for (const ins of program.code) if (ins.op === 'say' && ins.speaker && !defined.has(ins.speaker.toLowerCase()) && !speakers.includes(ins.speaker) && !/^\[|^\?/.test(ins.speaker)) speakers.push(ins.speaker);
  const characters = speakers.map((s, i) => ({ id: idFor(s).replace(/_/g, '') || 'char' + i, name: s, color: CHARACTER_COLORS[i % CHARACTER_COLORS.length], blip: VOICES[i % VOICES.length] }));
  if (program.characters.length || characters.length) report.push({ kind: 'ok', text: 'Characters: ' + program.characters.map((c) => c.name || c.id).concat(characters.map((c) => c.name)).join(', ') + '.' });
  const bg = assets.find((a) => a.category === 'background');
  const music = assets.find((a) => a.type === 'audio' && a.category === 'music');
  void opts;
  return { script: text, characters, renames, settings: { title: { background: bg ? nameOf(bg) : '', music: music ? nameOf(music) : '' } }, report, missing };
}

/** An unnamed background photo that looks like the place a name describes ("bg park" -> green, outdoors). */
function lookMatch(name, candidates) {
  const hints = new Set();
  for (const t of terms(name)) for (const h of PLACE_HINTS[t] || []) hints.add(h);
  if (!hints.size) return null;
  let best = null, score = 0;
  for (const a of candidates) {
    if (a.type !== 'image' || !(a.category === 'background' || (a.vision && a.vision.kind === 'background'))) continue;
    const ws = words(a.name);
    if (ws.length && !ws.every((w) => GENERIC_WORD.test(w))) continue;
    const tags = new Set((a.vision && a.vision.tags) || []);
    let sc = [...hints].filter((h) => tags.has(h)).length;
    if ((hints.has('indoor') && tags.has('outside')) || (hints.has('outside') && tags.has('indoor'))) sc -= 2;
    if (sc > score) {
      score = sc;
      best = a;
    }
  }
  return score >= Math.min(2, hints.size) ? best : null;
}

function bestFileMatch(name, candidates) {
  const want = words(name);
  if (!want.length) return null;
  let best = null, score = 0;
  for (const a of candidates) {
    const have = new Set(words(a.name).concat(words(String(a.original || '').replace(/\.[^.]+$/, ''))));
    const hit = want.filter((w) => have.has(w)).length;
    const s = hit / want.length + (hit && have.size === hit ? 0.1 : 0);
    // "bg park" matches "park.png"; "eileen happy" needs both words
    const needed = want.filter((w) => !/^(bg|cg|background|sprite|music|sfx|bgm)$/.test(w)).length;
    const hitNeeded = want.filter((w) => !/^(bg|cg|background|sprite|music|sfx|bgm)$/.test(w) && have.has(w)).length;
    if (hitNeeded === needed && needed > 0 && s > score) {
      score = s;
      best = a;
    }
  }
  return best;
}
