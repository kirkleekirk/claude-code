// APK Signature Scheme v2. The signature lives in an "APK Signing Block"
// inserted between the ZIP entries and the Central Directory, and protects the
// whole archive. Without it, Android 7+ refuses to install the app.
//
// Reference: https://source.android.com/docs/security/features/apksigning/v2

const MAGIC = new TextEncoder().encode('APK Sig Block 42'); // 16 bytes
const BLOCK_ID = 0x7109871a; // v2 signature
const ALGO_SHA256_RSA = 0x0103; // RSASSA-PKCS1-v1.5 with SHA-256
const CHUNK = 1024 * 1024;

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
function u32le(n) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n >>> 0, true);
  return b;
}
function u64le(n) {
  const b = new Uint8Array(8);
  const dv = new DataView(b.buffer);
  dv.setUint32(0, n % 0x100000000, true);
  dv.setUint32(4, Math.floor(n / 0x100000000), true);
  return b;
}
function writeU32(arr, off, v) {
  arr[off] = v & 0xff;
  arr[off + 1] = (v >>> 8) & 0xff;
  arr[off + 2] = (v >>> 16) & 0xff;
  arr[off + 3] = (v >>> 24) & 0xff;
}
/** length-prefixed bytes. */
function lp(bytes) {
  return concat([u32le(bytes.length), bytes]);
}
const sha256 = async (bytes) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));

/** The chunked APK digest over sections 1 (entries), 3 (central dir), 4 (EOCD). */
async function apkDigest(sections) {
  const chunks = [];
  for (const sec of sections) {
    for (let off = 0; off < sec.length; off += CHUNK) chunks.push(sec.subarray(off, Math.min(off + CHUNK, sec.length)));
  }
  const digests = new Uint8Array(chunks.length * 32);
  for (let i = 0; i < chunks.length; i++) {
    const prefix = new Uint8Array(5);
    prefix[0] = 0xa5;
    writeU32(prefix, 1, chunks[i].length);
    digests.set(await sha256(concat([prefix, chunks[i]])), i * 32);
  }
  const top = new Uint8Array(5 + digests.length);
  top[0] = 0x5a;
  writeU32(top, 1, chunks.length);
  top.set(digests, 5);
  return sha256(top);
}

/**
 * Signs the finished (unsigned) ZIP bytes of an APK.
 *   zipBytes   — the full archive (entries + central directory + EOCD)
 *   cdOffset   — byte offset of the central directory
 *   eocdOffset — byte offset of the end-of-central-directory record
 *   key        — from getSigningKey(): { sign(bytes), publicKeySpki }
 *   certDer    — the signer's X.509 certificate (DER)
 * Returns the signed APK bytes.
 */
export async function signApkV2(zipBytes, cdOffset, eocdOffset, key, certDer) {
  const section1 = zipBytes.subarray(0, cdOffset);
  const section3 = zipBytes.subarray(cdOffset, eocdOffset);
  const section4 = zipBytes.slice(eocdOffset); // copy — EOCD is tiny

  // The EOCD's "central directory offset" must, for the digest, point at where
  // the signing block will sit — which is exactly the current cdOffset.
  const digest = await apkDigest([section1, section3, section4]);

  // signed data: digests, certificates, (no) additional attributes
  const digestsBlock = lp(concat([u32le(ALGO_SHA256_RSA), lp(digest)]));
  const certsBlock = lp(certDer);
  const attrsBlock = new Uint8Array(0);
  const signedData = concat([lp(digestsBlock), lp(certsBlock), lp(attrsBlock)]);

  const signature = await key.sign(signedData);
  const signaturesBlock = lp(concat([u32le(ALGO_SHA256_RSA), lp(signature)]));
  const publicKeyBlock = key.publicKeySpki;

  const signer = concat([lp(signedData), lp(signaturesBlock), lp(publicKeyBlock)]);
  const v2Value = lp(lp(signer)); // length-prefixed sequence of length-prefixed signers

  const pair = concat([u64le(4 + v2Value.length), u32le(BLOCK_ID), v2Value]);
  const sizeExcludingFirst = pair.length + 8 + 16; // trailing size + magic
  const block = concat([u64le(sizeExcludingFirst), pair, u64le(sizeExcludingFirst), MAGIC]);

  // Re-point the real EOCD at the central directory's new location.
  const eocd = section4.slice();
  writeU32(eocd, 16, cdOffset + block.length);

  return concat([section1, block, section3, eocd]);
}

export { apkDigest };
