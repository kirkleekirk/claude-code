// A tiny DEX (Android bytecode) assembler: just enough to build the player
// app's few classes in the browser, so exporting an APK needs no Android SDK.
//
// Methods are written as instruction lists, e.g.
//   ['invoke-virtual', ['p0', 'v1'], 'Landroid/app/Activity;->setContentView(Landroid/view/View;)V']
// Registers: vN are locals, pN are parameters (p0 = this). Labels are strings ':name'.

export const ACC = {
  PUBLIC: 0x1,
  PRIVATE: 0x2,
  PROTECTED: 0x4,
  STATIC: 0x8,
  FINAL: 0x10,
  INTERFACE: 0x200,
  ABSTRACT: 0x400,
  CONSTRUCTOR: 0x10000,
};

const OPS = {
  'return-void': [0x0e, '10x'],
  return: [0x0f, '11x'],
  'return-object': [0x11, '11x'],
  'return': [0x0f, '11x'],
  'move-result': [0x0a, '11x'],
  'move-result-object': [0x0c, '11x'],
  'const/4': [0x12, '11n'],
  'const/16': [0x13, '21s'],
  const: [0x14, '31i'],
  'const/high16': [0x15, '21h'],
  'const-string': [0x1a, '21c-string'],
  'new-instance': [0x22, '21c-type'],
  goto: [0x28, '10t'],
  'if-eqz': [0x38, '21t'],
  'if-nez': [0x39, '21t'],
  iget: [0x52, '22c'],
  'iget-object': [0x54, '22c'],
  iput: [0x59, '22c'],
  'iput-object': [0x5b, '22c'],
  'invoke-virtual': [0x6e, '35c'],
  'invoke-super': [0x6f, '35c'],
  'invoke-direct': [0x70, '35c'],
  'invoke-static': [0x71, '35c'],
  'invoke-interface': [0x72, '35c'],
};

/** Parses 'Lpkg/Cls;->name(Largs;I)Lret;' */
function parseMethodRef(ref) {
  const m = /^(L[^;]+;)->([^(]+)\(([^)]*)\)(.+)$/.exec(ref);
  if (!m) throw new Error('Bad method reference ' + ref);
  return { cls: m[1], name: m[2], params: splitTypes(m[3]), ret: m[4] };
}

/** Parses 'Lpkg/Cls;->name:Ltype;' */
function parseFieldRef(ref) {
  const m = /^(L[^;]+;)->([^:]+):(.+)$/.exec(ref);
  if (!m) throw new Error('Bad field reference ' + ref);
  return { cls: m[1], name: m[2], type: m[3] };
}

function splitTypes(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    let j = i;
    while (s[j] === '[') j++;
    if (s[j] === 'L') j = s.indexOf(';', j);
    out.push(s.slice(i, j + 1));
    i = j + 1;
  }
  return out;
}

const shortyChar = (t) => (t[0] === 'L' || t[0] === '[' ? 'L' : t[0]);
const typeWords = (t) => (t === 'J' || t === 'D' ? 2 : 1);

// ------------------------------------------------------------------ byte writer

class Out {
  constructor() {
    this.buf = new Uint8Array(4096);
    this.len = 0;
  }
  ensure(n) {
    if (this.len + n <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.len + n) size *= 2;
    const b = new Uint8Array(size);
    b.set(this.buf.subarray(0, this.len));
    this.buf = b;
  }
  u8(v) {
    this.ensure(1);
    this.buf[this.len++] = v & 0xff;
  }
  u16(v) {
    this.u8(v);
    this.u8(v >>> 8);
  }
  u32(v) {
    this.u16(v & 0xffff);
    this.u16((v >>> 16) & 0xffff);
  }
  bytes(b) {
    this.ensure(b.length);
    this.buf.set(b, this.len);
    this.len += b.length;
  }
  uleb(v) {
    v >>>= 0;
    do {
      let byte = v & 0x7f;
      v >>>= 7;
      if (v) byte |= 0x80;
      this.u8(byte);
    } while (v);
  }
  sleb(v) {
    let more = true;
    while (more) {
      let byte = v & 0x7f;
      v >>= 7;
      if ((v === 0 && (byte & 0x40) === 0) || (v === -1 && (byte & 0x40) !== 0)) more = false;
      else byte |= 0x80;
      this.u8(byte);
    }
  }
  align(n) {
    while (this.len % n) this.u8(0);
  }
  set32(at, v) {
    this.buf[at] = v & 0xff;
    this.buf[at + 1] = (v >>> 8) & 0xff;
    this.buf[at + 2] = (v >>> 16) & 0xff;
    this.buf[at + 3] = (v >>> 24) & 0xff;
  }
  result() {
    return this.buf.slice(0, this.len);
  }
}

/** Modified UTF-8 as used by DEX (ASCII strings are the same bytes). */
function mutf8(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c !== 0 && c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return out;
}

function adler32(bytes, start) {
  let a = 1;
  let b = 0;
  for (let i = start; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

// ------------------------------------------------------------------ builder

export class DexBuilder {
  constructor() {
    this.classes = [];
  }

  /**
   * Adds a class. def: { name: 'Lcom/x/Y;', super: 'Ljava/lang/Object;', interfaces: [], access, fields: [{name, type, access}] }
   * Returns an object with .method(name, proto, access, { registers, code, annotations }).
   */
  defineClass(def) {
    const cls = Object.assign({ interfaces: [], fields: [], methods: [], access: ACC.PUBLIC }, def);
    cls.method = (name, proto, access, body) => {
      cls.methods.push(Object.assign({ name, proto, access }, body));
      return cls;
    };
    this.classes.push(cls);
    return cls;
  }

  /** Builds the .dex file. Returns a Promise<Uint8Array> (SHA-1 uses WebCrypto). */
  async build() {
    // ---- collect every string, type, proto, field and method that is referenced
    const strings = new Set();
    const types = new Set();
    const protos = new Map();
    const fields = new Map();
    const methods = new Map();
    const addType = (t) => {
      types.add(t);
      strings.add(t);
    };
    const protoKey = (ret, params) => ret + '(' + params.join('') + ')';
    const addProto = (ret, params) => {
      const key = protoKey(ret, params);
      if (!protos.has(key)) {
        const shorty = shortyChar(ret) + params.map(shortyChar).join('');
        protos.set(key, { ret, params, shorty });
        strings.add(shorty);
        addType(ret);
        params.forEach(addType);
      }
      return key;
    };
    const addMethod = (ref) => {
      const m = typeof ref === 'string' ? parseMethodRef(ref) : ref;
      const key = m.cls + '->' + m.name + '(' + m.params.join('') + ')' + m.ret;
      if (!methods.has(key)) {
        methods.set(key, { cls: m.cls, name: m.name, proto: addProto(m.ret, m.params) });
        addType(m.cls);
        strings.add(m.name);
      }
      return key;
    };
    const addField = (ref) => {
      const f = typeof ref === 'string' ? parseFieldRef(ref) : ref;
      const key = f.cls + '->' + f.name + ':' + f.type;
      if (!fields.has(key)) {
        fields.set(key, f);
        addType(f.cls);
        addType(f.type);
        strings.add(f.name);
      }
      return key;
    };

    for (const c of this.classes) {
      addType(c.name);
      addType(c.super);
      c.interfaces.forEach(addType);
      for (const f of c.fields) f.key = addField({ cls: c.name, name: f.name, type: f.type });
      for (const m of c.methods) {
        const p = /^\(([^)]*)\)(.+)$/.exec(m.proto);
        m.ref = { cls: c.name, name: m.name, params: splitTypes(p[1]), ret: p[2] };
        m.key = addMethod(m.ref);
        for (const a of m.annotations || []) addType(a);
        for (const ins of m.code || []) {
          if (typeof ins === 'string') continue;
          const [op, , arg] = ins;
          const kind = OPS[op] ? OPS[op][1] : null;
          if (kind === '35c') addMethod(arg);
          else if (kind === '22c') addField(arg);
          else if (kind === '21c-string') strings.add(arg);
          else if (kind === '21c-type') addType(arg);
        }
      }
    }

    // ---- sort and index (DEX requires these exact orders)
    const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    const stringList = [...strings].sort(cmp);
    const stringIdx = new Map(stringList.map((s, i) => [s, i]));
    const typeList = [...types].sort((a, b) => stringIdx.get(a) - stringIdx.get(b));
    const typeIdx = new Map(typeList.map((t, i) => [t, i]));
    const protoList = [...protos.entries()].sort(([, a], [, b]) => {
      const r = typeIdx.get(a.ret) - typeIdx.get(b.ret);
      if (r) return r;
      for (let i = 0; i < Math.min(a.params.length, b.params.length); i++) {
        const d = typeIdx.get(a.params[i]) - typeIdx.get(b.params[i]);
        if (d) return d;
      }
      return a.params.length - b.params.length;
    });
    const protoIdx = new Map(protoList.map(([k], i) => [k, i]));
    const fieldList = [...fields.entries()].sort(([, a], [, b]) => typeIdx.get(a.cls) - typeIdx.get(b.cls) || stringIdx.get(a.name) - stringIdx.get(b.name) || typeIdx.get(a.type) - typeIdx.get(b.type));
    const fieldIdx = new Map(fieldList.map(([k], i) => [k, i]));
    const methodList = [...methods.entries()].sort(([, a], [, b]) => typeIdx.get(a.cls) - typeIdx.get(b.cls) || stringIdx.get(a.name) - stringIdx.get(b.name) || protoIdx.get(a.proto) - protoIdx.get(b.proto));
    const methodIdx = new Map(methodList.map(([k], i) => [k, i]));

    // ---- layout
    const out = new Out();
    const HEADER = 0x70;
    out.bytes(new Uint8Array(HEADER));
    const stringIdsOff = out.len;
    out.bytes(new Uint8Array(stringList.length * 4));
    const typeIdsOff = out.len;
    for (const t of typeList) out.u32(stringIdx.get(t));
    const protoIdsOff = out.len;
    out.bytes(new Uint8Array(protoList.length * 12));
    const fieldIdsOff = out.len;
    for (const [, f] of fieldList) {
      out.u16(typeIdx.get(f.cls));
      out.u16(typeIdx.get(f.type));
      out.u32(stringIdx.get(f.name));
    }
    const methodIdsOff = out.len;
    for (const [, m] of methodList) {
      out.u16(typeIdx.get(m.cls));
      out.u16(protoIdx.get(m.proto));
      out.u32(stringIdx.get(m.name));
    }
    const classDefsOff = out.len;
    out.bytes(new Uint8Array(this.classes.length * 32));
    const dataOff = out.len;
    const map = [];
    const section = (type, size, off) => size && map.push({ type, size, off });

    // type lists (proto parameters + class interfaces), de-duplicated
    out.align(4);
    const typeListOffs = new Map();
    const typeListsStart = out.len;
    let typeListCount = 0;
    const writeTypeList = (list) => {
      const key = list.join(',');
      if (typeListOffs.has(key)) return typeListOffs.get(key);
      out.align(4);
      const off = out.len;
      out.u32(list.length);
      for (const t of list) out.u16(typeIdx.get(t));
      typeListOffs.set(key, off);
      typeListCount++;
      return off;
    };
    const protoParamOffs = protoList.map(([, p]) => (p.params.length ? writeTypeList(p.params) : 0));
    for (const c of this.classes) c.interfacesOff = c.interfaces.length ? writeTypeList(c.interfaces) : 0;
    section(0x1001, typeListCount, typeListsStart);

    // annotations (runtime-visible, no elements) for methods
    const annItemOffs = new Map();
    const annItemsStart = out.len;
    for (const c of this.classes) {
      for (const m of c.methods) {
        for (const a of m.annotations || []) {
          if (annItemOffs.has(a)) continue;
          annItemOffs.set(a, out.len);
          out.u8(0x01);
          out.uleb(typeIdx.get(a));
          out.uleb(0);
        }
      }
    }
    section(0x2004, annItemOffs.size, annItemsStart);
    out.align(4);
    const annSetsStart = out.len;
    let annSets = 0;
    for (const c of this.classes) {
      for (const m of c.methods) {
        if (!m.annotations || !m.annotations.length) continue;
        out.align(4);
        m.annSetOff = out.len;
        out.u32(m.annotations.length);
        const sorted = m.annotations.slice().sort((a, b) => typeIdx.get(a) - typeIdx.get(b));
        for (const a of sorted) out.u32(annItemOffs.get(a));
        annSets++;
      }
    }
    section(0x1003, annSets, annSetsStart);
    out.align(4);
    const annDirsStart = out.len;
    let annDirs = 0;
    for (const c of this.classes) {
      const annotated = c.methods.filter((m) => m.annSetOff).sort((a, b) => methodIdx.get(a.key) - methodIdx.get(b.key));
      if (!annotated.length) continue;
      out.align(4);
      c.annotationsOff = out.len;
      out.u32(0);
      out.u32(0);
      out.u32(annotated.length);
      out.u32(0);
      for (const m of annotated) {
        out.u32(methodIdx.get(m.key));
        out.u32(m.annSetOff);
      }
      annDirs++;
    }
    section(0x2006, annDirs, annDirsStart);

    // code items
    out.align(4);
    const codeStart = out.len;
    let codeCount = 0;
    for (const c of this.classes) {
      for (const m of c.methods) {
        if (!m.code) continue;
        out.align(4);
        m.codeOff = out.len;
        this._code(out, m, { stringIdx, typeIdx, fieldIdx, methodIdx, protos, methods });
        codeCount++;
      }
    }
    section(0x2001, codeCount, codeStart);

    // string data
    const stringDataStart = out.len;
    const stringOffs = stringList.map((s) => {
      const off = out.len;
      out.uleb(s.length);
      out.bytes(mutf8(s));
      out.u8(0);
      return off;
    });
    section(0x2002, stringList.length, stringDataStart);

    // class data
    const classDataStart = out.len;
    for (const c of this.classes) {
      c.classDataOff = out.len;
      const inst = c.fields.filter((f) => !(f.access & ACC.STATIC)).sort((a, b) => fieldIdx.get(a.key) - fieldIdx.get(b.key));
      const stat = c.fields.filter((f) => f.access & ACC.STATIC).sort((a, b) => fieldIdx.get(a.key) - fieldIdx.get(b.key));
      const isDirect = (m) => m.name === '<init>' || m.name === '<clinit>' || m.access & (ACC.PRIVATE | ACC.STATIC);
      const direct = c.methods.filter(isDirect).sort((a, b) => methodIdx.get(a.key) - methodIdx.get(b.key));
      const virt = c.methods.filter((m) => !isDirect(m)).sort((a, b) => methodIdx.get(a.key) - methodIdx.get(b.key));
      out.uleb(stat.length);
      out.uleb(inst.length);
      out.uleb(direct.length);
      out.uleb(virt.length);
      for (const list of [stat, inst]) {
        let prev = 0;
        for (const f of list) {
          const i = fieldIdx.get(f.key);
          out.uleb(i - prev);
          out.uleb(f.access);
          prev = i;
        }
      }
      for (const list of [direct, virt]) {
        let prev = 0;
        for (const m of list) {
          const i = methodIdx.get(m.key);
          out.uleb(i - prev);
          out.uleb(m.access);
          out.uleb(m.codeOff || 0);
          prev = i;
        }
      }
    }
    section(0x2000, this.classes.length, classDataStart);

    // map list
    out.align(4);
    const mapOff = out.len;
    const head = [
      { type: 0x0000, size: 1, off: 0 },
      { type: 0x0001, size: stringList.length, off: stringIdsOff },
      { type: 0x0002, size: typeList.length, off: typeIdsOff },
      { type: 0x0003, size: protoList.length, off: protoIdsOff },
      { type: 0x0004, size: fieldList.length, off: fieldIdsOff },
      { type: 0x0005, size: methodList.length, off: methodIdsOff },
      { type: 0x0006, size: this.classes.length, off: classDefsOff },
    ].filter((e) => e.size);
    const items = head.concat(map, [{ type: 0x1000, size: 1, off: mapOff }]).sort((a, b) => a.off - b.off);
    out.u32(items.length);
    for (const it of items) {
      out.u16(it.type);
      out.u16(0);
      out.u32(it.size);
      out.u32(it.off);
    }
    out.align(4);
    const fileSize = out.len;

    // ---- back-fill tables
    stringOffs.forEach((off, i) => out.set32(stringIdsOff + i * 4, off));
    protoList.forEach(([, p], i) => {
      const at = protoIdsOff + i * 12;
      out.set32(at, stringIdx.get(p.shorty));
      out.set32(at + 4, typeIdx.get(p.ret));
      out.set32(at + 8, protoParamOffs[i]);
    });
    this.classes.forEach((c, i) => {
      const at = classDefsOff + i * 32;
      out.set32(at, typeIdx.get(c.name));
      out.set32(at + 4, c.access);
      out.set32(at + 8, typeIdx.get(c.super));
      out.set32(at + 12, c.interfacesOff);
      out.set32(at + 16, 0xffffffff);
      out.set32(at + 20, c.annotationsOff || 0);
      out.set32(at + 24, c.classDataOff);
      out.set32(at + 28, 0);
    });

    // ---- header
    const bytes = out.result();
    const hdr = new DataView(bytes.buffer);
    bytes.set([0x64, 0x65, 0x78, 0x0a, 0x30, 0x33, 0x35, 0x00], 0);
    const w = (at, v) => hdr.setUint32(at, v, true);
    w(32, fileSize);
    w(36, HEADER);
    w(40, 0x12345678);
    w(44, 0);
    w(48, 0);
    w(52, mapOff);
    w(56, stringList.length);
    w(60, stringList.length ? stringIdsOff : 0);
    w(64, typeList.length);
    w(68, typeList.length ? typeIdsOff : 0);
    w(72, protoList.length);
    w(76, protoList.length ? protoIdsOff : 0);
    w(80, fieldList.length);
    w(84, fieldList.length ? fieldIdsOff : 0);
    w(88, methodList.length);
    w(92, methodList.length ? methodIdsOff : 0);
    w(96, this.classes.length);
    w(100, classDefsOff);
    w(104, fileSize - dataOff);
    w(108, dataOff);
    const sha = new Uint8Array(await crypto.subtle.digest('SHA-1', bytes.subarray(32)));
    bytes.set(sha, 12);
    w(8, adler32(bytes, 12));
    return bytes;
  }

  /** Encodes one method's code_item. */
  _code(out, m, idx) {
    const regIndex = (r, m2) => {
      if (/^v\d+$/.test(r)) return parseInt(r.slice(1), 10);
      if (/^p\d+$/.test(r)) return m2.locals + parseInt(r.slice(1), 10);
      throw new Error('Bad register ' + r + ' in ' + m.name);
    };
    const isStatic = !!(m.access & ACC.STATIC);
    const ins = (isStatic ? 0 : 1) + m.ref.params.reduce((n, t) => n + typeWords(t), 0);
    const layout = { locals: m.registers - ins };
    if (layout.locals < 0) throw new Error(m.name + ': registers must include the parameters');

    // First pass: sizes and label positions (in 16-bit code units)
    const sizes = { '10x': 1, '11x': 1, '11n': 1, '21s': 2, '21h': 2, '31i': 3, '21c-string': 2, '21c-type': 2, '10t': 1, '21t': 2, '22c': 2, '35c': 3 };
    const labels = new Map();
    let pc = 0;
    for (const item of m.code) {
      if (typeof item === 'string') {
        labels.set(item, pc);
        continue;
      }
      const op = OPS[item[0]];
      if (!op) throw new Error('Unsupported instruction ' + item[0]);
      pc += sizes[op[1]];
    }
    const insnsSize = pc;
    let outs = 0;
    const units = [];
    pc = 0;
    for (const item of m.code) {
      if (typeof item === 'string') continue;
      const [name, regs = [], arg] = item;
      const [opcode, fmt] = OPS[name];
      const r = regs.map((x) => regIndex(x, layout));
      const here = pc;
      switch (fmt) {
        case '10x':
          units.push(opcode);
          break;
        case '11x':
          units.push(opcode | (r[0] << 8));
          break;
        case '11n': {
          if (r[0] > 15 || arg < -8 || arg > 7) throw new Error('const/4 out of range');
          units.push(opcode | (r[0] << 8) | ((arg & 0xf) << 12));
          break;
        }
        case '21s':
          units.push(opcode | (r[0] << 8), arg & 0xffff);
          break;
        case '21h':
          units.push(opcode | (r[0] << 8), (arg >>> 16) & 0xffff);
          break;
        case '31i':
          units.push(opcode | (r[0] << 8), arg & 0xffff, (arg >>> 16) & 0xffff);
          break;
        case '21c-string':
          units.push(opcode | (r[0] << 8), idx.stringIdx.get(arg));
          break;
        case '21c-type':
          units.push(opcode | (r[0] << 8), idx.typeIdx.get(arg));
          break;
        case '10t': {
          const off = labels.get(arg) - here;
          if (off < -128 || off > 127 || off === 0) throw new Error('goto offset out of range');
          units.push(opcode | ((off & 0xff) << 8));
          break;
        }
        case '21t': {
          const off = labels.get(arg) - here;
          if (labels.get(arg) === undefined) throw new Error('Unknown label ' + arg);
          units.push(opcode | (r[0] << 8), off & 0xffff);
          break;
        }
        case '22c': {
          const f = parseFieldRef(arg);
          const key = f.cls + '->' + f.name + ':' + f.type;
          if (r[0] > 15 || r[1] > 15) throw new Error('22c registers must be < 16');
          units.push(opcode | (r[0] << 8) | (r[1] << 12), idx.fieldIdx.get(key));
          break;
        }
        case '35c': {
          const ref = parseMethodRef(arg);
          const key = ref.cls + '->' + ref.name + '(' + ref.params.join('') + ')' + ref.ret;
          if (r.length > 5 || r.some((x) => x > 15)) throw new Error('invoke supports up to 5 registers below v16');
          const [C = 0, D = 0, E = 0, F = 0, G = 0] = r;
          units.push(opcode | (G << 8) | (r.length << 12), idx.methodIdx.get(key), C | (D << 4) | (E << 8) | (F << 12));
          outs = Math.max(outs, r.length);
          break;
        }
      }
      pc += sizes[fmt];
    }
    if (units.length !== insnsSize) throw new Error('Internal size mismatch');

    const tries = m.tries || [];
    out.u16(m.registers);
    out.u16(ins);
    out.u16(outs);
    out.u16(tries.length);
    out.u32(0);
    out.u32(insnsSize);
    for (const u of units) out.u16(u);
    if (tries.length) {
      if (insnsSize % 2) out.u16(0);
      // Each try block has its own catch-all handler.
      const handlers = new Out();
      handlers.uleb(tries.length);
      const handlerOffs = tries.map((t) => {
        const off = handlers.len;
        handlers.sleb(0);
        handlers.uleb(labels.get(t.handler));
        return off;
      });
      tries.forEach((t, i) => {
        const start = labels.get(t.start);
        const end = labels.get(t.end);
        out.u32(start);
        out.u16(end - start);
        out.u16(handlerOffs[i]);
      });
      out.bytes(handlers.result());
    }
  }
}
