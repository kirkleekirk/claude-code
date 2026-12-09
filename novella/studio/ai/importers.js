// The story builder's reader: understands many ways people write stories and
// turns them into one simple structure the director can stage.
//
//   Prose / novel chapters   "Hi," Mika said, smiling.
//   Screenplays (Fountain)   INT. CAFÉ - NIGHT / MIKA / Hi!
//   Chat logs & scripts      Mika: Hi!   **Mika:** Hi!   <Mika> Hi!
//   Markdown outlines        # Chapter 1, lists of choices
//   Twine (Twee)             :: Passage  [[Go left->Left]]
//   ink                      === knot ===  * [Choice]  -> divert
//   Ren'Py / Novella         kept as they are (the builder only connects files)
//
// Output: { format, title, sections: [{ title, label, beats: [...] }], speakers }
// Beats: place, say, narrate, choice, jump, cue, set, end, raw.
import { words, detectEmotion, titleCase, idFor } from './text.js';

export const FORMATS = {
  novella: 'Novella script',
  renpy: "Ren'Py script",
  twee: 'Twine story (Twee)',
  ink: 'ink script',
  screenplay: 'Screenplay',
  chat: 'Dialogue script',
  markdown: 'Markdown outline',
  prose: 'Story / prose',
};

const NOVELLA_CMD = /^\s*(label\s+[\p{L}_][\p{L}\p{N}_.]*\s*$|scene\s+\S|show\s+\S|hide\s+\S|music\s+\S|sound\s+\S|choice\b|jump\s+\S|call\s+\S|set\s+\S|default\s+\S|wait\s+\d|character\s+\S|weather\s+\S|end\b|hotspots\b|hud\s|camera\s|move\s+\S)/u;
const RENPY_MARK = /^\s*(label\s+[\w.]+\s*(\(.*\))?\s*:\s*$|define\s+\w+\s*=\s*Character\s*\(|menu\s*:\s*$|\$\s|image\s+[\w ]+=|init\b|play\s+(music|sound)\s|with\s+\w+\s*$|return\s*$)/;
const RENPY_SAY = /^\s*[a-z_]\w*(\s+[a-z_]\w*)*\s+"[^"]*"\s*$/;
const SCENE_HEADING = /^\s*(?:\.(?!\.)\s*(.+)|(INT|EXT|EST|INT\.?\s*\/\s*EXT|I\s*\/\s*E)[.\s]\s*(.+))$/i;
const CHAPTER = /^\s*(chapter|part|act|episode|book|prologue|epilogue|interlude)\b\s*([\w\d]+)?\s*(?:[:.\-–—]\s*(.*))?$/i;
const PLACE_LINE = /^\s*(scene|location|setting|place|where)\s*[:\-–—]\s*(.+)$/i;
const BREAK = /^\s*(\*\s*\*\s*\*|(?:-\s*){3,}|_{3,}|#\s*#\s*#|~{3,}|⁂|•\s*•\s*•)\s*$/;
const TRANSITION = /^\s*(fade in|fade out|fade to black|fade to white|cut to|smash cut to|dissolve to|match cut to|time cut|flashback|end flashback)\s*[:.]?\s*$/i;
const CUE = /^\s*\[\s*(bg|background|scene|location|music|song|bgm|sound|sfx|se|show|enter|hide|exit|leave|cg|image|picture|weather|wait|pause|fade|flash|shake|end|video|movie|title)\s*[:=]?\s*([^\]]*)\]\s*$/i;
const MD_IMAGE = /^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$/;
const CHOICE_HEAD = /^\s*(?:\[\s*choice\s*\]|(?:choice|choices|choose|decision|options?|menu|player choice)\s*(?:[:\-–—]\s*(.*)|$))/i;
const OPTION = /^(\s*)(?:[-*+•>]|\d+[.)]|[a-hA-H][.)]|\[\s?\])\s+(.+)$/;
const JUMP_LINE = /^\s*(?:->|→|=>|goto|go to|jump to|jump)\s+(.+?)\s*$/i;
const END_LINE = /^\s*(?:the end|end|fin|\[end\]|-> ?end|-> ?done)\s*\.?\s*$/i;
const NARRATOR = /^(narrator|narration|narrative|n|description|action)$/i;
const TITLE_KEYS = /^(title|credit|author|authors|source|draft date|date|contact|copyright|notes|revision)\s*:/i;
const NOT_NAMES = new Set(
  ('the a an then but and so now just still yet her his their its it this that there here when while after before suddenly finally maybe perhaps yes no oh well okay ok ' +
    'meanwhile later soon outside inside behind someone everyone nobody something everything note notes time setting scene location chapter choice choices option options ' +
    'ps p.s warning tip hint example question answer summary title author http https www step part act episode day night morning evening').split(' ')
);

const SPEECH_VERBS =
  'said|says|asked|asks|replied|replies|answered|answers|whispered|whispers|shouted|shouts|yelled|yells|cried|called|muttered|murmured|exclaimed|added|continued|began|laughed|laughs|sighed|sighs|snapped|growled|giggled|groaned|gasped|breathed|admitted|insisted|explained|told|agreed|offered|teased|smiled|grinned|nodded|stammered|stuttered|sobbed|hissed|chuckled|mumbled|announced|declared|demanded|wondered|mused|warned|pleaded|begged|protested|joked|promised|repeated|interrupted|suggested|confessed|screamed|roared|bellowed|sang|purred|scoffed|grumbled|whimpered|panted|squeaked|chirped|retorted|observed|noted|remarked|responded|blurted|managed|squealed|huffed|sniffed|snorted|grunted|called out|went on|piped up';
const VERB = '(?:' + SPEECH_VERBS + ')';
const NAME = "((?:(?:Mr|Mrs|Ms|Dr|Miss|Sir|Lady|Lord|Prof)\\.?\\s+)?\\p{Lu}[\\p{L}'’-]+(?:\\s+\\p{Lu}[\\p{L}'’-]+)?)";
const PRON = '(he|she|they|i|we|you|it)';
const AFTER_ATTR = new RegExp('^\\s*[,.]?\\s*(?:' + NAME + '\\s+(?:\\w+ly\\s+)?' + VERB + '|' + VERB + '\\s+' + NAME + '|' + PRON + '\\s+(?:\\w+ly\\s+)?' + VERB + ')\\b', 'iu');
const BEFORE_ATTR = new RegExp('(?:' + NAME + '\\s+(?:\\w+ly\\s+)?' + VERB + '|' + PRON + '\\s+(?:\\w+ly\\s+)?' + VERB + ')(?:\\s+\\w+){0,3}\\s*[,:]?\\s*$', 'iu');
const QUOTE_RE = /“([^”]*)”|"([^"]*)"|«\s?([^»]*?)\s?»|„([^“”]*)[“”]|「([^」]*)」|『([^』]*)』/g;

// ------------------------------------------------------------------ detection

export function detectFormat(text) {
  const src = clean(text);
  const lines = src.split('\n');
  const ne = lines.filter((l) => l.trim());
  const n = Math.max(1, ne.length);
  const count = (re) => ne.reduce((k, l) => k + (re.test(l) ? 1 : 0), 0);
  const twee = count(/^::\s*\S/);
  const ink = count(/^\s*(={2,3}\s*\w+|[*+]+\s*\[|->\s*\w+\s*$|VAR\s+\w+\s*=|~\s)/);
  const renpy = count(RENPY_MARK) + count(RENPY_SAY);
  const novella = count(NOVELLA_CMD);
  const heading = count(SCENE_HEADING);
  const cues = countCues(lines);
  const colon = count(/^\s*(\*\*|__)?\p{L}[\p{L}\p{N} .'’()-]{0,30}?(\*\*|__)?\s*(\([^)]*\)\s*)?[:：]\s*\S/u) - count(TITLE_KEYS);
  const md = count(/^#{1,6}\s+\S/);
  const quotes = (src.match(/[“"«„「]/g) || []).length;
  let format = 'prose', confidence = 0.5;
  if (twee >= 2) [format, confidence] = ['twee', 0.95];
  else if (ink >= 3 && ink / n > 0.05) [format, confidence] = ['ink', 0.8];
  else if ((renpy >= 3 || (renpy >= 2 && renpy / n >= 0.3)) && (/^\s*label\s+\w+\s*:/m.test(src) || /Character\s*\(/.test(src))) [format, confidence] = ['renpy', 0.9];
  else if ((novella >= 3 && novella / n > 0.06) || (novella >= 2 && novella / n >= 0.3)) [format, confidence] = ['novella', 0.85];
  else if (heading >= 1 || cues >= 3) [format, confidence] = ['screenplay', heading ? 0.9 : 0.7];
  else if (colon / n > 0.25) [format, confidence] = ['chat', 0.8];
  else if (md >= 2) [format, confidence] = ['markdown', 0.7];
  else if (quotes >= 2) [format, confidence] = ['prose', 0.75];
  return { format, label: FORMATS[format], confidence };
}

function countCues(lines) {
  let k = 0;
  for (let i = 0; i + 1 < lines.length; i++) if (isCue(lines[i]) && lines[i + 1].trim() && !isCue(lines[i + 1])) k++;
  return k;
}

function isCue(line) {
  const t = line.trim();
  if (!t || t.length > 40 || /[.!?:]$/.test(t.replace(/\((v\.o\.|o\.s\.|o\.c\.|cont'?d|cont\.)\)$/i, '').trim()) && !/\)$/.test(t)) return false;
  const name = t.replace(/\s*\([^)]*\)\s*$/, '').replace(/\^$/, '').trim();
  if (!/^[\p{Lu}][\p{Lu}\p{N} .'’-]*$/u.test(name) || !/\p{Lu}{2}/u.test(name) && name.length > 1) return false;
  if (name.split(/\s+/).length > 4 || SCENE_HEADING.test(t) || TRANSITION.test(t) || /^(THE END|END|FIN)$/.test(name)) return false;
  return true;
}

export function clean(text) {
  return String(text || '')
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/[  ]+$/gm, '');
}

// ------------------------------------------------------------------ entry point

/**
 * Parses a story. Returns { format, title, sections, speakers, native?, text? }.
 * Native formats (Novella, Ren'Py) are returned as text for the builder to adapt.
 */
export function parseStory(text, format = null) {
  const src = clean(text);
  const fmt = format || detectFormat(src).format;
  if (fmt === 'novella' || fmt === 'renpy') return { format: fmt, native: true, text: src, sections: [], speakers: new Map(), title: '' };
  let story;
  if (fmt === 'twee') story = parseTwee(src);
  else if (fmt === 'ink') story = parseInk(src);
  else story = parseText(src, fmt);
  story.format = fmt;
  finishStory(story);
  return story;
}

// ------------------------------------------------------------------ the universal text reader

function newState() {
  return { speakers: new Map(), last: [], mentioned: '' };
}

function noteSpeaker(st, name) {
  const key = name.toLowerCase();
  const rec = st.speakers.get(key);
  if (rec) {
    rec.lines++;
    rec.forms[name] = (rec.forms[name] || 0) + 1;
  } else st.speakers.set(key, { name, lines: 1, forms: { [name]: 1 }, order: st.speakers.size });
  if (st.last[st.last.length - 1] !== key) st.last.push(key);
  if (st.last.length > 4) st.last.shift();
}

/** Prose, screenplays, chat logs and Markdown all go through here. */
export function parseText(src, fmt = 'prose') {
  const lines = src.split('\n');
  const story = { title: '', sections: [], meta: {} };
  const st = newState();
  let start = 0;

  // Fountain title page: "Title: ..." lines at the very top
  if (TITLE_KEYS.test(lines[0] || '')) {
    while (start < lines.length && lines[start].trim()) {
      const m = /^\s*([\w ]+?)\s*:\s*(.*)$/.exec(lines[start]);
      if (m) story.meta[m[1].toLowerCase()] = m[2].trim();
      start++;
    }
    story.title = story.meta.title || '';
  }
  // Markdown: a single "# Title" at the top
  const firstReal = lines.findIndex((l, k) => k >= start && l.trim());
  if (firstReal >= 0 && /^#\s+\S/.test(lines[firstReal]) && lines.filter((l) => /^#\s+\S/.test(l)).length === 1 && lines.some((l) => /^#{2,}\s+\S/.test(l))) {
    story.title = lines[firstReal].replace(/^#\s+/, '').trim();
    lines[firstReal] = '';
  }

  let section = { title: 'Start', beats: [] };
  story.sections.push(section);
  const beats = () => section.beats;
  const newSection = (title) => {
    if (!section.beats.length && story.sections.length === 1 && section.title === 'Start') section.title = title;
    else {
      section = { title, beats: [] };
      story.sections.push(section);
    }
  };
  parseBlock(lines.slice(start), 0, { st, fmt, beats, newSection, top: true });
  story.speakers = st.speakers;
  return story;
}

/**
 * Reads lines into beats. ctx.beats() returns the list to add to; at the top
 * level ctx.newSection(title) starts a chapter.
 */
function parseBlock(lines, baseInd, ctx) {
  const { st, fmt } = ctx;
  let para = [];
  const flush = () => {
    if (!para.length) return;
    const text = para.join(' ').replace(/\s+/g, ' ').trim();
    para = [];
    if (text) proseBeats(text, st, ctx.beats());
  };
  const indentOf = (l) => /^ */.exec(l)[0].length;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const t = raw.trim();
    if (!t) {
      flush();
      continue;
    }
    if (/^(\/\/|%|<!--)/.test(t) || /^\[\[.*\]\]$/.test(t) && !/->|\|/.test(t) && fmt === 'screenplay' || /^\/\*/.test(t)) {
      if (/^\/\*/.test(t)) while (i < lines.length && !/\*\/\s*$/.test(lines[i])) i++;
      flush();
      continue;
    }
    if (fmt === 'screenplay' && /^\s*=(?!=)/.test(t)) continue; // synopsis
    let m;

    // Markdown headings and chapter lines
    if ((m = /^(#{1,6})\s+(.+?)\s*#*$/.exec(t)) && ctx.top) {
      flush();
      const title = m[2].replace(/[*_`]/g, '').trim();
      if (SCENE_HEADING.test(title)) {
        place(ctx.beats(), title);
        continue;
      }
      ctx.newSection(title);
      const pm = placeOfTitle(title);
      if (pm) ctx.beats().push({ t: 'place', text: pm, terms: [...termsOf(pm)], fromTitle: true });
      continue;
    }
    if ((m = CHAPTER.exec(t)) && ctx.top && t.length < 70 && !/[.!?]$/.test(t.replace(/[.]$/, '') + (t.endsWith('.') ? '' : ''))) {
      flush();
      const title = t.replace(/[.:]$/, '');
      ctx.newSection(title);
      const pm = placeOfTitle(title);
      if (pm) ctx.beats().push({ t: 'place', text: pm, terms: [...termsOf(pm)], fromTitle: true });
      continue;
    }
    if (SCENE_HEADING.test(t) && !/[a-z]{3,}/.test(t.replace(/\b(int|ext|est|day|night)\b/gi, '').slice(0, 4)) && t.length < 90) {
      flush();
      place(ctx.beats(), t);
      continue;
    }
    if ((m = PLACE_LINE.exec(t))) {
      flush();
      place(ctx.beats(), m[2]);
      continue;
    }
    if (BREAK.test(t)) {
      flush();
      ctx.beats().push({ t: 'place', break: true, text: '', terms: [] });
      continue;
    }
    if ((m = TRANSITION.exec(t))) {
      flush();
      ctx.beats().push({ t: 'cue', kind: 'transition', value: m[1].toLowerCase() });
      continue;
    }
    if ((m = CUE.exec(t))) {
      flush();
      cue(ctx.beats(), m[1].toLowerCase(), m[2].trim());
      continue;
    }
    if ((m = MD_IMAGE.exec(t))) {
      flush();
      ctx.beats().push({ t: 'cue', kind: 'image', value: (m[1] || m[2].replace(/^.*\//, '')).trim() });
      continue;
    }

    // Choices: a "Choice:" header followed by - options
    const ch = CHOICE_HEAD.exec(t);
    if (ch && nextOptionLine(lines, i + 1) > 0) {
      flush();
      const prompt = (ch[1] || '').trim();
      i = readChoice(lines, i + 1, indentOf(raw), prompt, ctx);
      continue;
    }
    // A question followed directly by a list of options with targets, or ink/Twine style links
    if (OPTION.test(raw) && optionRun(lines, i)) {
      flush();
      i = readChoice(lines, i, indentOf(raw) - 1, '', ctx);
      continue;
    }
    if (/\[\[[^\]]+\]\]/.test(t)) {
      flush();
      i = readLinks(lines, i, ctx);
      continue;
    }
    if ((m = JUMP_LINE.exec(t)) && !/[.!?]$/.test(t) && t.length < 60) {
      flush();
      if (/^(end|done)$/i.test(m[1])) ctx.beats().push({ t: 'end' });
      else ctx.beats().push({ t: 'jump', target: m[1] });
      continue;
    }
    if (END_LINE.test(t) && (i >= lines.length - 3 || !lines.slice(i + 1).some((l) => l.trim()))) {
      flush();
      ctx.beats().push({ t: 'end', text: /the end/i.test(t) ? 'THE END' : null });
      continue;
    }
    if (fmt === 'screenplay' || fmt === 'chat' || fmt === 'markdown' || fmt === 'prose') {
      // Screenplay character cue followed by dialogue
      if (isCue(raw) && lines[i + 1] && lines[i + 1].trim() && !isCue(lines[i + 1]) && (fmt === 'screenplay' || /\p{Lu}{3}/u.test(t))) {
        flush();
        const name = titleCase(t.replace(/\s*\([^)]*\)\s*$/, '').replace(/\^$/, '').trim().toLowerCase());
        let j = i + 1;
        let paren = '';
        const parts = [];
        while (j < lines.length && lines[j].trim()) {
          const s = lines[j].trim();
          if (/^\(.*\)$/.test(s)) {
            if (parts.length) {
              say(ctx.beats(), st, name, parts.join(' '), paren);
              parts.length = 0;
            }
            paren = s.slice(1, -1);
          } else parts.push(s);
          j++;
        }
        if (parts.length) say(ctx.beats(), st, name, parts.join(' '), paren);
        i = j - 1;
        continue;
      }
    }
    // Chat style: Name: text  /  **Name:** text  /  <Name> text
    const cd = colonDialogue(t, fmt);
    if (cd) {
      flush();
      if (NARRATOR.test(cd.name)) narrate(ctx.beats(), cd.text);
      else say(ctx.beats(), st, cd.name, cd.text, cd.note);
      continue;
    }
    // Ink/Twine-style variable changes
    if ((m = /^\s*(?:~|\$)\s*([\p{L}_][\p{L}\p{N}_.]*\s*(?:\+=|-=|\*=|\/=|=)\s*.+)$/u.exec(t))) {
      flush();
      ctx.beats().push({ t: 'set', src: m[1] });
      continue;
    }
    // prose: keep collecting the paragraph
    if (fmt === 'chat' || fmt === 'screenplay') {
      // one line = one beat in scripts
      flush();
      proseBeats(t.replace(/^\*(.+)\*$/, '$1'), st, ctx.beats());
    } else para.push(t);
  }
  flush();
}

function nextOptionLine(lines, i) {
  while (i < lines.length && !lines[i].trim()) i++;
  return i < lines.length && OPTION.test(lines[i]) ? i : -1;
}

/** A list counts as a choice when its items point somewhere (-> target) or follow a question. */
function optionRun(lines, i) {
  let k = i, withTarget = 0, total = 0;
  const ind = /^ */.exec(lines[i])[0].length;
  while (k < lines.length && (OPTION.test(lines[k]) || (lines[k].trim() && /^ */.exec(lines[k])[0].length > ind))) {
    const m = OPTION.exec(lines[k]);
    if (m && m[1].length === ind) {
      total++;
      if (/(->|→|=>)\s*\S|\((go to|goto|jump to|see)\s/i.test(m[2]) || /^\[.+\]/.test(m[2])) withTarget++;
    }
    k++;
  }
  let p = i - 1;
  while (p >= 0 && !lines[p].trim()) p--;
  const question = p >= 0 && /\?\s*$/.test(lines[p].trim());
  return total >= 2 && (withTarget === total || (question && total <= 6 && withTarget >= 1) || (question && /^\s*>/.test(lines[i])));
}

function splitTarget(text) {
  // the last arrow wins; an arrow inside brackets is part of the text: "Right (go -> there)"
  let m = /^(.*)\s*(?:->|→|=>)\s*(.+)$/.exec(text);
  const balanced = (s) => (s.match(/\(/g) || []).length === (s.match(/\)/g) || []).length;
  if (m && m[1].trim() && balanced(m[1]) && balanced(m[2])) return { text: m[1].trim(), target: m[2].trim() };
  m = /^(.*?)\s*\((?:go to|goto|jump to|see)\s+(.+?)\)\s*$/i.exec(text);
  if (m) return { text: m[1].trim(), target: m[2].trim() };
  return { text: text.trim(), target: null };
}

/** Reads "- option" lines (with indented branches). Returns the last line index used. */
function readChoice(lines, i, headInd, prompt, ctx) {
  const choice = { t: 'choice', prompt, options: [] };
  ctx.beats().push(choice);
  let optInd = -1;
  while (i < lines.length) {
    if (!lines[i].trim()) {
      const nx = nextOptionLine(lines, i);
      if (nx < 0 || /^ */.exec(lines[nx])[0].length !== optInd) break;
      i = nx;
    }
    const m = OPTION.exec(lines[i]);
    if (!m) break;
    const ind = m[1].length;
    if (optInd < 0) optInd = ind;
    if (ind !== optInd) break;
    let { text, target } = splitTarget(m[2].replace(/^\[(.*)\]$/, '$1'));
    text = text.replace(/^\[(.*)\]$/, '$1').replace(/^["“](.*)["”]$/, '$1');
    // branch lines: deeper than the option marker
    const branch = [];
    let j = i + 1;
    while (j < lines.length) {
      const l = lines[j];
      if (l.trim() && /^ */.exec(l)[0].length <= optInd) break;
      if (!l.trim()) {
        let k = j;
        while (k < lines.length && !lines[k].trim()) k++;
        if (k >= lines.length || /^ */.exec(lines[k])[0].length <= optInd) break;
      }
      branch.push(l);
      j++;
    }
    const opt = { text, target, beats: [] };
    if (branch.length) {
      const minInd = Math.min(...branch.filter((l) => l.trim()).map((l) => /^ */.exec(l)[0].length));
      parseBlock(
        branch.map((l) => l.slice(Math.min(minInd, /^ */.exec(l)[0].length))),
        0,
        Object.assign({}, ctx, { top: false, beats: () => opt.beats })
      );
    }
    choice.options.push(opt);
    i = j;
  }
  void headInd;
  return i - 1;
}

/** Lines with [[links]] (Twine style) become a choice; the rest stays text. */
function readLinks(lines, i, ctx) {
  const choice = { t: 'choice', prompt: '', options: [] };
  let j = i;
  while (j < lines.length && lines[j].trim() && /\[\[[^\]]+\]\]/.test(lines[j])) {
    const line = lines[j];
    const rest = line.replace(/\[\[([^\]]+)\]\]/g, (all, inner) => {
      choice.options.push(linkOption(inner));
      return '';
    }).trim();
    if (rest && !/^[|•·,\s-]*$/.test(rest)) proseBeats(rest, ctx.st, ctx.beats());
    j++;
  }
  if (choice.options.length) ctx.beats().push(choice);
  return j - 1;
}

function linkOption(inner) {
  let m;
  if ((m = /^(.*?)->(.*)$/.exec(inner))) return { text: m[1].trim(), target: m[2].trim(), beats: [] };
  if ((m = /^(.*?)<-(.*)$/.exec(inner))) return { text: m[2].trim(), target: m[1].trim(), beats: [] };
  if ((m = /^(.*?)\|(.*)$/.exec(inner))) return { text: m[1].trim(), target: m[2].trim(), beats: [] };
  return { text: inner.trim(), target: inner.trim(), beats: [] };
}

function colonDialogue(t, fmt) {
  let m = /^<([^<>]{1,30})>\s+(.+)$/.exec(t);
  if (m) return { name: m[1].trim(), text: m[2].trim(), note: '' };
  m = /^(?:\*\*|__)?([\p{L}][\p{L}\p{N} .'’-]{0,30}?)(?:\*\*|__)?\s*(?:\(([^)]{1,30})\)|\[([^\]]{1,30})\])?\s*(?:\*\*|__)?\s*[:：]\s*(?:\*\*|__)?\s*(.+)$/u.exec(t);
  if (!m) return null;
  const name = m[1].trim();
  const text = m[4].trim();
  if (!text || /^\/\//.test(text) || /^\d/.test(text) && /^\d{1,2}$/.test(name)) return null;
  const lname = name.toLowerCase();
  if (NOT_NAMES.has(lname) || TITLE_KEYS.test(name + ':') || name.split(/\s+/).length > 4) return null;
  // names are capitalised: "Old Man" or "Mika chan", not "Show me the way"
  const rest = name.split(/\s+/).slice(1).filter((w) => /^\p{Ll}/u.test(w) && !/^(de|da|di|du|van|von|der|den|le|la|el|al|bin|ibn|of|the|chan|kun|san|sama|senpai|sensei)$/.test(w));
  if (rest.length && name.split(/\s+/).length > 2) return null;
  if (!/^\p{Lu}/u.test(name) && fmt !== 'chat') return null;
  if (/^(https?|www|ftp)$/i.test(name)) return null;
  // "It was 10:30" / "Note: ..." style false positives
  if (fmt === 'prose' && name.split(/\s+/).length > 2) return null;
  return { name, text, note: (m[2] || m[3] || '').trim() };
}

function place(beats, text) {
  const m = SCENE_HEADING.exec(text);
  let where = text, time = '';
  if (m) {
    where = (m[1] || m[3] || '').trim();
    const tm = /\s+[-–—]+\s+([^-–—]+)$/.exec(where);
    if (tm) {
      time = tm[1].trim().toLowerCase();
      where = where.slice(0, tm.index).trim();
    }
  } else {
    const tm = /^(.*?)(?:,|\s+[-–—]+|\s+at)\s+(night|day|morning|evening|afternoon|dawn|dusk|sunset|sunrise|midnight|noon|later)\s*\.?$/i.exec(where);
    if (tm) {
      where = tm[1].trim();
      time = tm[2].toLowerCase();
    }
  }
  where = where.replace(/[.]+$/, '').trim();
  const weather = /\b(rain|rainy|raining|storm|stormy)\b/i.test(text) ? 'rain' : /\b(snow|snowy|snowing|blizzard)\b/i.test(text) ? 'snow' : '';
  const io = m && m[2] ? (/^EXT/i.test(m[2]) ? 'outside' : /^INT/i.test(m[2]) && !/EXT/i.test(m[2]) ? 'indoor' : '') : '';
  beats.push({ t: 'place', text: where, time, weather, terms: [...termsOf(where + ' ' + time)], ...(io ? { io } : {}) });
}

function termsOf(s) {
  return new Set(words(s).filter((w) => w.length > 1 && !NOT_NAMES.has(w) && !/^(int|ext|est|the|of|cont|continuous|same|moments|later)$/.test(w)));
}

const PLACE_WORDS = new Set(
  ('cafe coffee school class classroom room street park forest woods beach home house apartment office station roof rooftop library garden city town castle ' +
    'shop store market kitchen hospital church temple shrine bar lake river sea ocean mountain village space ship hall bedroom bathroom night morning evening ' +
    'dawn dusk sunset alley bridge field meadow cave dungeon desert island harbor port train bus car lab laboratory gym pool playground cafeteria dorm attic basement yard balcony').split(' ')
);

/** "Chapter 2: The Rooftop" -> "The Rooftop" when it names a place. */
function placeOfTitle(title) {
  const m = /^(?:chapter|part|act|scene|episode)\s*[\w\d]*\s*[:.\-–—]\s*(.+)$/i.exec(title);
  const t = m ? m[1] : title;
  return words(t).some((w) => PLACE_WORDS.has(w) || PLACE_WORDS.has(w.replace(/s$/, ''))) ? t : '';
}

function cue(beats, kind, value) {
  const map = { background: 'bg', location: 'bg', scene: 'bg', song: 'music', bgm: 'music', sfx: 'sound', se: 'sound', enter: 'show', exit: 'hide', leave: 'hide', picture: 'image', pause: 'wait', movie: 'video' };
  const k = map[kind] || kind;
  if (k === 'bg') place(beats, value);
  else if (k === 'end') beats.push({ t: 'end', text: value || null });
  else beats.push({ t: 'cue', kind: k, value });
}

function narrate(beats, text) {
  for (const chunk of splitSentences(text)) beats.push({ t: 'narrate', text: chunk });
}

function say(beats, st, name, text, note = '') {
  name = name.replace(/\s+/g, ' ').trim();
  if (NARRATOR.test(name)) return narrate(beats, text);
  noteSpeaker(st, name);
  const emotion = detectEmotion(text, note);
  const chunks = splitSentences(text.replace(/^["“](.*)["”]$/, '$1'), 230);
  chunks.forEach((c, k) => beats.push({ t: 'say', who: name, text: c, emotion: k === 0 ? emotion : '' }));
}

/** Breaks long text into lines that fit a text box (at sentence ends). */
export function splitSentences(text, max = 220) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t ? [t] : [];
  const sentences = t.match(/[^.!?…]+(?:[.!?…]+["”’)\]]*|$)\s*/g) || [t];
  const out = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && (cur + s).length > max) {
      out.push(cur.trim());
      cur = '';
    }
    if (s.length > max) {
      // very long sentence: break at commas
      const parts = s.split(/(?<=[,;:—])\s+/);
      for (const p of parts) {
        if (cur && (cur + ' ' + p).length > max) {
          out.push(cur.trim());
          cur = '';
        }
        cur += (cur ? ' ' : '') + p;
      }
    } else cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// ------------------------------------------------------------------ prose dialogue

/** Splits a prose paragraph into narration and attributed dialogue. */
function proseBeats(text, st, beats) {
  const segs = [];
  let last = 0;
  let m;
  QUOTE_RE.lastIndex = 0;
  while ((m = QUOTE_RE.exec(text))) {
    const q = m.slice(1).find((x) => x != null);
    if (q == null || !q.trim()) continue;
    segs.push({ kind: 'text', s: text.slice(last, m.index) });
    segs.push({ kind: 'quote', s: q.trim() });
    last = QUOTE_RE.lastIndex;
  }
  segs.push({ kind: 'text', s: text.slice(last) });
  const quotes = segs.filter((s) => s.kind === 'quote');
  if (!quotes.length) {
    remember(st, text);
    return narrate(beats, text);
  }
  // Short scare-quotes inside narration ("the so-called 'hero'") stay narration.
  if (quotes.every((q) => q.s.split(/\s+/).length <= 2 && !/[.!?,…]$/.test(q.s)) && segs.some((s) => s.kind === 'text' && s.s.trim().length > 30)) {
    remember(st, text);
    return narrate(beats, text);
  }

  // Who speaks in this paragraph?
  let speaker = '', emotionHint = '';
  for (let k = 0; k < segs.length && !speaker; k++) {
    if (segs[k].kind !== 'text') continue;
    const prevQuote = k > 0 && segs[k - 1].kind === 'quote';
    const nextQuote = k + 1 < segs.length && segs[k + 1].kind === 'quote';
    let a = null;
    if (prevQuote) a = AFTER_ATTR.exec(segs[k].s);
    if (!a && nextQuote) a = BEFORE_ATTR.exec(segs[k].s);
    if (a) {
      const name = a.slice(1).find((x) => x && /^\p{Lu}/u.test(x) && !/^(he|she|they|i|we|you|it)$/i.test(x));
      const pron = a.slice(1).find((x) => x && /^(he|she|they|i|we|you|it)$/i.test(x));
      if (name && !NOT_NAMES.has(name.toLowerCase())) speaker = cleanName(name);
      else if (pron) speaker = resolvePronoun(st, pron);
      emotionHint = segs[k].s;
      segs[k].attribution = a[0];
    }
  }
  // No speech tag: an action just before the quote names the speaker
  // ("Pip floated over. "Hi!""), otherwise the conversation alternates.
  if (!speaker && segs[0].kind === 'text') {
    const subj = lastSubject(segs[0].s, st);
    if (subj) speaker = subj;
  }
  if (!speaker) speaker = alternate(st);

  const narrationBefore = [];
  const lines = [];
  for (const seg of segs) {
    if (seg.kind === 'quote') {
      const prev = lines[lines.length - 1];
      if (typeof prev === 'string' && /[,—–-]$/.test(prev) && /^\p{Ll}/u.test(seg.s)) lines[lines.length - 1] = prev.replace(/,$/, ',') + ' ' + seg.s;
      else lines.push(seg.s);
      continue;
    }
    let s = seg.s;
    if (seg.attribution) s = s.replace(seg.attribution, '');
    s = s.replace(/^[\s,.;:—-]+/, '').replace(/[\s,;:—-]+$/, '').trim();
    // drop trailing participles that were part of the tag: ", smiling."
    if (seg.attribution && /^\w+ing\b[^.!?]*[.!?]?$/.test(s) && s.split(/\s+/).length <= 4) s = '';
    if (s && /[\p{L}]{2}/u.test(s)) {
      const sentence = /[.!?…]$/.test(s) ? s : s + '.';
      if (!lines.length) narrationBefore.push(capitalizeFirst(sentence));
      else lines.push({ narration: capitalizeFirst(sentence) });
    }
  }
  remember(st, narrationBefore.join(' '));
  for (const n of narrationBefore) narrate(beats, n);
  let first = true;
  for (const l of lines) {
    if (typeof l === 'object') {
      narrate(beats, l.narration);
      continue;
    }
    const textLine = l.replace(/,$/, '.');
    if (speaker) {
      say(beats, st, speaker, textLine, first ? emotionHint : '');
      st.mentioned = speaker;
    } else narrate(beats, '“' + textLine + '”');
    first = false;
  }
}

const capitalizeFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function cleanName(name) {
  return name.replace(/[’']s$/, '').trim();
}

const SUBJECT = /(?:^|[.!?]\s+|,\s+|\band\s+|\bthen\s+)((?:(?:Mr|Mrs|Ms|Dr|Miss)\.?\s+)?\p{Lu}[\p{L}'’-]+)\s+(?:\w+ly\s+)?(?:was\s+|had\s+|is\s+)?([a-z]+(?:ed|s|ew|ook|ood|ung|ame|ent|ought|ept|ot|aw|ay))\b/gu;

/** The last character doing something in a bit of narration ("Mika wiped..."). */
function lastSubject(text, st) {
  let m, best = '';
  SUBJECT.lastIndex = 0;
  while ((m = SUBJECT.exec(String(text)))) {
    const name = cleanName(m[1]);
    if (NOT_NAMES.has(name.toLowerCase()) || /^(It|He|She|They|We|You|I)$/.test(name)) continue;
    best = name;
  }
  if (!best) {
    // a known character mentioned anywhere
    const known = [...st.speakers.values()].map((r) => r.name);
    let at = -1;
    for (const k of known) {
      const i = String(text).lastIndexOf(k);
      if (i > at) {
        at = i;
        best = k;
      }
    }
  }
  return best;
}

/** Remembers the last character named in narration (for "she said"). */
function remember(st, text) {
  const who = lastSubject(text, st);
  if (who) st.mentioned = who;
}

function resolvePronoun(st, pron) {
  if (/^i|we$/i.test(pron)) return 'Me';
  if (st.mentioned) return st.mentioned;
  return alternate(st);
}

/** Unattributed lines in a conversation alternate between the last two speakers. */
function alternate(st) {
  const L = st.last;
  if (L.length >= 2) {
    const rec = st.speakers.get(L[L.length - 2]);
    return rec ? rec.name : '';
  }
  return '';
}

// ------------------------------------------------------------------ Twine (Twee 3)

export function parseTwee(src) {
  const story = { title: '', sections: [], meta: {} };
  const st = newState();
  const passages = [];
  let cur = null;
  for (const line of src.split('\n')) {
    const m = /^::\s*(.+?)\s*(\[[^\]]*\])?\s*(\{.*\})?\s*$/.exec(line);
    if (m) {
      cur = { name: m[1].trim(), tags: (m[2] || '').slice(1, -1).split(/\s+/).filter(Boolean), lines: [] };
      passages.push(cur);
    } else if (cur) cur.lines.push(line);
  }
  let startName = null;
  for (const p of passages) {
    if (p.name === 'StoryTitle') story.title = p.lines.join(' ').trim();
    else if (p.name === 'StoryData') {
      try {
        const d = JSON.parse(p.lines.join('\n'));
        startName = d.start || null;
      } catch (e) {
        /* ignore */
      }
    }
  }
  const real = passages.filter((p) => !/^(StoryTitle|StoryData|StoryInit|StoryAuthor|StoryCaption|StoryMenu|StoryBanner|StorySubtitle|StoryShare|PassageReady|PassageDone|PassageHeader|PassageFooter|UserScript|UserStylesheet)$/.test(p.name) && !p.tags.some((t) => /^(script|stylesheet|widget|header|footer|startup)$/.test(t)));
  const startIdx = Math.max(0, real.findIndex((p) => p.name === (startName || 'Start')));
  const ordered = startIdx > 0 ? [real[startIdx], ...real.slice(0, startIdx), ...real.slice(startIdx + 1)] : real;
  const init = passages.find((p) => p.name === 'StoryInit');
  for (const p of ordered) {
    const section = { title: p.name, beats: [], passage: true };
    if (init && p === ordered[0]) {
      for (const l of init.lines) {
        const sm = /(?:<<set\s+\$?|\(set:\s*\$?)([\w.]+)\s+(?:to|=)\s+([^>)]+)/i.exec(l);
        if (sm) section.beats.push({ t: 'default', src: sm[1] + ' = ' + twineValue(sm[2]) });
      }
    }
    const lines = p.lines.map((l) => twineMacros(l, section));
    parseBlock(lines, 0, { st, fmt: 'chat', beats: () => section.beats, newSection: () => {}, top: false });
    story.sections.push(section);
  }
  story.speakers = st.speakers;
  return story;
}

function twineValue(v) {
  return String(v).trim().replace(/\$(\w)/g, '$1');
}

/** Turns simple Harlowe/SugarCube macros into Novella, strips the rest. */
function twineMacros(line, section) {
  return line
    .replace(/<<set\s+\$?([\w.]+)\s+(to|=|\+=|-=)\s+([^>]+)>>|\(set:\s*\$?([\w.]+)\s+to\s+(?:it\s*\+\s*)?([^)]+)\)/gi, (all, a, op, v, b, v2) => {
      const name = a || b;
      const val = twineValue(v || v2);
      const o = op === '+=' || /it\s*\+/.test(all) ? '+=' : op === '-=' ? '-=' : '=';
      section.beats.push({ t: 'set', src: name + ' ' + o + ' ' + val });
      return '';
    })
    .replace(/<<[^>]*>>/g, '')
    .replace(/\((?:if|else-if|unless|else|print|display|link-goto|goto|go-to)[^)]*\)\[?/gi, '')
    .replace(/\$(\w+)/g, '[$1]')
    .replace(/''(.+?)''/g, '**$1**')
    .replace(/\/\/(.+?)\/\//g, '*$1*');
}

// ------------------------------------------------------------------ ink

export function parseInk(src) {
  const story = { title: '', sections: [], meta: {} };
  const st = newState();
  let section = { title: 'Start', beats: [] };
  story.sections.push(section);
  const lines = src.split('\n');
  let stack = [{ depth: 0, beats: section.beats }];
  const top = () => stack[stack.length - 1].beats;
  const out = (t) => {
    const ctx = { st, fmt: 'chat', beats: top, newSection: () => {}, top: false };
    parseBlock([t], 0, ctx);
  };
  for (let i = 0; i < lines.length; i++) {
    let t = lines[i].trim().replace(/\s*\/\/.*$/, '').replace(/\s*#\s*[\w:]+\s*$/, '');
    if (!t || /^(INCLUDE|EXTERNAL|CONST|LIST)\b/.test(t)) continue;
    let m;
    if ((m = /^={2,}\s*([\w.]+)(?:\s*\(.*\))?\s*=*\s*$/.exec(t)) || (m = /^=\s*([\w.]+)\s*$/.exec(t))) {
      section = { title: m[1], beats: [], passage: true };
      story.sections.push(section);
      stack = [{ depth: 0, beats: section.beats }];
      continue;
    }
    if ((m = /^VAR\s+([\w.]+)\s*=\s*(.+)$/.exec(t))) {
      story.sections[0].beats.unshift({ t: 'default', src: m[1] + ' = ' + m[2] });
      continue;
    }
    if ((m = /^~\s*([\w.]+)\s*(=|\+=|-=)\s*(.+)$/.exec(t))) {
      let expr = m[3];
      let op = m[2];
      const self = new RegExp('^' + m[1].replace(/\./g, '\\.') + '\\s*([+-])\\s*(.+)$').exec(expr);
      if (op === '=' && self) {
        op = self[1] + '=';
        expr = self[2];
      }
      top().push({ t: 'set', src: m[1] + ' ' + op + ' ' + expr });
      continue;
    }
    if ((m = /^([*+]+)\s*(.*)$/.exec(t))) {
      const depth = m[1].length;
      while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop();
      let choice = stack[stack.length - 1].choice;
      const parentBeats = top();
      if (!choice || stack[stack.length - 1].choiceDepth !== depth || parentBeats[parentBeats.length - 1] !== choice) {
        choice = { t: 'choice', prompt: '', options: [] };
        parentBeats.push(choice);
        stack[stack.length - 1].choice = choice;
        stack[stack.length - 1].choiceDepth = depth;
      }
      let body = m[2].replace(/^\(\w+\)\s*/, '').replace(/^\{[^}]*\}\s*/, '');
      let target = null;
      const dv = /\s*->\s*([\w.]+)\s*$/.exec(body);
      if (dv) {
        target = dv[1];
        body = body.slice(0, dv.index);
      }
      // "Hello [back] there": choice shows "Hello back", output shows "Hello there"
      const shown = body.replace(/\[([^\]]*)\]/, '$1').replace(/\s+/g, ' ').trim();
      const after = body.replace(/\[[^\]]*\]/, '').replace(/\s+/g, ' ').trim();
      const opt = { text: shown, target: target && !/^(END|DONE)$/.test(target) ? target : null, beats: [] };
      if (target && /^(END|DONE)$/.test(target)) opt.beats.push({ t: 'end' });
      choice.options.push(opt);
      stack.push({ depth, beats: opt.beats });
      if (after && !/^\[/.test(body.trim())) out(after);
      continue;
    }
    if ((m = /^(-+)(?!>)\s*(.*)$/.exec(t))) {
      // gather: back to the level of this many dashes
      const depth = m[1].length;
      while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop();
      t = m[2];
      if (!t) continue;
    }
    if ((m = /^->\s*([\w.]+)\s*$/.exec(t))) {
      top().push(/^(END|DONE)$/.test(m[1]) ? { t: 'end' } : { t: 'jump', target: m[1] });
      continue;
    }
    t = t.replace(/\{[^{}|:]*:([^{}|]*)(\|[^{}]*)?\}/g, '$1').replace(/\{([\w.]+)\}/g, '[$1]').replace(/<>/g, '');
    const dv = /^(.*?)\s*->\s*([\w.]+)\s*$/.exec(t);
    if (dv) {
      if (dv[1]) out(dv[1]);
      top().push(/^(END|DONE)$/.test(dv[2]) ? { t: 'end' } : { t: 'jump', target: dv[2] });
      continue;
    }
    out(t);
  }
  const first = story.sections[0];
  if (story.sections.length > 1 && first.beats.every((b) => b.t === 'default')) {
    story.sections[1].beats.unshift(...first.beats);
    story.sections.shift();
  }
  story.speakers = st.speakers;
  return story;
}

// ------------------------------------------------------------------ finishing

/** Gives sections label names, resolves jump targets and tidies speakers. */
function finishStory(story) {
  story.sections = story.sections.filter((s, k) => k === 0 || s.beats.length || s.passage);
  const taken = new Set();
  story.sections.forEach((s, k) => {
    let base = k === 0 ? 'start' : idFor(s.title).slice(0, 32) || 'part_' + (k + 1);
    if (/^\d/.test(base)) base = 'part_' + base;
    if (base === 'start' && k > 0) base = 'start_2';
    // "End" or "Choice" can't be label names: they are script words
    const KW = (globalThis.Novella && globalThis.Novella.Script && globalThis.Novella.Script.KEYWORDS) || ['end', 'label', 'jump', 'call', 'return', 'choice', 'menu', 'scene', 'show', 'hide', 'if', 'else', 'while', 'set', 'default'];
    if (k > 0 && (KW.includes ? KW.includes(base) : KW.has(base))) base += '_part';
    let name = base, n = 2;
    while (taken.has(name)) name = base + '_' + n++;
    taken.add(name);
    s.label = name;
  });
  const resolve = (target) => {
    if (!target) return null;
    const w = words(target).join(' ');
    const exact = story.sections.find((s) => words(s.title).join(' ') === w || s.label === idFor(target));
    if (exact) return exact.label;
    const part = story.sections.find((s) => words(s.title).join(' ').includes(w) || w.includes(words(s.title).join(' ')));
    return part ? part.label : null;
  };
  const walk = (beats) => {
    for (const b of beats) {
      if (b.t === 'jump') {
        b.label = resolve(b.target);
      } else if (b.t === 'choice') {
        for (const o of b.options) {
          if (o.target) o.label = resolve(o.target);
          walk(o.beats);
        }
      }
    }
  };
  for (const s of story.sections) walk(s.beats);
  // Display names: the most common way each name was written
  const speakers = new Map();
  for (const [key, rec] of story.speakers || []) {
    const best = Object.entries(rec.forms).sort((a, b) => b[1] - a[1])[0][0];
    speakers.set(key, { name: best, lines: rec.lines, order: rec.order });
  }
  story.speakers = speakers;
  const nameOf = (who) => {
    const r = speakers.get(String(who).toLowerCase());
    return r ? r.name : who;
  };
  const fix = (beats) => {
    for (const b of beats) {
      if (b.t === 'say') b.who = nameOf(b.who);
      if (b.t === 'choice') for (const o of b.options) fix(o.beats);
    }
  };
  for (const s of story.sections) fix(s.beats);
  if (!story.title && story.meta && story.meta.title) story.title = story.meta.title;
  return story;
}

/** Counts for the builder's summary. */
export function storyStats(story) {
  let lines = 0, choices = 0, places = 0, wordsN = 0;
  const walk = (beats) => {
    for (const b of beats) {
      if (b.t === 'say' || b.t === 'narrate') {
        lines++;
        wordsN += words(b.text).length;
      } else if (b.t === 'choice') {
        choices++;
        for (const o of b.options) walk(o.beats);
      } else if (b.t === 'place' && !b.break) places++;
    }
  };
  for (const s of story.sections) walk(s.beats);
  return { lines, choices, places, words: wordsN, sections: story.sections.length, characters: story.speakers ? story.speakers.size : 0, minutes: Math.max(1, Math.round(wordsN / 180)) };
}
