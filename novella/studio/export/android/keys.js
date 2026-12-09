// The app signing key. Android only installs an update if it is signed with
// the same key as the installed app, so the key is generated once on this
// device and kept in IndexedDB. The user can back it up to a file to reuse it
// on another device.
const KEY = 'android:signingKey';
const ALGO = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const GEN = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };

async function spkiFromJwk(jwk) {
  const pub = { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true };
  const key = await crypto.subtle.importKey('jwk', pub, ALGO, true, ['verify']);
  return new Uint8Array(await crypto.subtle.exportKey('spki', key));
}

/**
 * Loads the signing key, creating one if asked. Returns:
 *   { privateKey, publicKeySpki, sign(bytes), isNew, created }
 * or null when none exists and create is false.
 */
export async function getSigningKey(db, create = false) {
  let rec = await db.getMeta(KEY);
  let isNew = false;
  if (!rec) {
    if (!create) return null;
    const pair = await crypto.subtle.generateKey(GEN, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    rec = { jwk, created: Date.now(), name: 'Novella signing key' };
    await db.setMeta(KEY, rec);
    isNew = true;
  }
  const privateKey = await crypto.subtle.importKey('jwk', rec.jwk, ALGO, false, ['sign']);
  const publicKeySpki = await spkiFromJwk(rec.jwk);
  return {
    privateKey,
    publicKeySpki,
    isNew,
    created: rec.created,
    sign: (bytes) => crypto.subtle.sign(ALGO, privateKey, bytes).then((b) => new Uint8Array(b)),
  };
}

/** A JSON backup of the signing key (keep it private!). */
export async function exportKeyBackup(db) {
  const rec = await db.getMeta(KEY);
  if (!rec) throw new Error('There is no signing key yet — build an APK first.');
  const json = JSON.stringify({ format: 'novella-signing-key', version: 1, created: rec.created, jwk: rec.jwk }, null, 2);
  return new Blob([json], { type: 'application/json' });
}

/** Restores a signing key from a backup file (or its text). */
export async function importKeyBackup(db, fileOrText) {
  const text = typeof fileOrText === 'string' ? fileOrText : await fileOrText.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not a valid signing-key backup.');
  }
  if (data.format !== 'novella-signing-key' || !data.jwk) throw new Error('That file is not a Novella signing-key backup.');
  // Validate the key imports before saving.
  await crypto.subtle.importKey('jwk', data.jwk, ALGO, false, ['sign']);
  await db.setMeta(KEY, { jwk: data.jwk, created: data.created || Date.now(), name: 'Imported signing key' });
}

export async function hasSigningKey(db) {
  return !!(await db.getMeta(KEY));
}
