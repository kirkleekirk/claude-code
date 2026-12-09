// Tests for the in-browser Android APK builder: DEX, binary manifest,
// resource table and APK Signature Scheme v2. These run under `node --test`
// (WebCrypto, Blob and CompressionStream are all available there).
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import { buildPlayerDex } from '../studio/export/android/player.js';
import { buildManifest } from '../studio/export/android/axml.js';
import { buildArsc, ICON_RES_ID, ICON_PATH, PACKAGE_ID } from '../studio/export/android/arsc.js';
import { buildSelfSignedCert } from '../studio/export/android/asn1.js';
import { signApkV2, apkDigest } from '../studio/export/android/sign.js';
import { ZipWriter, readZip } from '../studio/lib/zip.js';

const u32 = (b, p) => b[p] | (b[p + 1] << 8) | (b[p + 2] << 16) | (b[p + 3] << 24 >>> 0);
const adler32 = (b, s) => {
  let a = 1, c = 0;
  for (let i = s; i < b.length; i++) {
    a = (a + b[i]) % 65521;
    c = (c + a) % 65521;
  }
  return ((c << 16) | a) >>> 0;
};

test('DEX: valid header, signatures and the four player classes', async () => {
  const dex = await buildPlayerDex();
  assert.deepEqual([...dex.subarray(0, 8)], [0x64, 0x65, 0x78, 0x0a, 0x30, 0x33, 0x35, 0x00], 'magic');
  const sha = new Uint8Array(crypto.createHash('sha1').update(dex.subarray(32)).digest());
  assert.ok(sha.every((v, i) => v === dex[12 + i]), 'SHA-1 signature');
  assert.equal(adler32(dex, 12) >>> 0, u32(dex, 8) >>> 0, 'adler32 checksum');
  assert.equal(u32(dex, 32), dex.length, 'file size');
  assert.equal(u32(dex, 96), 4, 'class count');

  // string pool should contain our class names and the JS bridge name
  const strN = u32(dex, 56), strOff = u32(dex, 60);
  const strings = [];
  for (let i = 0; i < strN; i++) {
    let p = u32(dex, strOff + i * 4);
    let len = 0, shift = 0, byte;
    do { byte = dex[p++]; len |= (byte & 0x7f) << shift; shift += 7; } while (byte & 0x80);
    strings.push(Buffer.from(dex.subarray(p, p + len)).toString('utf8'));
  }
  for (const s of ['Lcom/novella/player/MainActivity;', 'Lcom/novella/player/Bridge;', 'NovellaAndroid', 'shouldInterceptRequest', 'onBackPressed']) {
    assert.ok(strings.includes(s), 'string pool has ' + s);
  }
});

test('manifest: decodes to the expected package, SDK and launcher activity', () => {
  const project = { title: 'Game', settings: { width: 1920, height: 1080, android: { appName: 'My Game', packageId: 'com.example.mygame', versionCode: 5, versionName: '2.0', orientation: 'landscape', internet: true } } };
  const bytes = buildManifest(project, ICON_RES_ID);
  assert.equal(bytes[0] | (bytes[1] << 8), 0x0003, 'RES_XML type');
  assert.equal(u32(bytes, 4), bytes.length, 'declared size matches');

  // collect strings + attribute values by walking the chunks
  let p = 8, strings = [], text = '';
  const attrs = {};
  while (p < bytes.length) {
    const type = bytes[p] | (bytes[p + 1] << 8);
    const size = u32(bytes, p + 4);
    if (type === 0x0001) {
      const count = u32(bytes, p + 8), stringsStart = u32(bytes, p + 20);
      for (let i = 0; i < count; i++) {
        let q = p + stringsStart + u32(bytes, p + 28 + i * 4);
        const n = bytes[q] | (bytes[q + 1] << 8);
        let s = '';
        for (let k = 0; k < n; k++) s += String.fromCharCode(bytes[q + 2 + k * 2] | (bytes[q + 3 + k * 2] << 8));
        strings.push(s);
      }
    } else if (type === 0x0102) {
      const name = strings[u32(bytes, p + 20)];
      text += '<' + name + '>';
      const count = bytes[p + 28] | (bytes[p + 29] << 8);
      let ap = p + 36;
      for (let i = 0; i < count; i++) {
        const nm = strings[u32(bytes, ap + 4)];
        const vt = bytes[ap + 8 + 7], vd = u32(bytes, ap + 8 + 8);
        attrs[name + '.' + nm] = vt === 0x03 ? strings[vd] : vt === 0x12 ? !!vd : vd;
        ap += 20;
      }
    }
    p += size;
  }
  assert.ok(text.includes('<manifest>') && text.includes('<application>') && text.includes('<activity>') && text.includes('<intent-filter>'), 'structure');
  assert.equal(attrs['manifest.package'], 'com.example.mygame');
  assert.equal(attrs['manifest.versionCode'], 5);
  assert.equal(attrs['uses-sdk.minSdkVersion'], 24);
  assert.equal(attrs['uses-sdk.targetSdkVersion'], 35);
  assert.equal(attrs['activity.name'], 'com.novella.player.MainActivity');
  assert.equal(attrs['activity.exported'], true);
  assert.equal(attrs['activity.screenOrientation'], 0, 'landscape -> 0');
  assert.ok('uses-permission.name' in attrs, 'INTERNET permission present when enabled');
});

test('resources.arsc: @mipmap/icon resolves to the icon file path', () => {
  const b = buildArsc();
  assert.equal(b[0] | (b[1] << 8), 0x0002, 'RES_TABLE type');
  assert.equal(u32(b, 4), b.length, 'size');
  // global value pool is the first sub-chunk; it must contain ICON_PATH
  const poolStart = 12;
  const count = u32(b, poolStart + 8), stringsStart = u32(b, poolStart + 20);
  let q = poolStart + stringsStart + u32(b, poolStart + 28);
  // UTF-8 pool: char-len, byte-len, then bytes
  let cc = b[q++]; if (cc & 0x80) cc = ((cc & 0x7f) << 8) | b[q++];
  let bc = b[q++]; if (bc & 0x80) bc = ((bc & 0x7f) << 8) | b[q++];
  assert.equal(Buffer.from(b.subarray(q, q + bc)).toString('utf8'), ICON_PATH);
  assert.equal(ICON_RES_ID, (PACKAGE_ID << 24) | (1 << 16) | 0);
});

test('certificate: builds a self-signed X.509 whose signature verifies', async () => {
  const ALGO = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const pair = await crypto.webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const spki = new Uint8Array(await crypto.webcrypto.subtle.exportKey('spki', pair.publicKey));
  const sign = (b) => crypto.webcrypto.subtle.sign(ALGO, pair.privateKey, b).then((x) => new Uint8Array(x));
  const cert = await buildSelfSignedCert(sign, spki, { cn: 'Test', org: 'Novella' });
  // Outer SEQUENCE spanning the whole cert
  assert.equal(cert[0], 0x30, 'DER SEQUENCE');
  // re-extract TBS and signature and verify
  // (parse minimally: cert = SEQ { tbs, sigAlg, bitString }; just verify the whole thing with openssl-style check via WebCrypto)
  // Rebuild: find the three top-level elements
  const parse = (buf, off) => {
    let p = off + 1, len = buf[p++];
    if (len & 0x80) { let n = len & 0x7f; len = 0; while (n--) len = (len << 8) | buf[p++]; }
    return { tag: buf[off], start: off, headerEnd: p, end: p + len };
  };
  const outer = parse(cert, 0);
  const tbs = parse(cert, outer.headerEnd);
  const sigAlg = parse(cert, tbs.end);
  const sigBit = parse(cert, sigAlg.end);
  const signature = cert.subarray(sigBit.headerEnd + 1, sigBit.end); // skip unused-bits byte
  const ok = await crypto.webcrypto.subtle.verify(ALGO, pair.publicKey, signature, cert.subarray(tbs.start, tbs.end));
  assert.ok(ok, 'certificate self-signature verifies');
});

test('APK Signature Scheme v2: digest + RSA signature verify against the archive', async () => {
  const ALGO = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const pair = await crypto.webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const publicKeySpki = new Uint8Array(await crypto.webcrypto.subtle.exportKey('spki', pair.publicKey));
  const key = { publicKeySpki, sign: (b) => crypto.webcrypto.subtle.sign(ALGO, pair.privateKey, b).then((x) => new Uint8Array(x)) };

  const zip = new ZipWriter();
  await zip.add('AndroidManifest.xml', buildManifest({ title: 'G', settings: { width: 1280, height: 720, android: { appName: 'G', versionCode: 1, versionName: '1.0', orientation: 'auto', internet: false } } }, ICON_RES_ID), { method: 'store', align: 4 });
  await zip.add('classes.dex', await buildPlayerDex(), { method: 'store', align: 4 });
  await zip.add('resources.arsc', buildArsc(), { method: 'store', align: 4 });
  await zip.add('assets/www/index.html', '<!doctype html><title>g</title>', { method: 'deflate' });
  const fin = zip.finish();
  const zipBytes = new Uint8Array(await fin.blob.arrayBuffer());

  const cert = await buildSelfSignedCert(key.sign, publicKeySpki, { cn: 'G', org: 'Novella' });
  const signed = await signApkV2(zipBytes, fin.cdOffset, fin.eocdOffset, key, cert);

  // locate EOCD + signing block
  let eo = signed.length - 22;
  while (eo >= 0 && u32(signed, eo) !== 0x06054b50) eo--;
  const cdOffset = u32(signed, eo + 16);
  assert.equal(Buffer.from(signed.subarray(cdOffset - 16, cdOffset)).toString('latin1'), 'APK Sig Block 42', 'magic');

  // find v2 pair
  const u64 = (p) => u32(signed, p) + u32(signed, p + 4) * 0x100000000;
  const blockStart = cdOffset - 8 - u64(cdOffset - 24);
  let p = blockStart + 8, v2 = null;
  while (p < cdOffset - 24) {
    const len = u64(p);
    if (u32(signed, p + 8) === 0x7109871a) v2 = p + 12;
    p += 8 + len;
  }
  assert.ok(v2, 'v2 block present');

  const sub = (off) => { const n = u32(signed, off); return { data: signed.subarray(off + 4, off + 4 + n), end: off + 4 + n }; };
  const signers = sub(v2);
  const base = signers.data.byteOffset - signed.byteOffset;
  const signer = sub(base);
  const sOff = signer.data.byteOffset - signed.byteOffset;
  const signedData = sub(sOff);
  const signaturesBlock = sub(signedData.end);
  const publicKey = sub(signaturesBlock.end);
  assert.equal(Buffer.compare(Buffer.from(publicKey.data), Buffer.from(publicKeySpki)), 0, 'embedded public key');

  // recompute digest and compare with the one in signed-data
  const section1 = signed.subarray(0, blockStart);
  const section3 = signed.subarray(cdOffset, eo);
  const section4 = signed.slice(eo);
  section4[16] = blockStart & 0xff; section4[17] = (blockStart >>> 8) & 0xff; section4[18] = (blockStart >>> 16) & 0xff; section4[19] = (blockStart >>> 24) & 0xff;
  const digest = await apkDigest([section1, section3, section4]);
  const digestsBlock = sub(signedData.data.byteOffset - signed.byteOffset);
  const d0 = sub(digestsBlock.data.byteOffset - signed.byteOffset);
  const embedded = sub(d0.data.byteOffset - signed.byteOffset + 4).data; // skip u32 algo id
  assert.equal(Buffer.compare(Buffer.from(digest), Buffer.from(embedded)), 0, 'embedded digest equals archive digest');

  // verify RSA signature over signed-data
  const sig0 = sub(signaturesBlock.data.byteOffset - signed.byteOffset);
  const signature = sub(sig0.data.byteOffset - signed.byteOffset + 4).data; // skip algo id
  const ok = await crypto.webcrypto.subtle.verify(ALGO, pair.publicKey, signature, signedData.data);
  assert.ok(ok, 'v2 signature verifies');

  const z = await readZip(signed);
  assert.ok(z.has('classes.dex') && z.has('AndroidManifest.xml'), 'still a valid APK/ZIP');
});
