// Shared language helpers for the story builder: word splitting, emotions,
// place synonyms and fuzzy matching. Everything here is plain rule-based
// code that runs offline — no data ever leaves the device.

/** Lowercase words without accents: "Café—Night!" -> ["cafe", "night"] */
export function words(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export const titleCase = (s) => String(s || '').replace(/\b([a-z])/g, (m) => m.toUpperCase());

export function capitalize(s) {
  s = String(s || '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ------------------------------------------------------------------ emotions

export const EMOTION_GROUPS = {
  happy: 'happy smile smiles smiling smiled grin grins grinning glad cheerful joy joyful laugh laughs laughing laughed giggle giggles giggled excited delighted beaming beam pleased content chuckle chuckled chuckles yay',
  sad: 'sad cry cries crying cried tears tearful teary upset sob sobs sobbing sobbed unhappy gloomy depressed down sorrow sigh sighs sighed sighing hurt lonely',
  angry: 'angry anger mad annoyed furious rage irritated frown frowns frowning frowned cross grumpy snapped snaps snap growled growl glare glared glaring yelled yell shouted shout scowl scowled',
  surprised: 'surprised surprise shock shocked gasp gasps gasped astonished amazed startled stunned wide',
  scared: 'scared afraid fear fearful frightened terrified nervous worried worry anxious panic panicked trembling trembled shaking shiver shivered',
  shy: 'shy blush blushes blushing blushed embarrassed flustered bashful stammered stammer stuttered mumbled timid',
  neutral: 'neutral normal default calm idle base plain standard regular',
  thinking: 'thinking think thoughtful pondering pondered wondering wondered confused curious puzzled hmm',
  tired: 'tired sleepy exhausted yawn yawned yawns bored weary',
  smug: 'smug proud confident wink winked smirk smirked smirks teasing teased cocky',
  serious: 'serious determined stern focused firm',
  love: 'love loving affectionate adoring heart hearts',
};

const EMOTION_OF = new Map();
for (const [group, list] of Object.entries(EMOTION_GROUPS)) for (const w of list.split(' ')) if (!EMOTION_OF.has(w)) EMOTION_OF.set(w, group);

/** Every word that can name an expression in a file name. */
export const EXPRESSIONS = new Set(EMOTION_OF.keys());

export const emotionOf = (word) => EMOTION_OF.get(String(word || '').toLowerCase()) || '';

export function normalizeExpression(word) {
  return String(word || '').toLowerCase();
}

const CUE_RULES = [
  ['happy', /\b(ha(ha)+|hehe+|yay+|hooray|great|awesome|wonderful|amazing|love it|thank you|thanks|perfect|fantastic|lovely|so happy|glad|can'?t wait)\b|[:;]-?\)|\^\^/i],
  ['sad', /\b(sorry|sigh|i miss|miss you|lonely|it hurts|cry|crying|tears|goodbye|i'?m sad|unfortunately|too late|alone)\b|:\(/i],
  ['angry', /\b(how dare|shut up|stop it|leave me alone|idiot|stupid|damn|enough|get out|i hate|furious|unbelievable)\b|!!+/i],
  ['surprised', /(\?!|!\?)|\b(what\?|huh\?|eh\?|no way|really\?|seriously\?|wait,? what|oh my|whoa|wow)\b/i],
  ['scared', /\b(help|scared|afraid|don'?t hurt|run!|what was that|someone'?s there|i'?m frightened|please don'?t)\b/i],
  ['shy', /\b(um+|uh+|b-but|i-i|w-well|n-no|it'?s not like)\b|\b(\w)-\2\w*/i],
  ['thinking', /\b(hmm+|let me think|i wonder|maybe|perhaps|i suppose)\b/i],
];

/**
 * Guesses the emotion of a line of dialogue from its words and from the
 * prose around it ("she laughed"). Returns a group name or ''.
 */
export function detectEmotion(text, around = '') {
  for (const w of words(around)) {
    const g = emotionOf(w);
    if (g && g !== 'neutral') return g;
  }
  const t = String(text || '');
  for (const [group, re] of CUE_RULES) if (re.test(t)) return group;
  return '';
}

// ------------------------------------------------------------------ places & matching

const SYNONYMS = [
  'cafe coffee coffeeshop cafeteria diner',
  'school classroom class academy campus',
  'home house apartment flat livingroom',
  'bedroom bed room',
  'street road avenue alley sidewalk crossing downtown',
  'park garden playground lawn',
  'forest woods wood trees jungle',
  'beach shore sea ocean coast seaside',
  'night evening midnight dark moon',
  'day morning noon afternoon daytime sunny',
  'sunset dusk twilight',
  'sunrise dawn',
  'city town urban skyline',
  'shop store market mall',
  'office work workplace company',
  'station platform train subway',
  'rooftop roof',
  'hospital clinic ward',
  'library books bookstore',
  'kitchen cooking',
  'castle palace throne',
  'sky clouds',
  'snow winter snowy',
  'rain rainy storm stormy',
  'church temple shrine chapel',
  'bar pub tavern inn',
  'space spaceship ship stars',
];
const SYN = new Map();
for (const line of SYNONYMS) {
  const ws = line.split(' ');
  for (const w of ws) if (!SYN.has(w)) SYN.set(w, ws[0]);
}

const STOP = new Set('a an the of in at on to and or with by for from into inside outside int ext i e is are was it its this that my your our their his her later same continuous moments'.split(' '));

/** Meaningful terms of a phrase, with synonyms folded together. */
export function terms(s) {
  const out = new Set();
  for (const w of words(s)) {
    if (STOP.has(w) || w.length < 2) continue;
    const stem = w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(s)$/, '') : w;
    out.add(SYN.get(w) || SYN.get(stem) || stem);
  }
  return out;
}

/** 0..1 — how well two phrases describe the same place. */
export function placeScore(a, b) {
  const ta = a instanceof Set ? a : terms(a);
  const tb = b instanceof Set ? b : terms(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit++;
  return hit / Math.min(ta.size, tb.size) * (0.6 + 0.4 * (hit / Math.max(ta.size, tb.size)));
}

/** Optimal string alignment distance (typos). */
export function editDistance(a, b) {
  a = String(a);
  b = String(b);
  const d = [];
  for (let i = 0; i <= a.length; i++) d[i] = [i];
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Best fuzzy match of `query` among `items` (strings or {name}). */
export function fuzzyFind(query, items, key = (x) => (typeof x === 'string' ? x : x.name)) {
  const q = words(query).join(' ');
  if (!q) return null;
  let best = null, bestScore = 0;
  for (const it of items) {
    const name = words(key(it)).join(' ');
    if (!name) continue;
    let score = 0;
    if (name === q) score = 1;
    else if (name.startsWith(q + ' ') || name.endsWith(' ' + q)) score = 0.85;
    else if (name.includes(q) || q.includes(name)) score = 0.7;
    else {
      const dist = editDistance(q, name);
      const max = Math.max(q.length, name.length);
      if (dist <= Math.max(1, Math.floor(max / 4))) score = 0.65 - dist / (max * 2);
      else score = placeScore(q, name) * 0.6;
    }
    if (score > bestScore) {
      bestScore = score;
      best = it;
    }
  }
  return bestScore >= 0.3 ? { item: best, score: bestScore } : null;
}

// ------------------------------------------------------------------ misc

/** A pleasant, readable name-box colour for the n-th character. */
export const CHARACTER_COLORS = ['#ff8fb1', '#8bd3ff', '#ffd65c', '#a98bff', '#7ee0a8', '#ffab70', '#ff7a7a', '#7fe3e0', '#d6a2ff', '#c3e88d'];

export const VOICES = ['soft', 'high', 'low', 'bubbly', 'deep', 'robot'];

/** Script-friendly id for a character name: "Old Man" -> "old_man" */
export function idFor(name) {
  const id = words(name).join('_');
  return /^[a-z_]/.test(id) ? id : id ? 'c_' + id : '';
}

/** Lightens or darkens a #rrggbb colour so it reads well on a dark box. */
export function readableColor(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#ff8fb1';
  let r = parseInt(m[1].slice(0, 2), 16), g = parseInt(m[1].slice(2, 4), 16), b = parseInt(m[1].slice(4, 6), 16);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum < 0.45) {
    const k = (0.62 - lum) / (1 - lum);
    r += (255 - r) * k;
    g += (255 - g) * k;
    b += (255 - b) * k;
  }
  return '#' + [r, g, b].map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}
