// A small ASN.1 DER encoder, just enough to build a self-signed X.509
// certificate for signing APKs. Android requires every APK to carry a
// certificate; since the key is generated on the device, we mint the cert here.

const enc = new TextEncoder();

function concat(arrays) {
  let len = 0;
  for (const a of arrays) len += a.length;
  const out = new Uint8Array(len);
  let p = 0;
  for (const a of arrays) {
    out.set(a, p);
    p += a.length;
  }
  return out;
}

/** DER length octets for a content of the given length. */
function lenBytes(n) {
  if (n < 0x80) return Uint8Array.of(n);
  const bytes = [];
  let v = n;
  while (v > 0) {
    bytes.unshift(v & 0xff);
    v >>>= 8;
  }
  return Uint8Array.of(0x80 | bytes.length, ...bytes);
}

/** A TLV with the given tag byte and content. */
function tlv(tag, content) {
  return concat([Uint8Array.of(tag), lenBytes(content.length), content]);
}

export const der = {
  raw: (bytes) => bytes,
  seq: (...parts) => tlv(0x30, concat(parts)),
  set: (...parts) => tlv(0x31, concat(parts)),
  int: (bytes) => {
    // bytes: unsigned big-endian. Trim leading zeros, keep one if high bit set.
    let b = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
    let i = 0;
    while (i < b.length - 1 && b[i] === 0) i++;
    b = b.subarray(i);
    if (b[0] & 0x80) b = concat([Uint8Array.of(0), b]);
    return tlv(0x02, b);
  },
  intVal: (n) => {
    const bytes = [];
    let v = n;
    do {
      bytes.unshift(v & 0xff);
      v = Math.floor(v / 256);
    } while (v > 0);
    if (bytes[0] & 0x80) bytes.unshift(0);
    return tlv(0x02, Uint8Array.from(bytes));
  },
  null: () => Uint8Array.of(0x05, 0x00),
  oid: (str) => {
    const parts = str.split('.').map(Number);
    const first = 40 * parts[0] + parts[1];
    const body = [first];
    for (let i = 2; i < parts.length; i++) {
      let v = parts[i];
      const stack = [v & 0x7f];
      v = Math.floor(v / 128);
      while (v > 0) {
        stack.unshift((v & 0x7f) | 0x80);
        v = Math.floor(v / 128);
      }
      body.push(...stack);
    }
    return tlv(0x06, Uint8Array.from(body));
  },
  bitString: (bytes) => tlv(0x03, concat([Uint8Array.of(0), bytes])),
  octetString: (bytes) => tlv(0x04, bytes),
  utf8: (str) => tlv(0x0c, enc.encode(str)),
  printable: (str) => tlv(0x13, enc.encode(str)),
  utcTime: (date) => tlv(0x17, enc.encode(fmt(date, false))),
  genTime: (date) => tlv(0x18, enc.encode(fmt(date, true))),
  explicit: (tagNum, content) => tlv(0xa0 | tagNum, content),
};

function pad(n, w = 2) {
  return String(n).padStart(w, '0');
}
function fmt(date, generalized) {
  const y = date.getUTCFullYear();
  const s = (generalized ? y : y % 100) + pad(date.getUTCMonth() + 1) + pad(date.getUTCDate()) + pad(date.getUTCHours()) + pad(date.getUTCMinutes()) + pad(date.getUTCSeconds()) + 'Z';
  return generalized ? pad(y, 4) + s.slice(String(y).length) : s;
}

const OID_SHA256_RSA = '1.2.840.113549.1.1.11';
const OID_CN = '2.5.4.3';
const OID_O = '2.5.4.10';

function name(cn, o) {
  const rdn = (oid, value) => der.set(der.seq(der.oid(oid), der.utf8(value)));
  return der.seq(rdn(OID_CN, cn), rdn(OID_O, o));
}

function timeOf(date) {
  return date.getUTCFullYear() < 2050 ? der.utcTime(date) : der.genTime(date);
}

/**
 * Builds a self-signed X.509 certificate (DER) for the given key.
 * signer: async (tbsBytes) => signature bytes (RSASSA-PKCS1-v1.5 / SHA-256).
 * spkiDer: the SubjectPublicKeyInfo DER (from crypto.subtle.exportKey('spki')).
 */
export async function buildSelfSignedCert(signer, spkiDer, { cn = 'Novella', org = 'Novella', years = 30, serial } = {}) {
  const sigAlg = der.seq(der.oid(OID_SHA256_RSA), der.null());
  const notBefore = new Date(Date.now() - 24 * 3600 * 1000); // yesterday, for clock skew
  const notAfter = new Date(notBefore.getTime());
  notAfter.setUTCFullYear(notAfter.getUTCFullYear() + years);
  const serialBytes = serial || randomSerial();

  const tbs = der.seq(
    der.explicit(0, der.intVal(2)), // version v3
    der.int(serialBytes),
    sigAlg,
    name(cn, org),
    der.seq(timeOf(notBefore), timeOf(notAfter)),
    name(cn, org),
    spkiDer // SubjectPublicKeyInfo, already DER
  );
  const signature = new Uint8Array(await signer(tbs));
  return der.seq(tbs, sigAlg, der.bitString(signature));
}

function randomSerial() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[0] = (b[0] & 0x7f) | 0x40; // positive, non-trivial
  return b;
}
