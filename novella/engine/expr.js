// Novella expressions: a small, safe expression language for conditions,
// variables and [interpolation]. Friendly to non-programmers:
//   - unknown variables are just empty (null), never a crash
//   - "+" joins text ("Hi " + name), adds to lists (inventory + "key")
//   - dividing by zero gives 0, "5" == 5 is true, = also works as ==
// No access to JavaScript globals: only story variables and listed functions.
(function (G) {
  'use strict';
  const NV = G.Novella;
  const U = NV.util;

  class ExprError extends Error {
    constructor(message, pos) {
      super(message);
      this.name = 'ExprError';
      this.pos = pos;
    }
  }

  // ------------------------------------------------------------------ tokenizer

  const OPS = ['**=', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '**', '++', '--', '<', '>', '+', '-', '*', '/', '%', '(', ')', '[', ']', ',', '.', '!', '?', ':', '='];
  const UNICODE_OPS = { '≤': '<=', '≥': '>=', '≠': '!=', '×': '*', '÷': '/', '−': '-' };
  const QUOTES = { '"': '"', "'": "'", '“': '”', '‘': '’', '”': '”', '’': '’' };
  const WORD_OPS = new Set(['and', 'or', 'not', 'in']);
  const ID_START = /[\p{L}_$]/u;
  const ID_PART = /[\p{L}\p{N}_$]/u;

  function tokenize(src) {
    const s = String(src);
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) {
        i++;
        continue;
      }
      const start = i;
      // numbers
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        const m = /^(\d*\.?\d+(?:[eE][+-]?\d+)?)/.exec(s.slice(i));
        out.push({ t: 'num', v: parseFloat(m[1]), pos: start });
        i += m[1].length;
        continue;
      }
      // strings
      if (QUOTES[c] && c !== '”' && c !== '’') {
        const close = QUOTES[c];
        let v = '';
        i++;
        let closed = false;
        while (i < s.length) {
          const d = s[i];
          if (d === '\\' && i + 1 < s.length) {
            const e = s[i + 1];
            v += e === 'n' ? '\n' : e === 't' ? '\t' : e;
            i += 2;
            continue;
          }
          if (d === close || (close === '”' && d === '"') || (close === '"' && d === '”')) {
            closed = true;
            i++;
            break;
          }
          v += d;
          i++;
        }
        if (!closed) throw new ExprError('A text in quotes is missing its closing quote', start);
        out.push({ t: 'str', v, pos: start });
        continue;
      }
      // identifiers & word operators
      if (ID_START.test(c)) {
        let j = i + 1;
        while (j < s.length && ID_PART.test(s[j])) j++;
        const w = s.slice(i, j);
        const lw = w.toLowerCase();
        if (WORD_OPS.has(lw)) out.push({ t: 'op', v: lw, pos: start });
        else out.push({ t: 'id', v: w, pos: start });
        i = j;
        continue;
      }
      if (UNICODE_OPS[c]) {
        out.push({ t: 'op', v: UNICODE_OPS[c], pos: start });
        i++;
        continue;
      }
      let op = null;
      for (const o of OPS) {
        if (s.startsWith(o, i)) {
          op = o;
          break;
        }
      }
      if (!op) throw new ExprError('Unexpected character "' + c + '"', start);
      out.push({ t: 'op', v: op, pos: start });
      i += op.length;
    }
    out.push({ t: 'eof', pos: s.length });
    return out;
  }

  // ------------------------------------------------------------------ parser (Pratt)

  const BIN_PREC = {
    '?': 2,
    or: 3,
    '||': 3,
    and: 4,
    '&&': 4,
    '==': 6,
    '!=': 6,
    '=': 6,
    '<': 6,
    '>': 6,
    '<=': 6,
    '>=': 6,
    in: 6,
    not: 6, // "not in"
    '+': 7,
    '-': 7,
    '*': 8,
    '/': 8,
    '%': 8,
    '**': 10,
  };
  const LITERALS = { true: true, false: false, null: null, none: null };

  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];
    const isOp = (v) => peek().t === 'op' && peek().v === v;
    const expect = (v, msg) => {
      if (!isOp(v)) throw new ExprError(msg || 'Expected "' + v + '"', peek().pos);
      return next();
    };

    function primary() {
      const t = next();
      if (t.t === 'num' || t.t === 'str') return { t: 'lit', v: t.v };
      if (t.t === 'id') {
        const lw = t.v.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(LITERALS, lw) && !isOp('(')) return { t: 'lit', v: LITERALS[lw] };
        return { t: 'var', name: t.v };
      }
      if (t.t === 'op') {
        if (t.v === 'not' || t.v === '!') return { t: 'not', a: expr(5) };
        if (t.v === '-' || t.v === '+') return { t: 'un', op: t.v, a: expr(9) };
        if (t.v === '(') {
          const e = expr(0);
          expect(')', 'A "(" is missing its ")"');
          return e;
        }
        if (t.v === '[') {
          const items = [];
          if (!isOp(']')) {
            for (;;) {
              items.push(expr(0));
              if (isOp(',')) {
                next();
                if (isOp(']')) break;
                continue;
              }
              break;
            }
          }
          expect(']', 'A list "[" is missing its "]"');
          return { t: 'list', items };
        }
      }
      if (t.t === 'eof') throw new ExprError('Something is missing at the end', t.pos);
      throw new ExprError('Unexpected "' + t.v + '"', t.pos);
    }

    function postfix(node) {
      for (;;) {
        if (isOp('(')) {
          if (node.t !== 'var') throw new ExprError('Only named functions can be called, like random(1, 6)', peek().pos);
          next();
          const args = [];
          if (!isOp(')')) {
            for (;;) {
              args.push(expr(0));
              if (isOp(',')) {
                next();
                continue;
              }
              break;
            }
          }
          expect(')', 'A function call is missing its ")"');
          node = { t: 'call', name: node.name, args };
        } else if (isOp('.')) {
          next();
          const t = next();
          if (t.t !== 'id') throw new ExprError('Expected a name after "."', t.pos);
          node = { t: 'mem', obj: node, prop: t.v };
        } else if (isOp('[')) {
          next();
          const key = expr(0);
          expect(']', 'A "[" is missing its "]"');
          node = { t: 'idx', obj: node, key };
        } else return node;
      }
    }

    function expr(minPrec) {
      let left = postfix(primary());
      for (;;) {
        const t = peek();
        if (t.t !== 'op') {
          if (t.t === 'eof' || t.t === 'op') break;
          throw new ExprError('Unexpected "' + t.v + '" — is an operator like "and" or "+" missing?', t.pos);
        }
        let op = t.v;
        const prec = BIN_PREC[op];
        if (prec == null || prec <= minPrec) break;
        next();
        if (op === 'not') {
          if (!(peek().t === 'op' && peek().v === 'in')) throw new ExprError('Did you mean "not in"?', t.pos);
          next();
          op = 'not in';
        }
        if (op === '?') {
          const a = expr(0);
          expect(':', 'A "?" needs a ":" too, like: x > 1 ? "many" : "one"');
          const b = expr(1);
          left = { t: 'cond', c: left, a, b };
          continue;
        }
        if (op === 'and' || op === '&&') left = { t: 'and', a: left, b: expr(prec) };
        else if (op === 'or' || op === '||') left = { t: 'or', a: left, b: expr(prec) };
        else {
          const right = op === '**' ? expr(prec - 1) : expr(prec);
          const node = { t: 'bin', op: op === '=' ? '==' : op, a: left, b: right };
          if (op === '=') node.loose = true;
          left = node;
        }
      }
      return left;
    }

    if (peek().t === 'eof') throw new ExprError('The expression is empty', 0);
    const ast = expr(0);
    if (peek().t !== 'eof') {
      const t = peek();
      throw new ExprError('Unexpected "' + t.v + '"' + (t.t === 'id' || t.t === 'num' || t.t === 'str' ? ' — is an operator like "and" or "+" missing?' : ''), t.pos);
    }
    return ast;
  }

  // ------------------------------------------------------------------ friendly semantics

  const isNumLike = (v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));
  const toNum = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v == null || v === '') return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  const toStr = (v) => {
    if (v == null) return '';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
    if (Array.isArray(v)) return v.map(toStr).join(', ');
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  };

  function eq(a, b) {
    if (a == null || b == null) return a == null && b == null;
    if (typeof a === typeof b) {
      if (typeof a === 'object') return JSON.stringify(a) === JSON.stringify(b);
      return a === b;
    }
    if (typeof a === 'boolean' || typeof b === 'boolean') {
      const bool = typeof a === 'boolean' ? a : b;
      const other = typeof a === 'boolean' ? b : a;
      if (typeof other === 'number') return Number(bool) === other;
      if (typeof other === 'string') return String(bool) === other.toLowerCase();
      return false;
    }
    if (isNumLike(a) && isNumLike(b)) return toNum(a) === toNum(b);
    return false;
  }

  function cmp(a, b) {
    if (isNumLike(a) && isNumLike(b)) return toNum(a) - toNum(b);
    if (a == null && isNumLike(b)) return 0 - toNum(b);
    if (b == null && isNumLike(a)) return toNum(a);
    const x = toStr(a);
    const y = toStr(b);
    return x < y ? -1 : x > y ? 1 : 0;
  }

  function add(a, b) {
    if (Array.isArray(a)) return Array.isArray(b) ? a.concat(b) : a.concat([b]);
    if (typeof a === 'string' || typeof b === 'string') return toStr(a) + toStr(b);
    return toNum(a) + toNum(b);
  }
  function sub(a, b) {
    if (Array.isArray(a)) {
      const remove = Array.isArray(b) ? b : [b];
      return a.filter((x) => !remove.some((r) => eq(x, r)));
    }
    return toNum(a) - toNum(b);
  }
  function mul(a, b) {
    if (typeof a === 'string' && isNumLike(b)) return a.repeat(Math.max(0, Math.min(10000, Math.floor(toNum(b)))));
    if (Array.isArray(a) && isNumLike(b)) {
      let out = [];
      for (let i = 0; i < Math.min(10000, Math.floor(toNum(b))); i++) out = out.concat(a);
      return out;
    }
    return toNum(a) * toNum(b);
  }
  function div(a, b) {
    const d = toNum(b);
    return d === 0 ? 0 : toNum(a) / d;
  }
  function mod(a, b) {
    const d = toNum(b);
    if (d === 0) return 0;
    const n = toNum(a);
    return ((n % d) + d) % d;
  }
  function contains(container, item) {
    if (container == null) return false;
    if (Array.isArray(container)) return container.some((x) => eq(x, item));
    if (typeof container === 'string') return container.includes(toStr(item));
    if (typeof container === 'object') return Object.prototype.hasOwnProperty.call(container, toStr(item));
    return false;
  }

  const BLOCKED = new Set(['__proto__', 'prototype', 'constructor']);

  function member(obj, key) {
    if (obj == null) return null;
    if (typeof key === 'number' || isNumLike(key)) {
      if (Array.isArray(obj) || typeof obj === 'string') {
        let i = Math.trunc(toNum(key));
        if (i < 0) i += obj.length;
        const v = obj[i];
        return v === undefined ? null : v;
      }
    }
    const k = toStr(key);
    if (BLOCKED.has(k)) return null;
    if (k === 'length' && (Array.isArray(obj) || typeof obj === 'string')) return obj.length;
    if (typeof obj !== 'object') return null;
    const v = Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : undefined;
    return v === undefined ? null : v;
  }

  // ------------------------------------------------------------------ built-in functions

  const rnd = () => Math.random();
  const listArgs = (args) => (args.length === 1 && Array.isArray(args[0]) ? args[0] : args);

  const BUILTINS = {
    random(a, b) {
      if (a === undefined) return rnd();
      if (b === undefined) {
        const n = Math.floor(toNum(a));
        return n >= 1 ? 1 + Math.floor(rnd() * n) : 0;
      }
      let lo = toNum(a);
      let hi = toNum(b);
      if (lo > hi) [lo, hi] = [hi, lo];
      if (Number.isInteger(lo) && Number.isInteger(hi)) return lo + Math.floor(rnd() * (hi - lo + 1));
      return lo + rnd() * (hi - lo);
    },
    randint(a, b) {
      return BUILTINS.random(Math.floor(toNum(a)), Math.floor(toNum(b)));
    },
    chance(p) {
      return rnd() * 100 < toNum(p);
    },
    pick(...args) {
      const l = listArgs(args);
      return l.length ? l[Math.floor(rnd() * l.length)] : null;
    },
    shuffle(list) {
      const a = Array.isArray(list) ? list.slice() : [];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    min: (...args) => {
      const l = listArgs(args).map(toNum);
      return l.length ? Math.min(...l) : 0;
    },
    max: (...args) => {
      const l = listArgs(args).map(toNum);
      return l.length ? Math.max(...l) : 0;
    },
    abs: (x) => Math.abs(toNum(x)),
    round: (x, d) => {
      const f = Math.pow(10, Math.floor(toNum(d)));
      return Math.round(toNum(x) * f) / f;
    },
    floor: (x) => Math.floor(toNum(x)),
    ceil: (x) => Math.ceil(toNum(x)),
    sqrt: (x) => Math.sqrt(Math.max(0, toNum(x))),
    pow: (x, y) => Math.pow(toNum(x), toNum(y)),
    clamp: (x, a, b) => U.clamp(toNum(x), toNum(a), toNum(b)),
    len: (x) => (x == null ? 0 : typeof x === 'string' || Array.isArray(x) ? x.length : typeof x === 'object' ? Object.keys(x).length : toStr(x).length),
    str: (x) => toStr(x),
    int: (x) => Math.trunc(toNum(x)),
    num: (x) => toNum(x),
    float: (x) => toNum(x),
    upper: (x) => toStr(x).toUpperCase(),
    lower: (x) => toStr(x).toLowerCase(),
    capitalize: (x) => {
      const s = toStr(x);
      return s.charAt(0).toUpperCase() + s.slice(1);
    },
    title: (x) => toStr(x).replace(/\b\p{L}/gu, (c) => c.toUpperCase()),
    trim: (x) => toStr(x).trim(),
    has: (list, x) => contains(list, x),
    count: (list, x) => (Array.isArray(list) ? list.filter((v) => eq(v, x)).length : typeof list === 'string' ? list.split(toStr(x)).length - 1 : 0),
    join: (list, sep) => (Array.isArray(list) ? list.map(toStr).join(sep === undefined ? ', ' : toStr(sep)) : toStr(list)),
    list: (...args) => args,
    range: (a, b, step) => {
      let lo = 0;
      let hi = toNum(a);
      if (b !== undefined) {
        lo = toNum(a);
        hi = toNum(b);
      }
      const st = step === undefined ? 1 : toNum(step) || 1;
      const out = [];
      for (let i = lo; st > 0 ? i < hi : i > hi; i += st) {
        out.push(i);
        if (out.length > 10000) break;
      }
      return out;
    },
    time: () => Math.floor(Date.now() / 1000),
    hour: () => new Date().getHours(),
    weekday: () => ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()],
  };

  // ------------------------------------------------------------------ evaluation

  /**
   * scope: { vars, persistent, fns }  — fns are extra functions (e.g. seen, visited).
   */
  function evaluate(node, scope) {
    switch (node.t) {
      case 'lit':
        return node.v;
      case 'var':
        return lookup(node.name, scope);
      case 'list':
        return node.items.map((n) => evaluate(n, scope));
      case 'not':
        return !U.truthy(evaluate(node.a, scope));
      case 'un': {
        const v = toNum(evaluate(node.a, scope));
        return node.op === '-' ? -v : v;
      }
      case 'and': {
        const a = evaluate(node.a, scope);
        return U.truthy(a) ? evaluate(node.b, scope) : a;
      }
      case 'or': {
        const a = evaluate(node.a, scope);
        return U.truthy(a) ? a : evaluate(node.b, scope);
      }
      case 'cond':
        return U.truthy(evaluate(node.c, scope)) ? evaluate(node.a, scope) : evaluate(node.b, scope);
      case 'mem':
        return member(evaluate(node.obj, scope), node.prop);
      case 'idx':
        return member(evaluate(node.obj, scope), evaluate(node.key, scope));
      case 'call': {
        const args = node.args.map((n) => evaluate(n, scope));
        const fn = findFunction(node.name, scope);
        if (!fn) throw new ExprError('There is no function called ' + node.name + '()');
        const r = fn.apply(null, args);
        return r === undefined ? null : r;
      }
      case 'bin': {
        const a = evaluate(node.a, scope);
        const b = evaluate(node.b, scope);
        switch (node.op) {
          case '+':
            return add(a, b);
          case '-':
            return sub(a, b);
          case '*':
            return mul(a, b);
          case '/':
            return div(a, b);
          case '%':
            return mod(a, b);
          case '**':
            return Math.pow(toNum(a), toNum(b));
          case '==':
            return eq(a, b);
          case '!=':
            return !eq(a, b);
          case '<':
            return cmp(a, b) < 0;
          case '>':
            return cmp(a, b) > 0;
          case '<=':
            return cmp(a, b) <= 0;
          case '>=':
            return cmp(a, b) >= 0;
          case 'in':
            return contains(b, a);
          case 'not in':
            return !contains(b, a);
        }
      }
    }
    throw new ExprError('Cannot evaluate this expression');
  }

  function lookup(name, scope) {
    if (name === 'persistent') return scope.persistent || {};
    const vars = scope.vars || {};
    if (Object.prototype.hasOwnProperty.call(vars, name)) {
      const v = vars[name];
      return v === undefined ? null : v;
    }
    return null;
  }

  function findFunction(name, scope) {
    const lname = name.toLowerCase();
    if (scope.fns) {
      if (typeof scope.fns[name] === 'function') return scope.fns[name];
      if (typeof scope.fns[lname] === 'function') return scope.fns[lname];
    }
    if (typeof NV.functions[name] === 'function') return NV.functions[name];
    if (Object.prototype.hasOwnProperty.call(BUILTINS, lname)) return BUILTINS[lname];
    return null;
  }

  // ------------------------------------------------------------------ assignments

  const PATH_RE = /^([\p{L}_$][\p{L}\p{N}_$]*(?:\.[\p{L}_$][\p{L}\p{N}_$]*)*)/u;

  /**
   * "money += 5", "flag" (= true), "name to "Alex"", "count++".
   * Returns { path: ['money'], op: '+=', expr: ast }.
   */
  function parseAssignment(src) {
    const s = String(src || '').trim();
    const m = PATH_RE.exec(s);
    if (!m) throw new ExprError('Start with a variable name, like: set money = 10', 0);
    const path = m[1].split('.');
    let rest = s.slice(m[1].length).trim();
    if (!rest) return { path, op: '=', expr: { t: 'lit', v: true } };
    if (rest === '++') return { path, op: '+=', expr: { t: 'lit', v: 1 } };
    if (rest === '--') return { path, op: '-=', expr: { t: 'lit', v: 1 } };
    const om = /^(\*\*=|\+=|-=|\*=|\/=|%=|==|=|to\b)\s*/i.exec(rest);
    if (!om) throw new ExprError('Use = to set a variable, like: set ' + m[1] + ' = 10', m[1].length);
    if (om[1] === '==') throw new ExprError('Use a single = to set a variable (== is for comparing)', m[1].length);
    const op = om[1].toLowerCase() === 'to' ? '=' : om[1];
    rest = rest.slice(om[0].length);
    if (!rest.trim()) throw new ExprError('The new value is missing after "' + op + '"', s.length);
    return { path, op, expr: parse(rest) };
  }

  /** Combines the old value with the new one for +=, -= etc. */
  function combine(old, op, value) {
    switch (op) {
      case '=':
        return value;
      case '+=':
        return add(old == null && typeof value === 'string' ? '' : old, value);
      case '-=':
        return sub(old, value);
      case '*=':
        return mul(old, value);
      case '/=':
        return div(old, value);
      case '%=':
        return mod(old, value);
      case '**=':
        return Math.pow(toNum(old), toNum(value));
    }
    return value;
  }

  /** Root variable names read by an expression. */
  function variablesOf(node, out = new Set()) {
    if (!node || typeof node !== 'object') return out;
    if (node.t === 'var') out.add(node.name);
    else if (node.t === 'mem') {
      let root = node;
      while (root.t === 'mem' || root.t === 'idx') {
        if (root.t === 'idx') variablesOf(root.key, out);
        root = root.obj;
      }
      variablesOf(root, out);
    } else if (node.t === 'call') node.args.forEach((a) => variablesOf(a, out));
    else for (const k of ['a', 'b', 'c', 'obj', 'key']) if (node[k]) variablesOf(node[k], out);
    if (node.items) node.items.forEach((a) => variablesOf(a, out));
    return out;
  }

  function functionsOf(node, out = new Set()) {
    if (!node || typeof node !== 'object') return out;
    if (node.t === 'call') {
      out.add(node.name);
      node.args.forEach((a) => functionsOf(a, out));
    }
    for (const k of ['a', 'b', 'c', 'obj', 'key']) if (node[k]) functionsOf(node[k], out);
    if (node.items) node.items.forEach((a) => functionsOf(a, out));
    return out;
  }

  /** True if the expression uses a single "=" where "==" was probably meant. */
  function hasLooseEquals(node) {
    if (!node || typeof node !== 'object') return false;
    if (node.loose) return true;
    for (const k of ['a', 'b', 'c', 'obj', 'key']) if (node[k] && hasLooseEquals(node[k])) return true;
    if (node.items) return node.items.some(hasLooseEquals);
    if (node.args) return node.args.some(hasLooseEquals);
    return false;
  }

  NV.Expr = {
    ExprError,
    tokenize,
    parse,
    evaluate,
    parseAssignment,
    combine,
    variablesOf,
    functionsOf,
    hasLooseEquals,
    toStr,
    toNum,
    eq,
    BUILTINS,
    BUILTIN_NAMES: Object.keys(BUILTINS).concat(['seen', 'visited']),
  };
})(globalThis);
