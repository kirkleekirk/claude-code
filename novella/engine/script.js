// Novella Script: parser, compiler and linter.
//
//   label start
//   scene park with fade
//   show eileen happy at left
//   Eileen: Hello, [player_name]!
//   choice "Where to?"
//     "The beach":
//       jump beach
//     "Home" -> home
//
// Scripts compile to a flat list of instructions ("program") that the runtime
// executes. Every instruction remembers its file and line for errors, saves
// and "play from here".
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;
  const E = NV.Expr;

  const KEYWORD_LIST = [
    'label', 'jump', 'call', 'return', 'end',
    'scene', 'show', 'hide', 'move', 'animate', 'camera', 'shake', 'flash', 'weather',
    'music', 'sound', 'voice', 'ambience', 'ambient', 'play', 'stop', 'video',
    'wait', 'pause', 'set', 'default', 'define', 'js', 'if', 'elif', 'else', 'while',
    'choice', 'menu', 'input', 'textbox', 'window', 'mode', 'nvl', 'adv', 'clear',
    'centered', 'extend', 'character', 'image', 'hotspots', 'hud', 'html', 'screen',
    'notify', 'unlock', 'with',
  ];
  const KEYWORDS = new Set(KEYWORD_LIST);
  const QUOTE_OPEN = /["“'‘]/;
  const CLOSE_FOR = { '"': /["“”]/, '“': /["“”]/, "'": /['‘’]/, '‘': /['‘’]/ };
  const LABEL_RE = /^[\p{L}_][\p{L}\p{N}_.-]*$/u;
  const IDENT_RE = /^[\p{L}_][\p{L}\p{N}_]*$/u;
  const SHOW_PROPS = new Set(['x', 'y', 'zoom', 'flip', 'alpha', 'rotate', 'behind', 'as', 'scale', 'blur', 'grayscale', 'sepia', 'brightness', 'contrast', 'saturate', 'hue', 'size', 'color', 'font', 'z']);
  const CAMERA_PROPS = new Set(['zoom', 'x', 'y', 'rotate', 'blur', 'grayscale', 'sepia', 'brightness', 'contrast', 'saturate', 'hue']);

  // ------------------------------------------------------------------ small readers

  /** Reads a quoted string starting at s[pos]. Returns {value, end} or null. */
  function readQuoted(s, pos) {
    const open = s[pos];
    const close = CLOSE_FOR[open];
    if (!close) return null;
    let v = '';
    for (let i = pos + 1; i < s.length; i++) {
      const c = s[i];
      if (c === '\\' && i + 1 < s.length && /["'“”‘’\\]/.test(s[i + 1])) {
        v += s[++i];
        continue;
      }
      if (close.test(c)) return { value: v, end: i + 1 };
      v += c;
    }
    return null;
  }

  /**
   * Splits command arguments: words, "quoted text" and key=value pairs.
   * Returns [{ v, q, k }] (k = key for key=value, q = was quoted).
   */
  function splitArgs(s) {
    const out = [];
    let i = 0;
    s = String(s || '');
    while (i < s.length) {
      while (i < s.length && /\s/.test(s[i])) i++;
      if (i >= s.length) break;
      if (QUOTE_OPEN.test(s[i])) {
        const q = readQuoted(s, i);
        if (q) {
          out.push({ v: q.value, q: true });
          i = q.end;
          continue;
        }
      }
      let j = i;
      while (j < s.length && !/\s/.test(s[j])) {
        if (s[j] === '=' && j > i && QUOTE_OPEN.test(s[j + 1] || '')) {
          const q = readQuoted(s, j + 1);
          if (q) {
            out.push({ k: s.slice(i, j).toLowerCase(), v: q.value, q: true });
            j = q.end;
            i = j;
            break;
          }
        }
        j++;
      }
      if (i === j) continue;
      const word = s.slice(i, j);
      const kv = /^([\p{L}_][\p{L}\p{N}_-]*)=(.*)$/u.exec(word);
      if (kv) out.push({ k: kv[1].toLowerCase(), v: kv[2] });
      else out.push({ v: word });
      i = j;
    }
    return out;
  }

  /**
   * "Eileen: text", "Eileen (happy): text", "[name]: text", "???: text".
   * Returns { speaker, attrs, text } or null.
   */
  function matchColonDialogue(t) {
    const m = /^(\[[^\]]+\][^:,;"“”{}()]{0,24}?|[^\s:,;!"“”{}()\[\]#$@][^:,;!"“”{}()]{0,40}?)\s*(?:\(([^()]*)\))?\s*:(?:\s+(.*)|\s*)$/u.exec(t);
    if (!m) return null;
    const speaker = m[1].trim();
    if (!speaker || speaker.split(/\s+/).length > 4) return null;
    if (/^\d+$/.test(speaker)) return null; // "10: ..." is not a name
    return { speaker, attrs: (m[2] || '').trim(), text: m[3] == null ? '' : m[3] };
  }

  const isCapitalized = (w) => /^\p{Lu}/u.test(w);
  const looksLikeSentence = (rest) => /[,.!?…]/.test(rest) || rest.trim().split(/\s+/).length > 5;

  // ------------------------------------------------------------------ parser

  /**
   * Parses one file into statements. ctx: { file (index), name, speakers: Set of
   * known character ids (for Ren'Py-style "e \"Hello\"" lines) }.
   */
  function parseFile(text, ctx) {
    const fileIdx = ctx.file || 0;
    const issues = [];
    const issue = (line, message, severity = 'error', extra) => issues.push(Object.assign({ line, file: fileIdx, severity, message }, extra || {}));

    // Lines with indentation (tabs count as 4 spaces).
    const L = String(text || '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((raw, k) => {
        const m = /^[ \t]*/.exec(raw)[0];
        let ind = 0;
        for (const c of m) ind += c === '\t' ? 4 : 1;
        return { n: k + 1, ind, t: raw.trim(), raw };
      });
    let i = 0;
    const skipBlank = () => {
      while (i < L.length && (!L[i].t || L[i].t.startsWith('#'))) i++;
      return i;
    };

    const at = (ln) => (stmt) => Object.assign(stmt, { line: ln.n });

    /** Statements on following lines indented deeper than parentInd. */
    function body(parentInd) {
      skipBlank();
      if (i >= L.length || L[i].ind <= parentInd) return null;
      const out = [];
      const blockInd = L[i].ind;
      while (skipBlank() < L.length && L[i].ind > parentInd) {
        if (L[i].ind < blockInd) {
          issue(L[i].n, 'This line is indented less than the lines above it — line up the spaces at the start', 'warning');
        }
        for (const s of statement()) out.push(s);
      }
      return attachWith(out);
    }

    /** Ren'Py puts "with dissolve" on its own line: give it to the scene/show above. */
    function attachWith(list) {
      const out = [];
      for (const s of list) {
        if (s.type !== 'withPrev') {
          out.push(s);
          continue;
        }
        let k = out.length - 1;
        while (k > 0 && /^(scene|show|hide)$/.test(out[k - 1].type) && !out[k - 1].trans && out[k].type !== 'scene') k--;
        const target = k >= 0 && /^(scene|show|hide)$/.test(out[k].type) && !out[k].trans ? out[k] : null;
        if (target) target.trans = s.trans;
      }
      return out;
    }

    function skipBlock(parentInd) {
      while (i < L.length && (!L[i].t || L[i].ind > parentInd)) i++;
    }

    /** Assignments in Ren'Py init blocks set starting values. */
    function asStart(st, atInit) {
      if (!atInit || st.type !== 'set' || st.aop !== '=') return st;
      return { type: 'default', path: st.path, expr: st.expr, src: st.src.replace(/^[^=]*=\s*/, ''), line: st.line };
    }

    /** Ren'Py python blocks: keep simple assignments, skip the rest. */
    function pythonBlock(ln, atInit) {
      const out = [];
      let skipped = 0;
      while (i < L.length && (!L[i].t || L[i].ind > ln.ind)) {
        const l = L[i++];
        const code = l.t;
        if (!code || code.startsWith('#') || /^(import|from)\s/.test(code)) continue;
        if (/^[\p{L}_][\p{L}\p{N}_.]*\s*(\*\*=|\+=|-=|\*=|\/=|%=|=(?!=))/u.test(code)) {
          try {
            const a = E.parseAssignment(code);
            out.push(asStart({ type: 'set', path: a.path, aop: a.op, expr: a.expr, src: code, line: l.n }, atInit));
            continue;
          } catch (e) {
            /* not a simple assignment */
          }
        }
        skipped++;
      }
      if (skipped) issue(ln.n, "Python code doesn't run in Novella: " + skipped + ' line' + (skipped > 1 ? 's were' : ' was') + ' skipped (simple assignments were kept)', 'info');
      return out;
    }

    /** Raw lines (for js/html blocks), keeping relative indentation. */
    function rawBlock(parentInd) {
      const lines = [];
      let minInd = Infinity;
      let j = i;
      while (j < L.length && (!L[j].t || L[j].ind > parentInd)) {
        if (L[j].t) minInd = Math.min(minInd, L[j].ind);
        j++;
      }
      while (j > i && !L[j - 1].t) j--; // trailing blanks belong to the outer block
      for (let k = i; k < j; k++) {
        const raw = L[k].raw;
        let cut = 0;
        let w = 0;
        while (cut < raw.length && w < minInd && (raw[cut] === ' ' || raw[cut] === '\t')) {
          w += raw[cut] === '\t' ? 4 : 1;
          cut++;
        }
        lines.push(L[k].t ? raw.slice(cut) : '');
      }
      i = j;
      return lines.join('\n');
    }

    function cond(src, n) {
      try {
        const ast = E.parse(src);
        return { ast, src };
      } catch (e) {
        issue(n, conditionMessage(src, e));
        return { ast: { t: 'lit', v: false }, src, bad: true };
      }
    }

    function expr(src, n, what) {
      try {
        return E.parse(src);
      } catch (e) {
        issue(n, (what ? what + ': ' : '') + e.message);
        return { t: 'lit', v: null };
      }
    }

    /** Ren'Py style: e "Hello"  /  e happy "Hello" (e must be a known character). */
    function renpySay(t, mk) {
      const rp = /^([\p{L}_][\p{L}\p{N}_]*)((?:\s+[\p{L}\p{N}_-]+)*)\s+(["“].*)$/u.exec(t);
      if (rp && ctx.speakers && ctx.speakers.has(rp[1].toLowerCase())) {
        const q = readQuoted(rp[3], 0);
        if (q && !rp[3].slice(q.end).trim()) return [mk({ type: 'say', speaker: rp[1], attrs: rp[2].trim(), text: q.value })];
      }
      return null;
    }

    function dialogue(t, ln, mk) {
      const d = matchColonDialogue(t);
      if (d) return [mk({ type: 'say', speaker: d.speaker, attrs: d.attrs, text: d.text })];
      return null;
    }

    /** "Name" area x y w h:  |  "Text" if cond -> label:  |  Text: */
    function optionLine(t) {
      let s = t;
      let hasColon = false;
      let jump = null;
      if (s.endsWith(':')) {
        hasColon = true;
        s = s.slice(0, -1).trimEnd();
      }
      const jm = /\s*->\s*([^\s]+)\s*$/.exec(s);
      if (jm) {
        jump = jm[1];
        s = s.slice(0, jm.index).trimEnd();
        if (s.endsWith(':')) {
          hasColon = true;
          s = s.slice(0, -1).trimEnd();
        }
      }
      let label;
      let rest = '';
      let quoted = false;
      if (QUOTE_OPEN.test(s[0] || '')) {
        const q = readQuoted(s, 0);
        if (q) {
          label = q.value;
          rest = s.slice(q.end).trim();
          quoted = true;
        }
      }
      if (!quoted) {
        const im = /^(.*?)\s+if\s+(.+)$/i.exec(s);
        if (im) {
          label = im[1].trim();
          rest = 'if ' + im[2];
        } else label = s.trim();
      }
      return { label, rest, hasColon, jump, quoted };
    }

    /** choice / hotspots blocks */
    function choiceStmt(args, ln, kind) {
      const n = ln.n;
      const stmt = { type: kind, line: n, prompt: null, promptSpeaker: null, options: [], timer: null, timeout: null, props: {}, flags: [] };
      const htoks = splitArgs(args.replace(/:\s*$/, ''));
      for (let k = 0; k < htoks.length; k++) {
        const tk = htoks[k];
        if (tk.k === 'timer' || tk.k === 'time') stmt.timer = U.parseDuration(tk.v, 0);
        else if (tk.k) stmt.props[tk.k] = tk.v;
        else if (tk.q) stmt.prompt = tk.v;
        else if (/^(timer|time)$/i.test(tk.v) && htoks[k + 1] && U.isDurationToken(htoks[k + 1].v)) stmt.timer = U.parseDuration(htoks[++k].v, 0);
        else stmt.flags.push(tk.v.toLowerCase());
      }
      if (stmt.timer != null && !(stmt.timer > 0)) {
        issue(n, 'The timer needs a number of seconds, like: choice timer=5', 'warning');
        stmt.timer = null;
      }
      skipBlank();
      if (i >= L.length || L[i].ind <= ln.ind) {
        issue(n, kind === 'choice' ? 'A choice needs options on indented lines below it' : 'Hotspots need areas on indented lines below them');
        return [stmt];
      }
      while (skipBlank() < L.length && L[i].ind > ln.ind) {
        const ol = L[i++];
        const o = optionLine(ol.t);
        const b = body(ol.ind);
        const isTimeout = !o.quoted && /^timeout$/i.test(o.label);
        if (isTimeout) {
          if (!stmt.timer) issue(ol.n, 'A timeout option needs a timer on the choice, like: choice timer=5', 'warning');
          stmt.timeout = { body: b || [], jump: o.jump, line: ol.n };
          continue;
        }
        const isOption = o.hasColon || o.jump || b;
        if (!isOption) {
          if (!stmt.options.length && !stmt.prompt) {
            const said = dialogue(ol.t, ol, (s) => s) || renpySay(ol.t, (s) => s);
            if (said) {
              stmt.prompt = said[0].text;
              stmt.promptSpeaker = said[0].speaker;
            } else stmt.prompt = o.quoted ? o.label : ol.t;
            continue;
          }
          issue(ol.n, 'This option needs indented lines below it, a ":" at the end, or "-> label"', 'warning');
        }
        const opt = { text: o.label, cond: null, jump: o.jump, body: b || [], line: ol.n };
        if (kind === 'hotspots') {
          const spec = hotspotSpec(o, ol.n);
          if (!spec) continue;
          Object.assign(opt, spec);
        } else if (o.rest) {
          const cm = /^if\s+(.+)$/i.exec(o.rest);
          if (cm) opt.cond = cond(cm[1], ol.n);
          else issue(ol.n, 'Not sure what "' + o.rest + '" means. Conditions look like: "Buy it" if money >= 10', 'warning');
        }
        if (!opt.text && kind === 'choice') issue(ol.n, 'This option has no text', 'warning');
        stmt.options.push(opt);
      }
      if (!stmt.options.length) issue(n, kind === 'choice' ? 'This choice has no options' : 'These hotspots have no areas');
      return [stmt];
    }

    /** "Door" area 10% 20% 15% 40%  |  "Eileen" on eileen  |  "Key" image key at 70% 80% */
    function hotspotSpec(o, n) {
      let src = o.rest;
      let text = o.label;
      if (!o.quoted) {
        const km = /^(.*?)\s+(area|rect|on|image)\s+(.*)$/i.exec(o.label + (o.rest ? ' ' + o.rest : ''));
        if (!km) {
          issue(n, 'Example hotspot: "Door" area 10% 20% 15% 40%   (x y width height)');
          return null;
        }
        text = km[1];
        src = km[2] + ' ' + km[3];
      }
      let condSrc = null;
      const ci = /\s+if\s+(.+)$/i.exec(' ' + src);
      if (ci) {
        condSrc = ci[1];
        src = (' ' + src).slice(0, ci.index).trim();
      }
      const toks = splitArgs(src);
      const spec = { text, cond: condSrc ? cond(condSrc, n) : null, props: {} };
      const kw = toks.length ? String(toks[0].v).toLowerCase() : '';
      if (kw === 'area' || kw === 'rect') {
        const nums = toks.slice(1, 5).map((t) => t.v);
        if (nums.length < 4 || nums.some((v) => !/^-?\d*\.?\d+(%|px)?$/.test(v))) {
          issue(n, 'An area needs 4 numbers: x y width height, like: area 10% 20% 15% 40%');
          return null;
        }
        spec.area = nums;
        for (const t of toks.slice(5)) if (t.k) spec.props[t.k] = t.v;
      } else if (kw === 'on') {
        if (!toks[1]) {
          issue(n, 'Example: "Eileen" on eileen');
          return null;
        }
        spec.on = U.normName(toks[1].v);
      } else if (kw === 'image') {
        const words = [];
        for (let k = 1; k < toks.length; k++) {
          if (toks[k].k) spec.props[toks[k].k] = toks[k].v;
          else if (toks[k].v.toLowerCase() === 'at' && toks[k + 1] && toks[k + 2] && !toks[k + 2].k) {
            spec.pos = [toks[k + 1].v, toks[k + 2].v];
            k += 2;
          } else if (toks[k].v.toLowerCase() === 'at' && toks[k + 1]) {
            spec.pos = [toks[++k].v, null];
          } else words.push(toks[k].v);
        }
        spec.image = U.normName(words.join(' '));
        if (!spec.image) {
          issue(n, 'Example: "Key" image key at 70% 80%');
          return null;
        }
      } else {
        issue(n, 'Example hotspot: "Door" area 10% 20% 15% 40%   or   "Eileen" on eileen');
        return null;
      }
      return spec;
    }

    /** Splits "with dissolve 2s" off the end of visual commands. */
    function takeTransition(toks, n) {
      const k = toks.findIndex((t) => !t.k && !t.q && t.v.toLowerCase() === 'with');
      if (k < 0) return { toks, trans: null };
      const after = toks.slice(k + 1);
      const rest = toks.slice(0, k);
      if (!after.length || after[0].k) {
        issue(n, 'Add a transition after "with", like: with dissolve');
        return { toks: rest.concat(after), trans: null };
      }
      const trans = { name: after[0].v.toLowerCase(), time: null };
      let m = 1;
      if (after[1] && !after[1].k && U.isDurationToken(after[1].v)) {
        trans.time = U.parseDuration(after[1].v);
        m = 2;
      }
      for (const t of after.slice(m)) {
        if (t.k === 'time' || t.k === 'duration') trans.time = U.parseDuration(t.v, null);
        else if (t.k) rest.push(t);
        else issue(n, 'Not sure what "' + t.v + '" means after the transition', 'warning');
      }
      return { toks: rest, trans };
    }

    /** "at left", "at 30%", "at 30% 80%" -> {x, y}; returns remaining toks. */
    function takePosition(toks) {
      const pos = {};
      const rest = [];
      for (let k = 0; k < toks.length; k++) {
        const t = toks[k];
        if (!t.k && !t.q && t.v.toLowerCase() === 'at' && toks[k + 1] && !toks[k + 1].k) {
          pos.x = toks[++k].v;
          if (toks[k + 1] && !toks[k + 1].k && /^-?\d*\.?\d+(%|px)?$/.test(toks[k + 1].v)) pos.y = toks[++k].v;
        } else rest.push(t);
      }
      return { pos, toks: rest };
    }

    function propsOf(toks, allowed, n, what) {
      const props = {};
      const words = [];
      for (const t of toks) {
        if (t.k) {
          if (allowed && !allowed.has(t.k)) issue(n, 'Unknown option "' + t.k + '=" for ' + what, 'warning', { suggest: U.suggest(t.k, [...allowed]) });
          props[t.k] = t.v;
        } else words.push(t);
      }
      return { props, words };
    }

    function audioStmt(channel, args, ln) {
      const toks = splitArgs(args);
      const { props, words } = propsOf(toks, null, ln.n);
      const flags = [];
      const nameWords = [];
      for (const w of words) {
        const lw = w.v.toLowerCase();
        if (!w.q && ['loop', 'noloop', 'once'].includes(lw)) flags.push(lw);
        else if (!w.q && /^fade(in|out)?$/.test(lw)) continue; // Ren'Py: play music "x.ogg" fadein 1.0
        else if (!w.q && U.isDurationToken(w.v) && nameWords.length) props.fade = w.v;
        else nameWords.push(w.q ? w.v.replace(/^.*[\\/]/, '') : w.v);
      }
      const name = U.normName(nameWords.join(' '));
      if (!name) {
        issue(ln.n, 'Which ' + channel + '? Example: ' + channel + ' ' + (channel === 'music' ? 'main_theme' : 'door_knock'));
        return [];
      }
      if (name === 'stop' || name === 'off' || name === 'none') return [{ type: 'stop', channel, props, line: ln.n }];
      return [{ type: 'audio', channel, name, props, flags, line: ln.n }];
    }

    function keyword(word, args, ln) {
      const n = ln.n;
      const mk = at(ln);
      const toks = () => splitArgs(args);
      switch (word) {
        case 'label': {
          const name = args.replace(/:\s*$/, '').trim();
          if (!name) {
            issue(n, 'Give the label a name, like: label chapter_two');
            return [];
          }
          if (!LABEL_RE.test(name)) issue(n, 'Label names can use letters, numbers and _ (no spaces): ' + name.replace(/\s+/g, '_'), 'error', { fix: { from: name, to: name.replace(/\s+/g, '_') } });
          const out = [mk({ type: 'label', name })];
          const b = body(ln.ind);
          if (b) out.push(...b);
          return out;
        }
        case 'jump':
        case 'call': {
          const name = args.trim();
          if (!name) {
            issue(n, 'Which label? Example: ' + word + ' chapter_two');
            return [];
          }
          return [mk({ type: word, label: name })];
        }
        case 'return':
          return [mk({ type: 'return' })];
        case 'end': {
          const t = toks();
          return [mk({ type: 'end', text: t.length ? t.map((x) => x.v).join(' ') : null })];
        }
        case 'scene': {
          let { toks: tk, trans } = takeTransition(toks(), n);
          const { props, words } = propsOf(tk, null, n);
          const w = words.map((x) => x.v);
          let bg;
          if (!w.length) bg = { kind: 'color', color: '#000000' };
          else if (w[0].toLowerCase() === 'gradient') {
            const colors = w.slice(1).filter((c) => U.isColor(c));
            const angle = w.slice(1).find((c) => /^-?\d+(deg)?$/.test(c));
            if (colors.length < 2) issue(n, 'A gradient needs two colors, like: scene gradient #1d1b4b #e07a9b', 'warning');
            bg = { kind: 'gradient', colors: colors.length ? colors : ['#000', '#333'], angle: angle ? parseFloat(angle) : 180 };
          } else if (w.length === 1 && (U.isColor(w[0]) || w[0].toLowerCase() === 'none')) bg = { kind: 'color', color: w[0].toLowerCase() === 'none' ? '#000000' : w[0] };
          else bg = { kind: 'image', name: U.normName(w.join(' ')) };
          return [mk({ type: 'scene', bg, props, trans })];
        }
        case 'show': {
          let { toks: tk, trans } = takeTransition(toks(), n);
          const p = takePosition(tk);
          const { props, words } = propsOf(p.toks, SHOW_PROPS, n, 'show');
          if (p.pos.x != null) props.x = p.pos.x;
          if (p.pos.y != null) props.y = p.pos.y;
          const flagWords = [];
          const nameWords = [];
          for (const wd of words) {
            if (!wd.q && wd.v.toLowerCase() === 'flip') flagWords.push('flip');
            else nameWords.push(wd);
          }
          if (flagWords.length) props.flip = true;
          if (nameWords.length && !nameWords[0].q && nameWords[0].v.toLowerCase() === 'text') {
            const textTok = nameWords.slice(1).find((x) => x.q) || nameWords[1];
            if (!textTok) {
              issue(n, 'Example: show text "Hello" at center');
              return [];
            }
            return [mk({ type: 'show', kind: 'text', tag: U.normName(props.as || 'text'), text: textTok.v, props, trans })];
          }
          const name = U.normName(nameWords.map((x) => x.v).join(' '));
          if (!name) {
            issue(n, 'What should be shown? Example: show eileen happy at left');
            return [];
          }
          const parts = name.split(' ');
          return [mk({ type: 'show', kind: 'image', name, tag: U.normName(props.as || parts[0]), attrs: parts.slice(1).join(' '), props, trans })];
        }
        case 'hide': {
          let { toks: tk, trans } = takeTransition(toks(), n);
          const name = U.normName(tk.filter((x) => !x.k).map((x) => x.v).join(' '));
          if (!name) {
            issue(n, 'Who should be hidden? Example: hide eileen   (or: hide all)');
            return [];
          }
          return [mk({ type: 'hide', tag: name === 'all' || name === 'everyone' ? '*' : name.split(' ')[0], trans })];
        }
        case 'move':
        case 'animate': {
          const tk = toks();
          if (!tk.length || tk[0].k) {
            issue(n, 'Example: move eileen to right 1s');
            return [];
          }
          const tag = U.normName(tk[0].v);
          const props = {};
          const spec = { type: 'move', tag, props, time: null, easing: null, loop: false, wait: false };
          for (let k = 1; k < tk.length; k++) {
            const t = tk[k];
            const lw = String(t.v).toLowerCase();
            if (t.k) {
              if (t.k === 'time' || t.k === 'duration') spec.time = U.parseDuration(t.v, null);
              else if (t.k === 'easing' || t.k === 'ease') spec.easing = lw;
              else {
                if (!SHOW_PROPS.has(t.k)) issue(n, 'Unknown option "' + t.k + '=" for move', 'warning', { suggest: U.suggest(t.k, [...SHOW_PROPS]) });
                props[t.k] = t.v;
              }
            } else if ((lw === 'to' || lw === 'at') && tk[k + 1] && !tk[k + 1].k) {
              props.x = tk[++k].v;
              if (tk[k + 1] && !tk[k + 1].k && /^-?\d*\.?\d+%$/.test(tk[k + 1].v)) props.y = tk[++k].v;
            } else if (U.isDurationToken(t.v)) spec.time = U.parseDuration(t.v);
            else if (NV.EASINGS[lw]) spec.easing = lw;
            else if (lw === 'loop' || lw === 'repeat') spec.loop = true;
            else if (lw === 'wait') spec.wait = true;
            else if (lw === 'flip' || lw === 'unflip') props.flip = lw === 'flip';
            else if (NV.POSITIONS[lw] != null) props.x = lw;
            else issue(n, 'Not sure what "' + t.v + '" means here. Example: move eileen to right 1s easeout', 'warning', { suggest: U.suggest(lw, Object.keys(NV.EASINGS).concat(['loop', 'wait', 'to'])) });
          }
          if (!Object.keys(props).length) issue(n, 'Where should ' + tag + ' move? Example: move ' + tag + ' to right 1s', 'warning');
          return [mk(spec)];
        }
        case 'camera': {
          const tk = toks();
          const spec = { type: 'camera', props: {}, time: null, easing: null, reset: false, wait: false };
          for (const t of tk) {
            const lw = String(t.v).toLowerCase();
            if (t.k) {
              if (t.k === 'time' || t.k === 'duration') spec.time = U.parseDuration(t.v, null);
              else if (t.k === 'easing') spec.easing = lw;
              else {
                if (!CAMERA_PROPS.has(t.k)) issue(n, 'Unknown camera option "' + t.k + '="', 'warning', { suggest: U.suggest(t.k, [...CAMERA_PROPS]) });
                spec.props[t.k] = t.v;
              }
            } else if (lw === 'reset' || lw === 'normal') spec.reset = true;
            else if (lw === 'wait') spec.wait = true;
            else if (U.isDurationToken(t.v)) spec.time = U.parseDuration(t.v);
            else if (NV.EASINGS[lw]) spec.easing = lw;
            else issue(n, 'Not sure what "' + t.v + '" means. Example: camera zoom=1.3 x=10% 2s', 'warning');
          }
          return [mk(spec)];
        }
        case 'shake': {
          const spec = { type: 'shake', tag: null, strength: 'normal', time: null };
          for (const t of toks()) {
            const lw = String(t.v).toLowerCase();
            if (t.k === 'time') spec.time = U.parseDuration(t.v, null);
            else if (['weak', 'light', 'small', 'normal', 'medium', 'strong', 'heavy', 'big'].includes(lw)) spec.strength = lw;
            else if (U.isDurationToken(t.v)) spec.time = U.parseDuration(t.v);
            else if (!t.k) spec.tag = U.normName(t.v);
          }
          return [mk(spec)];
        }
        case 'flash': {
          const spec = { type: 'flash', color: '#ffffff', time: null };
          for (const t of toks()) {
            if (t.k === 'time') spec.time = U.parseDuration(t.v, null);
            else if (t.k === 'color') spec.color = t.v;
            else if (U.isDurationToken(t.v)) spec.time = U.parseDuration(t.v);
            else if (U.isColor(t.v)) spec.color = t.v;
            else issue(n, 'Not sure what "' + t.v + '" means. Example: flash white 0.4s', 'warning');
          }
          return [mk(spec)];
        }
        case 'weather': {
          const tk = toks().filter((t) => !t.k);
          const kind = tk[0] ? tk[0].v.toLowerCase() : '';
          if (!kind) {
            issue(n, 'Which weather? rain, snow, petals, leaves, fireflies, stars, or none');
            return [];
          }
          const off = ['none', 'off', 'stop', 'clear'].includes(kind);
          if (!off && !NV.WEATHER.includes(kind)) issue(n, 'Unknown weather "' + kind + '". Try: ' + NV.WEATHER.join(', '), 'warning', { suggest: U.suggest(kind, NV.WEATHER) });
          const intensity = tk[1] ? tk[1].v.toLowerCase() : 'normal';
          return [mk({ type: 'weather', kind: off ? 'none' : kind, intensity })];
        }
        case 'music':
        case 'sound':
        case 'voice':
        case 'ambience':
        case 'ambient':
          return audioStmt(word === 'ambient' ? 'ambience' : word, args, ln);
        case 'play': {
          const m = /^(music|sound|sfx|voice|ambience|ambient|audio)\s+(.*)$/i.exec(args.trim());
          if (!m) return audioStmt('sound', args, ln);
          const ch = m[1].toLowerCase();
          return audioStmt(ch === 'sfx' || ch === 'audio' ? 'sound' : ch === 'ambient' ? 'ambience' : ch, m[2], ln);
        }
        case 'stop': {
          const tk = toks();
          const { props, words } = propsOf(tk, null, n);
          let channel = words[0] ? words[0].v.toLowerCase() : 'all';
          if (channel === 'sfx') channel = 'sound';
          if (channel === 'ambient') channel = 'ambience';
          const fade = words.slice(1).find((w) => U.isDurationToken(w.v));
          if (fade) props.fade = fade.v;
          if (!['music', 'sound', 'voice', 'ambience', 'all', 'video'].includes(channel)) issue(n, 'Stop what? music, sound, voice, ambience or all', 'warning');
          return [mk({ type: 'stop', channel, props })];
        }
        case 'video': {
          const tk = toks();
          const flags = [];
          const nameWords = [];
          const props = {};
          for (const t of tk) {
            const lw = String(t.v).toLowerCase();
            if (t.k) props[t.k] = t.v;
            else if (!t.q && ['noskip', 'loop', 'skippable'].includes(lw)) flags.push(lw);
            else nameWords.push(t.v);
          }
          const name = U.normName(nameWords.join(' '));
          if (!name) {
            issue(n, 'Which video? Example: video opening');
            return [];
          }
          return [mk({ type: 'video', name, flags, props })];
        }
        case 'wait':
        case 'pause': {
          const a = args.trim();
          if (!a) return [mk({ type: 'wait', time: null })];
          const t = U.parseDuration(a, null);
          if (t == null) issue(n, 'Wait needs a number of seconds, like: wait 1.5', 'warning');
          return [mk({ type: 'wait', time: t })];
        }
        case 'set': {
          try {
            const a = E.parseAssignment(args);
            return [mk({ type: 'set', path: a.path, aop: a.op, expr: a.expr, src: args.trim() })];
          } catch (e) {
            issue(n, e.message);
            return [];
          }
        }
        case 'default': {
          const m = /^([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*(.+)$/u.exec(args.trim());
          if (!m) {
            issue(n, 'Example: default money = 10');
            return [];
          }
          return [mk({ type: 'default', path: m[1].split('.'), expr: expr(m[2], n, 'Starting value'), src: m[2] })];
        }
        case 'define': {
          // Ren'Py style: define e = Character("Eileen", color="#c8ffc8")
          const m = /^([\p{L}_][\p{L}\p{N}_]*)\s*=\s*Character\s*\((.*)\)\s*$/iu.exec(args.trim());
          if (m) {
            const inner = splitArgs(m[2].replace(/,/g, ' '));
            const c = { id: m[1], name: m[1] };
            for (const t of inner) {
              if (t.k) c[t.k === 'who_color' ? 'color' : t.k] = t.v;
              else if (t.q && c.name === m[1]) c.name = t.v;
            }
            return [mk({ type: 'character', def: c })];
          }
          const d = /^([\p{L}_][\p{L}\p{N}_.]*)\s*=\s*(.+)$/u.exec(args.trim());
          if (d) return [mk({ type: 'default', path: d[1].split('.'), expr: expr(d[2], n, 'Value'), src: d[2] })];
          issue(n, 'Example: define e = Character("Eileen", color="#c8ffc8")');
          return [];
        }
        case 'js': {
          const code = args.replace(/^:\s*/, '');
          if (code.trim()) return [mk({ type: 'js', code })];
          const b = rawBlock(ln.ind);
          if (!b.trim()) issue(n, 'Put the code on indented lines below "js:"', 'warning');
          return [mk({ type: 'js', code: b })];
        }
        case 'if':
        case 'elif': {
          if (word === 'elif') {
            issue(n, '"elif" needs an "if" above it');
            body(ln.ind);
            return [];
          }
          const stmt = { type: 'if', line: n, branches: [], otherwise: null };
          const headSrc = args.replace(/:\s*$/, '').trim();
          if (!args.trim().endsWith(':')) issue(n, 'Add a ":" at the end of the if line', 'warning');
          if (!headSrc) issue(n, 'What should be checked? Example: if money >= 10:');
          stmt.branches.push({ cond: cond(headSrc || 'false', n), body: body(ln.ind) || [], line: n });
          if (!stmt.branches[0].body.length) issue(n, 'Put the lines that should run on indented lines below the if', 'warning');
          for (;;) {
            skipBlank();
            if (i >= L.length || L[i].ind !== ln.ind) break;
            const nx = L[i];
            const em = /^(?:elif|else\s+if)\b\s*(.*)$/i.exec(nx.t);
            if (em) {
              i++;
              const src = em[1].replace(/:\s*$/, '').trim();
              stmt.branches.push({ cond: cond(src || 'false', nx.n), body: body(nx.ind) || [], line: nx.n });
              continue;
            }
            if (/^else\s*:?\s*$/i.test(nx.t)) {
              i++;
              stmt.otherwise = body(nx.ind) || [];
              stmt.elseLine = nx.n;
            }
            break;
          }
          return [stmt];
        }
        case 'else':
          issue(n, '"else" needs an "if" above it at the same indentation');
          body(ln.ind);
          return [];
        case 'while': {
          const src = args.replace(/:\s*$/, '').trim();
          const b = body(ln.ind) || [];
          if (!b.length) issue(n, 'Put the lines to repeat on indented lines below the while', 'warning');
          return [mk({ type: 'while', cond: cond(src || 'false', n), body: b })];
        }
        case 'choice':
        case 'menu':
          return choiceStmt(args, ln, 'choice');
        case 'hotspots':
          return choiceStmt(args, ln, 'hotspots');
        case 'input': {
          const tk = toks();
          if (!tk.length || tk[0].q || tk[0].k || !IDENT_RE.test(tk[0].v)) {
            issue(n, 'Example: input player_name "What is your name?" default="Alex"');
            return [];
          }
          const spec = { type: 'input', variable: tk[0].v, prompt: '', props: {} };
          for (const t of tk.slice(1)) {
            if (t.k) spec.props[t.k] = t.v;
            else if (t.q && !spec.prompt) spec.prompt = t.v;
            else spec.prompt = (spec.prompt ? spec.prompt + ' ' : '') + t.v;
          }
          return [mk(spec)];
        }
        case 'textbox':
        case 'window': {
          const m = args.trim().toLowerCase() || 'show';
          if (!['show', 'hide', 'auto'].includes(m)) issue(n, 'Use: textbox show, textbox hide or textbox auto', 'warning');
          return [mk({ type: 'textbox', mode: m })];
        }
        case 'mode': {
          const m = args.trim().toLowerCase();
          if (m !== 'nvl' && m !== 'adv') issue(n, 'Use: mode nvl (book pages) or mode adv (text box)', 'warning');
          return [mk({ type: 'mode', mode: m === 'nvl' ? 'nvl' : 'adv' })];
        }
        case 'nvl': {
          const m = args.trim().toLowerCase();
          if (m === 'clear') return [mk({ type: 'clear' })];
          if (m === 'off' || m === 'hide') return [mk({ type: 'mode', mode: 'adv' })];
          return [mk({ type: 'mode', mode: 'nvl' })];
        }
        case 'adv':
          return [mk({ type: 'mode', mode: 'adv' })];
        case 'clear':
          return [mk({ type: 'clear' })];
        case 'centered':
        case 'extend': {
          let t = args.replace(/^:\s?/, '');
          const q = QUOTE_OPEN.test(t[0] || '') ? readQuoted(t, 0) : null;
          if (q && !t.slice(q.end).trim()) t = q.value;
          return [mk({ type: word, text: t })];
        }
        case 'character': {
          const tk = splitArgs(args.replace(/^([^\s=]+)\s*=\s*/, '$1 '));
          if (!tk.length || tk[0].k || tk[0].q) {
            issue(n, 'Example: character eileen "Eileen" color=#f8a');
            return [];
          }
          const c = { id: tk[0].v, name: tk[0].v };
          for (const t of tk.slice(1)) {
            if (t.k) c[t.k === 'textcolor' ? 'textColor' : t.k] = t.v;
            else if (t.q || c.name === tk[0].v) c.name = t.v;
          }
          if (c.blip && !NV.BLIPS.includes(String(c.blip).toLowerCase()) && !['none', 'off'].includes(String(c.blip).toLowerCase())) {
            issue(n, 'Unknown blip "' + c.blip + '". Try: ' + NV.BLIPS.join(', '), 'warning');
          }
          return [mk({ type: 'character', def: c })];
        }
        case 'image': {
          const m = /^(.+?)\s*=\s*(.+)$/.exec(args.trim());
          if (!m) {
            issue(n, 'Example: image eileen happy = eileen_smile_v2');
            return [];
          }
          const val = m[2].trim().replace(/^["“'‘]|["”'’]$/g, '');
          return [mk({ type: 'image', name: U.normName(m[1]), target: U.normName(val) })];
        }
        case 'hud': {
          const a = args.trim();
          const rm = /^(remove|hide)\s+(.+)$/i.exec(a);
          if (rm) {
            const q = splitArgs(rm[2]);
            return [mk({ type: 'hudRemove', text: q.length ? q[0].v : rm[2] })];
          }
          if (/^(clear|none|off)$/i.test(a)) return [mk({ type: 'hudClear' })];
          let s = a;
          let target = null;
          const jm = /\s*->\s*([^\s]+)\s*$/.exec(s);
          if (jm) {
            target = jm[1];
            s = s.slice(0, jm.index);
          }
          const tk = splitArgs(s);
          const spec = { type: 'hud', text: '', corner: 'topright', icon: null, target, props: {} };
          for (let k = 0; k < tk.length; k++) {
            const t = tk[k];
            if (t.k === 'icon') spec.icon = U.normName(t.v);
            else if (t.k) spec.props[t.k] = t.v;
            else if (!t.q && t.v.toLowerCase() === 'at' && tk[k + 1]) spec.corner = tk[++k].v.toLowerCase();
            else if (t.q && !spec.text) spec.text = t.v;
            else spec.text = (spec.text ? spec.text + ' ' : '') + t.v;
          }
          if (!target) issue(n, 'A HUD button needs a label to run, like: hud "Map" -> show_map');
          if (!NV.CORNERS.includes(spec.corner)) issue(n, 'Unknown corner "' + spec.corner + '". Try: ' + NV.CORNERS.join(', '), 'warning', { suggest: U.suggest(spec.corner, NV.CORNERS) });
          return [mk(spec)];
        }
        case 'html':
        case 'screen': {
          const a = args.replace(/:\s*$/, '').trim();
          const markup = rawBlock(ln.ind);
          if (a && !markup.trim()) return [mk({ type: 'html', asset: U.normName(a), markup: null })];
          if (!markup.trim()) {
            issue(n, 'Put the HTML on indented lines below "html", or name an HTML file from Assets', 'warning');
            return [];
          }
          return [mk({ type: 'html', asset: a ? U.normName(a) : null, markup })];
        }
        case 'notify': {
          const tk = splitArgs(args);
          const q = tk.find((x) => x.q);
          return [mk({ type: 'notify', text: q ? q.v : args.trim() })];
        }
        case 'unlock': {
          const tk = splitArgs(args);
          const q = tk.find((x) => x.q);
          const name = q ? q.v : U.normName(args);
          if (!name) {
            issue(n, 'Example: unlock "Found the secret room"   or   unlock cg_beach');
            return [];
          }
          return [mk({ type: 'unlock', name, quoted: !!q })];
        }
        case 'with': {
          // Ren'Py-style standalone transition (Novella puts "with" on the same line).
          const r = takeTransition(splitArgs('with ' + args), n);
          return r.trans && r.trans.name !== 'none' ? [{ type: 'withPrev', trans: r.trans, line: n }] : [];
        }
      }
      issue(n, 'Unknown command "' + word + '"');
      return [];
    }

    function statement() {
      const ln = L[i++];
      const t = ln.t;
      const mk = at(ln);

      if (t.startsWith('$')) {
        // Ren'Py style "$ x = 1": simple assignments become "set" (checked by the
        // linter); anything else runs as JavaScript.
        const code = t.slice(1).trim();
        const rpause = /^renpy\.pause\(\s*([\d.]*)\s*(?:,[^)]*)?\)$/.exec(code);
        if (rpause) return [mk({ type: 'wait', time: rpause[1] ? parseFloat(rpause[1]) : null })];
        if (/^renpy\./.test(code)) {
          issue(ln.n, "Ren'Py functions don't exist in Novella — this line was skipped", 'info');
          return [];
        }
        if (/^[\p{L}_][\p{L}\p{N}_.]*\s*(\*\*=|\+=|-=|\*=|\/=|%=|=(?!=))/u.test(code)) {
          try {
            const a = E.parseAssignment(code);
            return [mk({ type: 'set', path: a.path, aop: a.op, expr: a.expr, src: code })];
          } catch (e) {
            /* not a simple assignment: run it as JavaScript */
          }
        }
        return [mk({ type: 'js', code })];
      }

      // Ren'Py-only blocks: init/python/transform/style/screen definitions.
      const rb = /^(init\b[^:]*|python\b[^:]*|transform\s[^:]*|style\s[^:]*|screen\s+[\p{L}_][\p{L}\p{N}_]*\s*\([^)]*\)|layeredimage\s[^:]*|image\s[^=:]+)\s*:\s*$/u.exec(t);
      if (rb) {
        const head = rb[1].trim().toLowerCase();
        if (/^init(\s+-?\d+)?$/.test(head)) return (body(ln.ind) || []).map((st) => asStart(st, true));
        if (/^(init(\s+-?\d+)?\s+)?python\b/.test(head)) return pythonBlock(ln, head.startsWith('init'));
        skipBlock(ln.ind);
        issue(ln.n, 'Ren\'Py "' + head.split(/\s/)[0] + '" blocks are not used by Novella — skipped', 'info');
        return [];
      }
      if (t === 'pass') return [];

      // "@command args": a keyword or a plugin command.
      if (t.startsWith('@')) {
        const m = /^@([\p{L}_][\p{L}\p{N}_-]*)\s*(.*)$/u.exec(t);
        if (!m) {
          issue(ln.n, 'A plugin command looks like: @confetti amount=200');
          return [];
        }
        const w = m[1].toLowerCase();
        if (KEYWORDS.has(w)) return keyword(w, m[2], ln);
        return [mk({ type: 'cmd', name: w, args: m[2], toks: splitArgs(m[2]) })];
      }

      // Quoted text: narration, or Ren'Py "Name" "text".
      if (QUOTE_OPEN.test(t[0])) {
        const q = readQuoted(t, 0);
        if (q) {
          const rest = t.slice(q.end).trim();
          if (!rest) return [mk({ type: 'say', speaker: null, attrs: '', text: q.value })];
          const q2 = QUOTE_OPEN.test(rest[0]) ? readQuoted(rest, 0) : null;
          if (q2 && !rest.slice(q2.end).trim()) return [mk({ type: 'say', speaker: q.value, attrs: '', text: q2.value })];
        }
      }

      const wm = /^([\p{L}_][\p{L}\p{N}_]*)(.*)$/u.exec(t);
      if (wm) {
        const w = wm[1].toLowerCase();
        const rest = wm[2];
        if (KEYWORDS.has(w) && (rest === '' || /^[\s:]/.test(rest))) {
          // "Wait, what was that?" is narration, not the wait command.
          const isNarration = isCapitalized(wm[1]) && rest && !/^\s*:/.test(rest) && looksLikeSentence(rest) && !['if', 'elif', 'while', 'else'].includes(w);
          if (!isNarration) {
            if (w === 'else' && /^\s*if\b/i.test(rest)) return keyword('elif', rest.replace(/^\s*if/i, ''), ln);
            return keyword(w, rest.replace(/^\s/, ''), ln);
          }
        }
      }

      const d = dialogue(t, ln, mk);
      if (d) return d;

      const rs = renpySay(t, mk);
      if (rs) return rs;

      return [mk({ type: 'say', speaker: null, attrs: '', text: t })];
    }

    const stmts = [];
    while (skipBlank() < L.length) {
      const startInd = L[i].ind;
      if (startInd > 0 && !stmts.length && i === 0) {
        // Indented first line is fine.
      }
      for (const s of statement()) stmts.push(s);
    }
    return { stmts: attachWith(stmts), issues, lines: L.length };
  }

  function conditionMessage(src, e) {
    const s = String(src);
    if (/^\s*$/.test(s)) return 'The condition is empty';
    return 'This condition has a problem: ' + e.message;
  }

  // ------------------------------------------------------------------ compiler

  function knownSpeakers(files, characters) {
    const set = new Set();
    for (const c of characters || []) {
      if (c.id) set.add(String(c.id).toLowerCase());
    }
    for (const f of files) {
      const re = /^\s*(?:character|define)\s+([\p{L}_][\p{L}\p{N}_]*)/gimu;
      let m;
      while ((m = re.exec(f.text || ''))) set.add(m[1].toLowerCase());
    }
    return set;
  }

  /**
   * files: [{ name, text }], opts: { characters }
   * Returns program: { code, labels, files, defaults, characters, aliases, issues, start, hash }
   */
  function compile(files, opts = {}) {
    const program = { code: [], labels: Object.create(null), labelLines: Object.create(null), files: [], defaults: [], characters: [], aliases: Object.create(null), issues: [], start: 0, hash: '' };
    const code = program.code;
    const speakers = knownSpeakers(files, opts.characters);
    let hashSrc = '';

    files.forEach((f, fi) => {
      const parsed = parseFile(f.text || '', { file: fi, name: f.name, speakers });
      program.issues.push(...parsed.issues);
      const start = code.length;
      const emit = (ins, stmt) => {
        ins.f = fi;
        ins.line = stmt.line;
        code.push(ins);
        return ins;
      };
      const emitAll = (stmts) => {
        for (const s of stmts) emitStmt(s);
      };
      const issue = (line, message, severity = 'error') => program.issues.push({ line, file: fi, severity, message });

      function emitStmt(s) {
        switch (s.type) {
          case 'label': {
            const key = s.name.toLowerCase();
            if (program.labels[key] != null) {
              const prev = program.labelLines[key];
              issue(s.line, 'The label "' + s.name + '" is used twice (also in ' + (files[prev.file] ? files[prev.file].name : 'another script') + ' line ' + prev.line + ')');
            } else {
              program.labels[key] = code.length;
              program.labelLines[key] = { file: fi, line: s.line, name: s.name };
            }
            emit({ op: 'label', name: s.name }, s);
            break;
          }
          case 'if': {
            const ends = [];
            s.branches.forEach((b, bi) => {
              const jf = emit({ op: 'jf', cond: b.cond.ast, src: b.cond.src, target: -1 }, { line: b.line });
              emitAll(b.body);
              const isLast = bi === s.branches.length - 1 && !s.otherwise;
              if (!isLast) ends.push(emit({ op: 'goto', target: -1 }, { line: b.line }));
              jf.target = code.length;
            });
            if (s.otherwise) emitAll(s.otherwise);
            for (const g of ends) g.target = code.length;
            break;
          }
          case 'while': {
            const top = code.length;
            const jf = emit({ op: 'jf', cond: s.cond.ast, src: s.cond.src, target: -1, loop: true }, s);
            emitAll(s.body);
            emit({ op: 'goto', target: top }, s);
            jf.target = code.length;
            break;
          }
          case 'choice':
          case 'hotspots': {
            const ins = emit(
              {
                op: s.type,
                prompt: s.prompt,
                promptSpeaker: s.promptSpeaker,
                timer: s.timer,
                flags: s.flags,
                props: s.props,
                options: [],
                timeout: null,
              },
              s
            );
            const ends = [];
            const branch = (o) => {
              if (o.jump && !(o.body && o.body.length)) return { label: o.jump };
              const target = code.length;
              emitAll(o.body || []);
              if (o.jump) emit({ op: 'jump', label: o.jump }, { line: o.line });
              else ends.push(emit({ op: 'goto', target: -1 }, { line: o.line }));
              return { target };
            };
            for (const o of s.options) {
              const opt = { text: o.text, cond: o.cond ? o.cond.ast : null, condSrc: o.cond ? o.cond.src : null, line: o.line };
              for (const k of ['area', 'on', 'image', 'pos', 'props']) if (o[k] != null) opt[k] = o[k];
              Object.assign(opt, branch(o));
              ins.options.push(opt);
            }
            if (s.timeout) ins.timeout = Object.assign({ line: s.timeout.line }, branch(s.timeout));
            const end = code.length;
            ins.end = end;
            for (const g of ends) g.target = end;
            for (const o of ins.options) if (o.target == null && o.label == null) o.target = end;
            break;
          }
          case 'say':
            emit({ op: 'say', speaker: s.speaker, attrs: s.attrs || '', text: s.text }, s);
            break;
          case 'default':
            program.defaults.push({ path: s.path, expr: s.expr, src: s.src, line: s.line, f: fi });
            break;
          case 'character':
            program.characters.push(Object.assign({ line: s.line, f: fi }, s.def));
            break;
          case 'image':
            program.aliases[s.name] = s.target;
            break;
          default: {
            const ins = Object.assign({ op: s.type }, s);
            delete ins.type;
            delete ins.line;
            emit(ins, s);
          }
        }
      }

      emitAll(parsed.stmts);
      code.push({ op: 'return', implicit: true, f: fi, line: parsed.lines + 1 });
      program.files.push({ name: f.name, start, end: code.length });
      hashSrc += f.name + '\u0000' + (f.text || '') + '\u0001';
    });

    program.start = program.labels.start != null ? program.labels.start : 0;
    program.hasStart = program.labels.start != null;
    program.hash = U.hash(hashSrc);
    return program;
  }

  // ------------------------------------------------------------------ helpers for tools

  /** Name of the label a line belongs to (nearest label above it in the same file). */
  function labelAt(program, file, line) {
    const fi = typeof file === 'number' ? file : program.files.findIndex((f) => f.name === file);
    let best = null;
    for (const k in program.labelLines) {
      const l = program.labelLines[k];
      if (l.file === fi && l.line <= line && (!best || l.line > best.line)) best = l;
    }
    return best ? best.name : null;
  }

  /** First instruction at or after (file, line). */
  function pcForLine(program, file, line) {
    const fi = typeof file === 'number' ? file : program.files.findIndex((f) => f.name === file);
    if (fi < 0) return program.start;
    const f = program.files[fi];
    for (let pc = f.start; pc < f.end; pc++) {
      const ins = program.code[pc];
      if (ins.line >= line && !ins.implicit) return pc;
    }
    return f.start;
  }

  function transitionKey(name) {
    const n = String(name || '').toLowerCase();
    return NV.TRANSITION_ALIASES[n] || n;
  }

  // ------------------------------------------------------------------ linter

  /**
   * Finds mistakes before playing: missing pictures, sounds and labels,
   * typos in names, broken conditions, variables that are never set.
   * ctx: { images, audio, video, html: Sets of normalized names, characters: [...] }
   * Returns issues sorted by file and line: { file, line, severity, message, suggest? }
   */
  function lint(program, ctx = {}) {
    const issues = program.issues.slice();
    const add = (ins, message, severity = 'warning', extra) => issues.push(Object.assign({ file: ins.f, line: ins.line, severity, message }, extra || {}));
    const images = new Set(ctx.images || []);
    const audio = new Set(ctx.audio || []);
    const video = new Set(ctx.video || []);
    const html = new Set(ctx.html || []);
    for (const [alias, target] of Object.entries(program.aliases)) if (images.has(target) || video.has(target)) images.add(alias);
    const visuals = new Set([...images, ...video]);
    const chars = (ctx.characters || []).concat(program.characters);
    const charIds = new Set(chars.map((c) => String(c.id).toLowerCase()));
    const charNames = new Map();
    for (const c of chars) {
      charNames.set(String(c.id).toLowerCase(), c);
      if (c.name) charNames.set(String(c.name).toLowerCase(), c);
    }
    const labels = Object.keys(program.labels);
    const labelNames = Object.values(program.labelLines).map((l) => l.name);
    const tags = new Map(); // first word -> [names]
    for (const name of visuals) {
      const first = name.split(' ')[0];
      if (!tags.has(first)) tags.set(first, []);
      tags.get(first).push(name);
    }
    const imageTagOf = (c) => U.normName(c.image || c.id).split(' ')[0];

    const assigned = new Set();
    const used = new Map(); // var -> first ins
    const noteVars = (ast, ins) => {
      for (const v of E.variablesOf(ast)) if (v !== 'persistent' && !used.has(v)) used.set(v, ins);
    };
    for (const d of program.defaults) assigned.add(d.path[0]);

    const checkText = (ins, text) => {
      if (!text) return;
      for (const bad of NV.Markup.problems(text)) {
        add(ins, 'Unknown text tag {' + bad + '}', 'warning', { suggest: U.suggest(bad.toLowerCase(), NV.Markup.KNOWN_TAGS) });
      }
      for (const src of NV.Markup.interpolations(text)) {
        try {
          const ast = E.parse(src);
          noteVars(ast, ins);
          checkFunctions(ins, ast);
        } catch (e) {
          add(ins, 'Problem inside [' + src + ']: ' + e.message, 'error');
        }
      }
      const m = /\{(?:sfx)=([^}]+)\}/g;
      let mm;
      while ((mm = m.exec(text))) {
        const nm = U.normName(mm[1]);
        if (!audio.has(nm)) add(ins, 'No sound called "' + mm[1] + '"', 'warning', { suggest: U.suggest(nm, [...audio]) });
      }
    };
    const fnNames = () => new Set(E.BUILTIN_NAMES.concat(Object.keys(NV.functions)).map((x) => x.toLowerCase()));
    const checkFunctions = (ins, ast) => {
      const known = fnNames();
      for (const f of E.functionsOf(ast)) {
        if (!known.has(f.toLowerCase())) add(ins, 'There is no function called ' + f + '()', 'error', { suggest: U.suggest(f, [...known]) });
      }
      if (E.hasLooseEquals(ast)) add(ins, 'Tip: use == to compare (a single = also works here)', 'info');
    };
    const checkLabel = (ins, name, what) => {
      if (!name) return;
      if (program.labels[String(name).toLowerCase()] == null) {
        add(ins, 'There is no label called "' + name + '"' + (what ? ' (' + what + ')' : ''), 'error', { suggest: U.suggest(name, labelNames) });
      }
    };
    const checkVisual = (ins, name, what) => {
      if (!name) return;
      if (visuals.has(name)) return;
      const first = name.split(' ')[0];
      const opts = tags.get(first);
      if (opts && what === 'sprite' && name === first) return; // "show mika" picks her neutral picture
      if (opts && what === 'sprite') {
        add(ins, 'No image called "' + name + '" — showing "' + bestSprite(name, opts) + '" instead', 'warning', { suggest: U.suggest(name, opts) });
        return;
      }
      add(ins, 'No ' + (what === 'background' ? 'background' : 'image') + ' called "' + name + '" — add it in Assets', what === 'sprite' ? 'warning' : 'warning', { suggest: U.suggest(name, [...visuals]) });
    };
    const checkTransition = (ins, trans) => {
      if (!trans) return;
      const k = transitionKey(trans.name);
      if (NV.TRANSITIONS[k] == null && !NV.transitions[k]) add(ins, 'Unknown transition "' + trans.name + '"', 'warning', { suggest: U.suggest(trans.name, Object.keys(NV.TRANSITIONS)) });
    };
    const checkPos = (ins, v) => {
      if (v == null) return;
      const s = String(v).toLowerCase();
      if (NV.POSITIONS[s] != null || /^-?\d*\.?\d+(%|px)?$/.test(s)) return;
      add(ins, 'Unknown position "' + v + '". Use left, center, right, farleft, farright or a percent like 30%', 'warning', { suggest: U.suggest(s, Object.keys(NV.POSITIONS)) });
    };

    for (const d of program.defaults) {
      noteVars(d.expr, { f: d.f, line: d.line });
      checkFunctions({ f: d.f, line: d.line }, d.expr);
    }

    for (const ins of program.code) {
      switch (ins.op) {
        case 'say': {
          if (ins.speaker && ins.speaker.indexOf('[') < 0) {
            const key = ins.speaker.toLowerCase();
            if (!charNames.has(key)) {
              const near = U.suggest(key, [...charNames.keys()]);
              if (near && near !== key) add(ins, 'No character called "' + ins.speaker + '"', 'warning', { suggest: charNames.get(near).id === near ? near : charNames.get(near).name });
            }
            if (ins.attrs) {
              const c = charNames.get(key);
              const tag = c ? imageTagOf(c) : U.normName(ins.speaker).split(' ')[0];
              const name = tag + ' ' + U.normName(ins.attrs);
              if (tags.has(tag) && !visuals.has(name)) add(ins, 'No image called "' + name + '"', 'warning', { suggest: U.suggest(name, tags.get(tag)) });
            }
          }
          checkText(ins, ins.text);
          if (ins.speaker) checkText(ins, ins.speaker);
          break;
        }
        case 'extend':
        case 'centered':
        case 'notify':
          checkText(ins, ins.text);
          break;
        case 'scene':
          if (ins.bg.kind === 'image') checkVisual(ins, ins.bg.name, 'background');
          checkTransition(ins, ins.trans);
          break;
        case 'show':
          if (ins.kind === 'image') {
            const name = program.aliases[ins.name] ? ins.name : ins.name;
            if (!visuals.has(name) && !program.aliases[name]) {
              const hasTag = tags.has(ins.tag) || chars.some((c) => imageTagOf(c) === ins.tag);
              if (tags.has(ins.tag)) checkVisual(ins, name, 'sprite');
              else if (hasTag) add(ins, 'No image for "' + name + '" yet — a placeholder will be shown', 'info');
              else add(ins, 'No image called "' + name + '" — add it in Assets (a placeholder is shown for now)', 'warning', { suggest: U.suggest(name, [...visuals]) });
            }
          } else checkText(ins, ins.text);
          checkPos(ins, ins.props.x);
          checkTransition(ins, ins.trans);
          break;
        case 'hide':
          checkTransition(ins, ins.trans);
          break;
        case 'move':
          checkPos(ins, ins.props.x);
          if (ins.easing && !NV.EASINGS[ins.easing]) add(ins, 'Unknown easing "' + ins.easing + '"', 'warning', { suggest: U.suggest(ins.easing, Object.keys(NV.EASINGS)) });
          break;
        case 'audio':
          if (!audio.has(ins.name)) add(ins, 'No sound called "' + ins.name + '" — add it in Assets', 'warning', { suggest: U.suggest(ins.name, [...audio]) });
          break;
        case 'video':
          if (!video.has(ins.name)) add(ins, 'No video called "' + ins.name + '" — add it in Assets', 'warning', { suggest: U.suggest(ins.name, [...video]) });
          break;
        case 'jump':
        case 'call':
          checkLabel(ins, ins.label);
          break;
        case 'jf':
          noteVars(ins.cond, ins);
          checkFunctions(ins, ins.cond);
          break;
        case 'set':
          assigned.add(ins.path[0]);
          noteVars(ins.expr, ins);
          checkFunctions(ins, ins.expr);
          break;
        case 'input':
          assigned.add(ins.variable);
          checkText(ins, ins.prompt);
          break;
        case 'js': {
          const re = /(?:^|[^.\w$])([\p{L}_$][\p{L}\p{N}_$]*)\s*(?:[+\-*/%]?=(?!=)|\+\+|--)/gu;
          let m;
          while ((m = re.exec(ins.code))) assigned.add(m[1]);
          break;
        }
        case 'choice':
        case 'hotspots': {
          if (ins.prompt) checkText(ins, ins.prompt);
          if (ins.op === 'choice' || ins.op === 'hotspots') assigned.add('result');
          for (const o of ins.options) {
            const oi = { f: ins.f, line: o.line };
            if (o.cond) {
              noteVars(o.cond, oi);
              checkFunctions(oi, o.cond);
            }
            if (o.label) checkLabel(oi, o.label);
            checkText(oi, o.text);
            if (o.image && !visuals.has(o.image)) add(oi, 'No image called "' + o.image + '"', 'warning', { suggest: U.suggest(o.image, [...visuals]) });
          }
          if (ins.timeout && ins.timeout.label) checkLabel({ f: ins.f, line: ins.timeout.line }, ins.timeout.label);
          break;
        }
        case 'hud':
          checkLabel(ins, ins.target, 'for the HUD button');
          if (ins.icon && !images.has(ins.icon)) add(ins, 'No image called "' + ins.icon + '" for the icon', 'warning', { suggest: U.suggest(ins.icon, [...images]) });
          break;
        case 'html':
          assigned.add('result');
          if (ins.asset && !ins.markup && !html.has(ins.asset)) add(ins, 'No HTML file called "' + ins.asset + '" in Assets', 'warning', { suggest: U.suggest(ins.asset, [...html]) });
          if (ins.markup) {
            const re = /data-(?:var|set)\s*=\s*["']([^"'=]+)/g;
            let m;
            while ((m = re.exec(ins.markup))) assigned.add(m[1].trim());
            const jre = /data-jump\s*=\s*["']([^"']+)/g;
            while ((m = jre.exec(ins.markup))) checkLabel(ins, m[1].trim());
          }
          break;
        case 'cmd':
          if (!NV.commands[ins.name] && ctx.plugins === false) add(ins, 'Unknown plugin command @' + ins.name, 'warning');
          break;
      }
    }
    for (const c of program.characters) if (c.name) checkText({ f: c.f, line: c.line }, c.name);

    for (const [v, ins] of used) {
      if (!assigned.has(v)) add(ins, 'The variable "' + v + '" is never set — add a line like: default ' + v + ' = 0', 'warning', { suggest: U.suggest(v, [...assigned]) });
    }
    if (!program.hasStart && program.code.length > program.files.length) {
      issues.push({ file: 0, line: 1, severity: 'info', message: 'There is no "label start" — the story begins at the top of the first script' });
    }

    const order = { error: 0, warning: 1, info: 2 };
    issues.sort((a, b) => a.file - b.file || a.line - b.line || order[a.severity] - order[b.severity]);
    // One message per line and text.
    const seen = new Set();
    return issues.filter((x) => {
      const k = x.file + ':' + x.line + ':' + x.message;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  /** Same matching rule as the runtime: exact, else fewest extra words, preferring neutral poses. */
  function bestSprite(name, candidates) {
    const want = name.split(' ');
    let best = null;
    let bestScore = -Infinity;
    for (const c of candidates) {
      const words = c.split(' ');
      if (words[0] !== want[0]) continue;
      const extra = words.slice(1);
      const matched = want.slice(1).filter((w) => extra.includes(w)).length;
      let score = matched * 10 - (extra.length - matched);
      if (extra.some((w) => /^(normal|neutral|default|idle|base)$/.test(w))) score += 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best || name;
  }

  /** Speaker names used in the program (for the Characters tab "add missing"). */
  function scanSpeakers(program) {
    const out = new Map();
    for (const ins of program.code) {
      if (ins.op === 'say' && ins.speaker && ins.speaker.indexOf('[') < 0) {
        const k = ins.speaker.toLowerCase();
        if (!out.has(k)) out.set(k, { name: ins.speaker, count: 0 });
        out.get(k).count++;
      }
    }
    return [...out.values()];
  }

  NV.Script = {
    KEYWORDS: KEYWORD_LIST,
    isKeyword: (w) => KEYWORDS.has(String(w).toLowerCase()),
    readQuoted,
    splitArgs,
    matchColonDialogue,
    parseFile,
    compile,
    lint,
    labelAt,
    pcForLine,
    transitionKey,
    bestSprite,
    scanSpeakers,
  };
})(globalThis);
