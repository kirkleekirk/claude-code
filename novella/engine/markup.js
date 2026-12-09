// Novella text markup: {b}bold{/b}, **bold**, *italic*, {color=#f88}...{/color},
// {size=+10}, {font=name}, {shake} {wave} {rainbow} {glow}, {w} {w=0.5} {nw}
// {fast} {speed=20} {sfx=name} {image=name} {br}, and [expression] interpolation.
// {{ and [[ write a literal { or [.
(function (G) {
  'use strict';
  const NV = G.Novella;

  const STYLE_TAGS = new Set(['b', 'i', 'u', 's', 'color', 'size', 'font', 'alpha', 'shake', 'wave', 'rainbow', 'glow', 'speed']);
  const EFFECTS = new Set(['shake', 'wave', 'rainbow', 'glow']);
  const SINGLE_TAGS = new Set(['w', 'p', 'nw', 'fast', 'sfx', 'image', 'br', 'clear', 'speed']);
  const KNOWN = new Set([...STYLE_TAGS, ...SINGLE_TAGS, 'color', 'colour']);
  const ALIASES = { bold: 'b', italic: 'i', underline: 'u', strike: 's', colour: 'color', wait: 'w', pause: 'w' };

  // ------------------------------------------------------------------ interpolation

  /** Finds [expr] spans (not [[ escapes). Returns [{start, end, src}]. */
  function findInterpolations(text) {
    const out = [];
    const s = String(text);
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '[') continue;
      if (s[i + 1] === '[') {
        i++;
        continue;
      }
      let depth = 0;
      let quote = null;
      let j = i;
      for (; j < s.length; j++) {
        const c = s[j];
        if (quote) {
          if (c === quote || (quote === '“' && c === '”')) quote = null;
          continue;
        }
        if (c === '"' || c === "'" || c === '“') quote = c;
        else if (c === '[') depth++;
        else if (c === ']') {
          depth--;
          if (depth === 0) break;
        }
      }
      if (j >= s.length) break; // unclosed: leave as text
      out.push({ start: i, end: j + 1, src: s.slice(i + 1, j) });
      i = j;
    }
    return out;
  }

  const escapeValue = (v) => String(v).replace(/\{/g, '{{').replace(/\[/g, '[[');

  /** Replaces [expr] with evalFn(src) (already converted to text). */
  function interpolate(text, evalFn) {
    const s = String(text == null ? '' : text);
    if (s.indexOf('[') < 0) return s;
    const spans = findInterpolations(s);
    if (!spans.length) return s;
    let out = '';
    let last = 0;
    for (const sp of spans) {
      out += s.slice(last, sp.start);
      let v;
      try {
        v = evalFn(sp.src.trim());
      } catch (e) {
        v = '[' + sp.src + ']';
      }
      out += escapeValue(v == null ? '' : v);
      last = sp.end;
    }
    return out + s.slice(last);
  }

  function interpolations(text) {
    return findInterpolations(text).map((x) => x.src.trim());
  }

  // ------------------------------------------------------------------ markdown

  /** **bold**, *italic*, ~~strike~~ -> tags (only when paired, outside {tags}). */
  function markdownToTags(text) {
    let s = String(text);
    if (s.indexOf('*') < 0 && s.indexOf('~~') < 0) return s;
    s = s.replace(/\*\*(?=\S)([^*]*?\S)\*\*/g, '{b}$1{/b}');
    s = s.replace(/(^|[^*\w])\*(?=\S)([^*]*?\S)\*(?!\*)/g, '$1{i}$2{/i}');
    s = s.replace(/~~(?=\S)([^~]*?\S)~~/g, '{s}$1{/s}');
    return s;
  }

  // ------------------------------------------------------------------ parsing

  /**
   * Parses display text (after interpolation) into tokens:
   *   {type:'text', text, style}  style: {b,i,u,s,color,size,font,alpha,fx:[], custom:[]}
   *   {type:'wait', time}  {type:'nw'}  {type:'fast'}  {type:'speed', cps}
   *   {type:'sfx', name}  {type:'image', name}  {type:'br'}  {type:'clear'}
   */
  function parse(text) {
    const s = markdownToTags(String(text == null ? '' : text));
    const tokens = [];
    const stack = []; // open style tags: {name, value}
    let buf = '';

    const styleNow = () => {
      const st = { fx: [], custom: [] };
      for (const t of stack) {
        if (EFFECTS.has(t.name)) {
          if (!st.fx.includes(t.name)) st.fx.push(t.name);
        } else if (t.name === 'b' || t.name === 'i' || t.name === 'u' || t.name === 's') st[t.name] = true;
        else if (t.name === 'color' || t.name === 'size' || t.name === 'font' || t.name === 'alpha') st[t.name] = t.value;
        else if (t.name !== 'speed') st.custom.push({ name: t.name, value: t.value });
      }
      return st;
    };
    const flush = () => {
      if (!buf) return;
      tokens.push({ type: 'text', text: buf, style: styleNow() });
      buf = '';
    };

    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '{') {
        if (s[i + 1] === '{') {
          buf += '{';
          i++;
          continue;
        }
        const end = s.indexOf('}', i);
        if (end < 0) {
          buf += s.slice(i);
          break;
        }
        const raw = s.slice(i + 1, end).trim();
        i = end;
        const closing = raw.startsWith('/');
        const body = closing ? raw.slice(1).trim() : raw;
        const eqAt = body.indexOf('=');
        let name = (eqAt >= 0 ? body.slice(0, eqAt) : body).trim().toLowerCase();
        name = ALIASES[name] || name;
        const value = eqAt >= 0 ? body.slice(eqAt + 1).trim() : null;
        if (closing) {
          flush();
          for (let k = stack.length - 1; k >= 0; k--) {
            if (stack[k].name === name) {
              stack.splice(k, 1);
              if (name === 'speed') tokens.push({ type: 'speed', cps: null });
              break;
            }
          }
          continue;
        }
        if (name === 'w' || name === 'p') {
          flush();
          const t = value != null ? parseFloat(value) : null;
          tokens.push({ type: 'wait', time: Number.isFinite(t) ? t : null });
          if (name === 'p') tokens.push({ type: 'br' });
        } else if (name === 'nw') {
          flush();
          tokens.push({ type: 'nw' });
        } else if (name === 'fast') {
          flush();
          tokens.push({ type: 'fast' });
        } else if (name === 'br') {
          flush();
          tokens.push({ type: 'br' });
        } else if (name === 'clear') {
          flush();
          tokens.push({ type: 'clear' });
        } else if (name === 'sfx') {
          flush();
          if (value) tokens.push({ type: 'sfx', name: value });
        } else if (name === 'image') {
          flush();
          if (value) tokens.push({ type: 'image', name: value, style: styleNow() });
        } else if (name === 'speed') {
          flush();
          const cps = value != null ? parseFloat(value) : null;
          tokens.push({ type: 'speed', cps: Number.isFinite(cps) ? cps : null });
          stack.push({ name: 'speed', value });
        } else if (STYLE_TAGS.has(name) || NV.textTags[name]) {
          flush();
          stack.push({ name, value });
        } else {
          // Unknown tag: keep it visible so the author notices.
          buf += '{' + raw + '}';
        }
        continue;
      }
      if (c === '[' && s[i + 1] === '[') {
        buf += '[';
        i++;
        continue;
      }
      if (c === '\n') {
        flush();
        tokens.push({ type: 'br' });
        continue;
      }
      buf += c;
    }
    flush();
    return tokens;
  }

  /** Text without tags (for history, choices, notifications, speech). */
  function plain(text) {
    return parse(text)
      .map((t) => (t.type === 'text' ? t.text : t.type === 'br' ? '\n' : ''))
      .join('');
  }

  /** Unknown tag names used in the text (for the linter). */
  function problems(text) {
    const out = [];
    const s = String(text || '');
    const re = /\{\{|\{\s*\/?\s*([^}=\s]+)[^}]*\}/g;
    let m;
    while ((m = re.exec(s))) {
      if (!m[1]) continue;
      let name = m[1].toLowerCase();
      name = ALIASES[name] || name;
      if (!KNOWN.has(name) && !NV.textTags[name]) out.push(m[1]);
    }
    return out;
  }

  NV.Markup = {
    interpolate,
    interpolations,
    markdownToTags,
    parse,
    plain,
    problems,
    KNOWN_TAGS: [...KNOWN].filter((t) => t !== 'colour'),
  };
})(globalThis);
