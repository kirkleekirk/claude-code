// Builds resources.arsc — the compiled resource table. We only need one
// resource: the launcher icon (@mipmap/icon), so this is deliberately minimal
// but written to the real ResTable binary format.
import { PACKAGE } from './player.js';

export const PACKAGE_ID = 0x7f;
export const ICON_PATH = 'res/mipmap/icon.png';
export const ICON_RES_ID = (PACKAGE_ID << 24) | (1 << 16) | 0; // 0x7f010000 (type mipmap #1, entry #0)

class Buf {
  constructor() {
    this.b = new Uint8Array(512);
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
  bytes(arr) {
    this._ensure(arr.length);
    this.b.set(arr, this.n);
    this.n += arr.length;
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

/** A RES_STRING_POOL_TYPE chunk holding the given strings, UTF-8 encoded. */
function stringPool(strings) {
  const b = new Buf();
  b.u16(0x0001); // type
  b.u16(0x001c); // headerSize
  const sizeAt = b.n;
  b.u32(0);
  b.u32(strings.length);
  b.u32(0); // styleCount
  b.u32(0x00000100); // flags: UTF8_FLAG
  const stringsStartAt = b.n;
  b.u32(0); // stringsStart
  b.u32(0); // stylesStart
  const offsetsAt = b.n;
  for (let i = 0; i < strings.length; i++) b.u32(0);
  const dataStart = b.n;
  b.patch32(stringsStartAt, dataStart);
  const enc = new TextEncoder();
  strings.forEach((s, i) => {
    b.patch32(offsetsAt + i * 4, b.n - dataStart);
    const utf8 = enc.encode(s);
    writeLen(b, s.length); // character count (UTF-16 units; ASCII here)
    writeLen(b, utf8.length); // byte count
    b.bytes(utf8);
    b.u8(0);
  });
  b.align4();
  b.patch32(sizeAt, b.n);
  return b.take();
}

// UTF-8 pool length prefix: one byte, or two with the high bit set for >=128.
function writeLen(b, n) {
  if (n > 0x7f) b.u8(((n >> 8) & 0x7f) | 0x80);
  b.u8(n & 0xff);
}

/** Builds resources.arsc. Returns Uint8Array. */
export function buildArsc(packageName = PACKAGE) {
  const valueStrings = [ICON_PATH];
  const typeStrings = ['mipmap'];
  const keyStrings = ['icon'];

  // ---- package chunk (with its type/key pools, typeSpec and type)
  const pkg = new Buf();
  pkg.u16(0x0200); // RES_TABLE_PACKAGE_TYPE
  pkg.u16(0x0120); // headerSize (288)
  const pkgSizeAt = pkg.n;
  pkg.u32(0); // size (patched)
  pkg.u32(PACKAGE_ID);
  // package name: 128 UTF-16 code units, NUL-padded
  for (let i = 0; i < 128; i++) pkg.u16(i < packageName.length ? packageName.charCodeAt(i) : 0);
  const typeStringsAt = pkg.n;
  pkg.u32(0); // typeStrings offset (patched)
  pkg.u32(typeStrings.length); // lastPublicType
  const keyStringsAt = pkg.n;
  pkg.u32(0); // keyStrings offset (patched)
  pkg.u32(keyStrings.length); // lastPublicKey
  pkg.u32(0); // typeIdOffset
  // type string pool
  pkg.patch32(typeStringsAt, pkg.n - 0);
  pkg.bytes(stringPool(typeStrings));
  pkg.patch32(keyStringsAt, pkg.n - 0);
  pkg.bytes(stringPool(keyStrings));

  // typeSpec chunk (one type: mipmap, id 1)
  const entryCount = 1;
  pkg.u16(0x0202); // RES_TABLE_TYPE_SPEC_TYPE
  pkg.u16(0x0010); // headerSize (16)
  pkg.u32(16 + entryCount * 4); // size
  pkg.u8(1); // type id
  pkg.u8(0); // res0
  pkg.u16(0); // res1
  pkg.u32(entryCount);
  pkg.u32(0); // spec flags for entry 0

  // type chunk (default config, one entry)
  const CONFIG_SIZE = 28;
  const typeHeaderSize = 8 + 4 + 4 + 4 + CONFIG_SIZE; // = 48
  const typeChunkAt = pkg.n;
  pkg.u16(0x0201); // RES_TABLE_TYPE_TYPE
  pkg.u16(typeHeaderSize);
  const typeSizeAt = pkg.n;
  pkg.u32(0); // size (patched)
  pkg.u8(1); // type id
  pkg.u8(0); // res0
  pkg.u16(0); // res1
  pkg.u32(entryCount);
  const entriesStartAt = pkg.n;
  pkg.u32(0); // entriesStart (patched)
  // ResTable_config (size-prefixed, all-zero = default/any)
  pkg.u32(CONFIG_SIZE);
  for (let i = 0; i < CONFIG_SIZE - 4; i++) pkg.u8(0);
  // entry offset array
  pkg.u32(0); // entry 0 at offset 0
  const entriesStart = pkg.n - typeChunkAt;
  pkg.patch32(entriesStartAt, entriesStart);
  // entry: ResTable_entry + Res_value (TYPE_STRING -> value pool index 0)
  pkg.u16(0x0008); // entry size
  pkg.u16(0x0000); // flags
  pkg.u32(0); // key index ("icon")
  pkg.u16(0x0008); // Res_value size
  pkg.u8(0); // res0
  pkg.u8(0x03); // TYPE_STRING
  pkg.u32(0); // data: value string index 0 (ICON_PATH)
  pkg.patch32(typeSizeAt, pkg.n - typeChunkAt);
  pkg.patch32(pkgSizeAt, pkg.n);

  // ---- global value string pool
  const globalPool = stringPool(valueStrings);
  const pkgBytes = pkg.take();

  // ---- table header
  const out = new Buf();
  out.u16(0x0002); // RES_TABLE_TYPE
  out.u16(0x000c); // headerSize (12)
  out.u32(12 + globalPool.length + pkgBytes.length); // size
  out.u32(1); // packageCount
  out.bytes(globalPool);
  out.bytes(pkgBytes);
  return out.take();
}
