// Encodes AndroidManifest.xml into Android's binary XML (AXML) format — the
// form the OS actually reads. Built from a small element tree so the manifest
// stays readable here.
import { PACKAGE, MAIN_ACTIVITY } from './player.js';

// Framework attribute resource IDs (verified against the android.jar R classes).
const ATTR = {
  theme: 0x01010000,
  label: 0x01010001,
  icon: 0x01010002,
  name: 0x01010003,
  exported: 0x01010010,
  launchMode: 0x0101001d,
  screenOrientation: 0x0101001e,
  configChanges: 0x0101001f,
  minSdkVersion: 0x0101020c,
  versionCode: 0x0101021b,
  versionName: 0x0101021c,
  targetSdkVersion: 0x01010270,
  allowBackup: 0x01010280,
  hardwareAccelerated: 0x010102d3,
};

const ANDROID_URI = 'http://schemas.android.com/apk/res/android';
// android.content.pm config-change bits we weather without recreating the Activity.
const CONFIG_CHANGES = 0x40003ff0; // keyboard|keyboardHidden|navigation|orientation|screenLayout|uiMode|screenSize|smallestScreenSize|density|layoutDirection|fontScale
const THEME_FULLSCREEN = 0x0103000a; // android:style/Theme.Black.NoTitleBar.Fullscreen
const MIN_SDK = 24;
const TARGET_SDK = 35;

// Attribute value helpers.
const str = (s) => ({ t: 'string', s });
const int = (n) => ({ t: 'int', n });
const bool = (b) => ({ t: 'bool', b });
const ref = (id) => ({ t: 'ref', n: id });

function orientationValue(project) {
  const o = project.settings.android.orientation;
  if (o === 'landscape') return 0x0; // SCREEN_ORIENTATION_LANDSCAPE
  if (o === 'portrait') return 0x1; // SCREEN_ORIENTATION_PORTRAIT
  if (o === 'any') return 0xa; // SCREEN_ORIENTATION_FULL_SENSOR
  // Auto: let the device rotate, but keep the game's aspect.
  return project.settings.width >= project.settings.height ? 0x6 /* sensorLandscape */ : 0x7 /* sensorPortrait */;
}

/** Builds the manifest element tree. iconRef is the resource id of the launcher icon. */
function manifestTree(project, iconRef) {
  const s = project.settings.android;
  const appName = s.appName || project.title || 'Novella Game';
  const el = (name, attrs, children) => ({ name, attrs: attrs || [], children: children || [] });
  const a = (name, value, ns = 'android') => ({ ns, name, value });

  const activityChildren = [
    el('intent-filter', [], [el('action', [a('name', str('android.intent.action.MAIN'))]), el('category', [a('name', str('android.intent.category.LAUNCHER'))])]),
  ];
  const application = el(
    'application',
    [a('label', str(appName)), a('icon', ref(iconRef)), a('theme', ref(THEME_FULLSCREEN)), a('allowBackup', bool(true)), a('hardwareAccelerated', bool(true))],
    [
      el(
        'activity',
        [a('name', str(MAIN_ACTIVITY)), a('exported', bool(true)), a('screenOrientation', int(orientationValue(project))), a('configChanges', int(CONFIG_CHANGES))],
        activityChildren
      ),
    ]
  );

  const children = [el('uses-sdk', [a('minSdkVersion', int(MIN_SDK)), a('targetSdkVersion', int(TARGET_SDK))])];
  if (s.internet) children.push(el('uses-permission', [a('name', str('android.permission.INTERNET'))]));
  children.push(application);

  return el('manifest', [a('versionCode', int(parseInt(s.versionCode, 10) || 1)), a('versionName', str(s.versionName || '1.0')), a('package', str(s.packageId || PACKAGE), null)], children);
}

// ---------------------------------------------------------------- byte writer
class Buf {
  constructor() {
    this.b = new Uint8Array(1024);
    this.n = 0;
  }
  _ensure(k) {
    if (this.n + k <= this.b.length) return;
    let size = this.b.length * 2;
    while (size < this.n + k) size *= 2;
    const nb = new Uint8Array(size);
    nb.set(this.b.subarray(0, this.n));
    this.b = nb;
  }
  u8(v) {
    this._ensure(1);
    this.b[this.n++] = v & 0xff;
  }
  u16(v) {
    this.u8(v);
    this.u8(v >>> 8);
  }
  u32(v) {
    this.u16(v & 0xffff);
    this.u16((v >>> 16) & 0xffff);
  }
  str16(s) {
    this.u16(s.length);
    for (let i = 0; i < s.length; i++) this.u16(s.charCodeAt(i));
    this.u16(0);
  }
  patch32(at, v) {
    this.b[at] = v & 0xff;
    this.b[at + 1] = (v >>> 8) & 0xff;
    this.b[at + 2] = (v >>> 16) & 0xff;
    this.b[at + 3] = (v >>> 24) & 0xff;
  }
  align4() {
    while (this.n % 4) this.u8(0);
  }
  take() {
    return this.b.slice(0, this.n);
  }
}

const NONE = 0xffffffff;

/** Serializes a manifest tree to AXML bytes. */
export function buildManifest(project, iconRef) {
  const root = manifestTree(project, iconRef);

  // 1. Attribute-name strings must lead the pool, parallel to the resource map.
  const attrNames = [];
  const attrSeen = new Map();
  const walk = (el, fn) => {
    fn(el);
    for (const c of el.children) walk(c, fn);
  };
  walk(root, (el) => {
    for (const at of el.attrs) if (!attrSeen.has(at.name)) (attrSeen.set(at.name, attrNames.length), attrNames.push(at.name));
  });

  // 2. String pool (attr names first, then everything else as referenced).
  const pool = [];
  const poolIdx = new Map();
  const addStr = (sv) => {
    if (!poolIdx.has(sv)) (poolIdx.set(sv, pool.length), pool.push(sv));
    return poolIdx.get(sv);
  };
  attrNames.forEach(addStr);
  const androidUri = addStr(ANDROID_URI);
  const androidPrefix = addStr('android');
  walk(root, (el) => {
    addStr(el.name);
    for (const at of el.attrs) if (at.value.t === 'string') addStr(at.value.s);
  });

  // 3. Resource map (one id per leading attribute-name string).
  const resMap = attrNames.map((n) => ATTR[n] || 0);

  // ---- string pool chunk (UTF-16)
  const sp = new Buf();
  sp.u16(0x0001);
  sp.u16(0x001c);
  const spSizeAt = sp.n;
  sp.u32(0); // size (patched)
  sp.u32(pool.length);
  sp.u32(0); // styleCount
  sp.u32(0); // flags (UTF-16)
  const stringsStartAt = sp.n;
  sp.u32(0); // stringsStart (patched)
  sp.u32(0); // stylesStart
  const offsetsAt = sp.n;
  for (let i = 0; i < pool.length; i++) sp.u32(0); // offsets (patched)
  const dataStart = sp.n;
  sp.patch32(stringsStartAt, dataStart);
  pool.forEach((s, i) => {
    sp.patch32(offsetsAt + i * 4, sp.n - dataStart);
    sp.str16(s);
  });
  sp.align4();
  sp.patch32(spSizeAt, sp.n);

  // ---- resource map chunk
  const rm = new Buf();
  rm.u16(0x0180);
  rm.u16(0x0008);
  rm.u32(8 + resMap.length * 4);
  for (const id of resMap) rm.u32(id);

  // ---- XML body
  const xml = new Buf();
  const node = (type, bodyFn) => {
    xml.u16(type);
    xml.u16(0x0010); // headerSize
    const sizeAt = xml.n;
    xml.u32(0);
    xml.u32(NONE); // lineNumber (unknown)
    xml.u32(NONE); // comment
    bodyFn();
    xml.patch32(sizeAt, xml.n - (sizeAt - 4));
  };

  node(0x0100, () => {
    // start namespace
    xml.u32(androidPrefix);
    xml.u32(androidUri);
  });

  const emit = (el) => {
    const attrs = el.attrs.slice().sort((x, y) => {
      const ix = x.ns ? ATTR[x.name] || 0 : -1;
      const iy = y.ns ? ATTR[y.name] || 0 : -1;
      return ix - iy; // resource-id order; no-namespace attrs (package) last via -1? keep stable otherwise
    });
    // Put no-namespace attributes after the android ones (matches aapt).
    attrs.sort((x, y) => (x.ns === y.ns ? 0 : x.ns ? -1 : 1));
    node(0x0102, () => {
      xml.u32(NONE); // element namespace
      xml.u32(poolIdx.get(el.name));
      xml.u16(0x0014); // attributeStart
      xml.u16(0x0014); // attributeSize
      xml.u16(attrs.length);
      xml.u16(0); // idIndex
      xml.u16(0); // classIndex
      xml.u16(0); // styleIndex
      for (const at of attrs) {
        xml.u32(at.ns ? androidUri : NONE);
        xml.u32(poolIdx.get(at.name));
        const v = at.value;
        xml.u32(v.t === 'string' ? poolIdx.get(v.s) : NONE); // rawValue
        xml.u16(0x0008); // Res_value size
        xml.u8(0); // res0
        if (v.t === 'string') {
          xml.u8(0x03);
          xml.u32(poolIdx.get(v.s));
        } else if (v.t === 'int') {
          xml.u8(0x10);
          xml.u32(v.n >>> 0);
        } else if (v.t === 'bool') {
          xml.u8(0x12);
          xml.u32(v.b ? NONE : 0);
        } else {
          xml.u8(0x01); // reference
          xml.u32(v.n >>> 0);
        }
      }
    });
    for (const c of el.children) emit(c);
    node(0x0103, () => {
      xml.u32(NONE);
      xml.u32(poolIdx.get(el.name));
    });
  };
  emit(root);

  node(0x0101, () => {
    // end namespace
    xml.u32(androidPrefix);
    xml.u32(androidUri);
  });

  // ---- outer RES_XML chunk
  const out = new Buf();
  out.u16(0x0003);
  out.u16(0x0008);
  const total = 8 + sp.n + rm.n + xml.n;
  out.u32(total);
  const body = out.take();
  const result = new Uint8Array(total);
  result.set(body, 0);
  let p = 8;
  for (const chunk of [sp.take(), rm.take(), xml.take()]) {
    result.set(chunk, p);
    p += chunk.length;
  }
  return result;
}
