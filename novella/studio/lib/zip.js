// Minimal ZIP writer/reader (store + deflate) built on the browser's
// CompressionStream. Large files are streamed so phones don't run out of memory.
// Also used to build Android APKs (supports 4-byte alignment like zipalign).

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes, crc = 0) {
  let c = ~crc >>> 0;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

const enc = new TextEncoder();
const DOS_TIME = 0; // 00:00:00
const DOS_DATE = ((2020 - 1980) << 9) | (1 << 5) | 1; // 2020-01-01, fixed for reproducible builds
const ALIGN_EXTRA_ID = 0xd935; // same extra field id that Android's zipalign/apksigner use

export function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  if (typeof data === 'string') return enc.encode(data);
  throw new TypeError('Unsupported data');
}

async function streamToBlob(stream) {
  return new Response(stream).blob();
}

/** Deflates bytes (raw deflate, as used in ZIP). */
export async function deflateRaw(bytes) {
  const cs = new CompressionStream('deflate-raw');
  const blob = await streamToBlob(new Blob([bytes]).stream().pipeThrough(cs));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function inflateRaw(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const blob = await streamToBlob(new Blob([bytes]).stream().pipeThrough(ds));
  return new Uint8Array(await blob.arrayBuffer());
}

const canCompress = typeof CompressionStream !== 'undefined';

export class ZipWriter {
  constructor() {
    this.parts = [];
    this.entries = [];
    this.offset = 0;
  }

  _push(part) {
    this.parts.push(part);
    this.offset += part.size != null ? part.size : part.length;
  }

  /**
   * Adds a file. data: Uint8Array | ArrayBuffer | string | Blob
   * opts: { method: 'deflate' | 'store', align: 0 | 4 | 4096 }
   */
  async add(name, data, opts = {}) {
    let method = opts.method === 'store' || !canCompress ? 0 : 8;
    let crc;
    let usize;
    let payload;
    if (typeof Blob !== 'undefined' && data instanceof Blob) {
      usize = data.size;
      if (method === 0) {
        crc = 0;
        const reader = data.stream().getReader();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          crc = crc32(value, crc);
        }
        payload = data;
      } else {
        let c = 0;
        const counter = new TransformStream({
          transform(chunk, ctl) {
            c = crc32(chunk, c);
            ctl.enqueue(chunk);
          },
        });
        payload = await streamToBlob(data.stream().pipeThrough(counter).pipeThrough(new CompressionStream('deflate-raw')));
        crc = c;
        if (payload.size >= usize) {
          method = 0;
          payload = data;
        }
      }
    } else {
      const bytes = toBytes(data);
      usize = bytes.length;
      crc = crc32(bytes);
      payload = bytes;
      if (method === 8) {
        const z = await deflateRaw(bytes);
        if (z.length < bytes.length) payload = z;
        else method = 0;
      }
    }
    const csize = payload.size != null ? payload.size : payload.length;
    const nameBytes = enc.encode(name);
    let extra = new Uint8Array(0);
    if (method === 0 && opts.align) {
      const dataStart = this.offset + 30 + nameBytes.length;
      let pad = (opts.align - ((dataStart + 6) % opts.align)) % opts.align;
      extra = new Uint8Array(6 + pad);
      const dv = new DataView(extra.buffer);
      dv.setUint16(0, ALIGN_EXTRA_ID, true);
      dv.setUint16(2, 2 + pad, true);
      dv.setUint16(4, opts.align, true);
    }
    const header = new Uint8Array(30 + nameBytes.length + extra.length);
    const dv = new DataView(header.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 0x0800, true);
    dv.setUint16(8, method, true);
    dv.setUint16(10, DOS_TIME, true);
    dv.setUint16(12, DOS_DATE, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, csize, true);
    dv.setUint32(22, usize, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, extra.length, true);
    header.set(nameBytes, 30);
    header.set(extra, 30 + nameBytes.length);
    const offset = this.offset;
    this._push(header);
    this._push(payload);
    this.entries.push({ name, nameBytes, method, crc, csize, usize, offset, dataOffset: offset + header.length });
  }

  /** Writes the central directory. Returns { blob, size, cdOffset, cdSize, eocdOffset } */
  finish(type = 'application/zip') {
    const cdOffset = this.offset;
    const chunks = [];
    for (const e of this.entries) {
      const c = new Uint8Array(46 + e.nameBytes.length);
      const dv = new DataView(c.buffer);
      dv.setUint32(0, 0x02014b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 20, true);
      dv.setUint16(8, 0x0800, true);
      dv.setUint16(10, e.method, true);
      dv.setUint16(12, DOS_TIME, true);
      dv.setUint16(14, DOS_DATE, true);
      dv.setUint32(16, e.crc, true);
      dv.setUint32(20, e.csize, true);
      dv.setUint32(24, e.usize, true);
      dv.setUint16(28, e.nameBytes.length, true);
      dv.setUint32(42, e.offset, true);
      c.set(e.nameBytes, 46);
      chunks.push(c);
    }
    const cdSize = chunks.reduce((n, c) => n + c.length, 0);
    for (const c of chunks) this._push(c);
    const eocd = new Uint8Array(22);
    const dv = new DataView(eocd.buffer);
    dv.setUint32(0, 0x06054b50, true);
    dv.setUint16(8, this.entries.length, true);
    dv.setUint16(10, this.entries.length, true);
    dv.setUint32(12, cdSize, true);
    dv.setUint32(16, cdOffset, true);
    const eocdOffset = this.offset;
    this._push(eocd);
    return { blob: new Blob(this.parts, { type }), parts: this.parts, size: this.offset, cdOffset, cdSize, eocdOffset, entries: this.entries };
  }
}

/** Reads a ZIP (Blob or Uint8Array). Returns { entries, has(name), bytes(name), text(name), blob(name) } */
export async function readZip(input) {
  const blob = input instanceof Blob ? input : new Blob([toBytes(input)]);
  const size = blob.size;
  const tailLen = Math.min(size, 65557);
  const tail = new Uint8Array(await blob.slice(size - tailLen).arrayBuffer());
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 0x05 && tail[i + 3] === 0x06) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('This is not a valid ZIP file');
  const edv = new DataView(tail.buffer, eocd);
  const count = edv.getUint16(10, true);
  const cdSize = edv.getUint32(12, true);
  const cdOffset = edv.getUint32(16, true);
  const cd = new Uint8Array(await blob.slice(cdOffset, cdOffset + cdSize).arrayBuffer());
  const dv = new DataView(cd.buffer);  const dec = new TextDecoder();
  const entries = [];
  let p = 0;
  for (let i = 0; i < count && p + 46 <= cd.length; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('This ZIP file is damaged');
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    entries.push({
      name: dec.decode(cd.subarray(p + 46, p + 46 + nameLen)),
      method: dv.getUint16(p + 10, true),
      crc: dv.getUint32(p + 16, true),
      csize: dv.getUint32(p + 20, true),
      usize: dv.getUint32(p + 24, true),
      offset: dv.getUint32(p + 42, true),
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  const byName = new Map(entries.map((e) => [e.name, e]));

  async function bytes(name) {
    const e = byName.get(name);
    if (!e) throw new Error('Missing file in ZIP: ' + name);
    const head = new DataView(await blob.slice(e.offset, e.offset + 30).arrayBuffer());
    if (head.getUint32(0, true) !== 0x04034b50) throw new Error('This ZIP file is damaged');
    const start = e.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    const raw = new Uint8Array(await blob.slice(start, start + e.csize).arrayBuffer());
    if (e.method === 0) return raw;
    if (e.method === 8) return inflateRaw(raw);
    throw new Error('Unsupported compression in ZIP: ' + name);
  }

  return {
    entries,
    has: (name) => byName.has(name),
    bytes,
    text: async (name) => dec.decode(await bytes(name)),
    blob: async (name, type = '') => new Blob([await bytes(name)], { type }),
  };
}
