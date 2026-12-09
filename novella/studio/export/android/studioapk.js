// Packages the Studio itself as an Android app (used by tools/build-studio-apk).
import { ZipWriter } from '../../lib/zip.js';
import { Database } from '../../lib/db.js';
import { getSigningKey } from './keys.js';
import { buildPlayerDex } from './player.js';
import { buildManifest } from './axml.js';
import { buildArsc, ICON_PATH, ICON_RES_ID } from './arsc.js';
import { buildSelfSignedCert } from './asn1.js';
import { signApkV2 } from './sign.js';

export async function buildStudioApk(paths, iconBlob) {
  const project = { title: 'Novella Studio', version: '0.2', settings: { width: 1080, height: 1920, android: { appName: 'Novella Studio', packageId: 'com.novella.studio', versionCode: 2, versionName: '0.2', orientation: 'auto', internet: false } } };
  const zip = new ZipWriter();
  await zip.add('AndroidManifest.xml', buildManifest(project, ICON_RES_ID), { method: 'store', align: 4 });
  await zip.add('classes.dex', await buildPlayerDex(), { method: 'store', align: 4 });
  await zip.add('resources.arsc', buildArsc(project.settings.android.packageId), { method: 'store', align: 4 });
  await zip.add(ICON_PATH, iconBlob, { method: 'store', align: 4 });
  for (const p of paths) {
    const r = await fetch(p);
    if (!r.ok) throw new Error('missing ' + p);
    const target = 'assets/www/' + (p === 'index.html' ? 'index.html' : p);
    await zip.add(target, await r.blob(), /\.(png|jpe?g|webp|ogg|mp3|m4a|mp4|webm)$/i.test(p) ? { method: 'store', align: 4 } : { method: 'deflate' });
  }
  const { blob, cdOffset, eocdOffset } = zip.finish('application/vnd.android.package-archive');
  const db = await Database.open();
  const key = await getSigningKey(db, true);
  const cert = await buildSelfSignedCert(key.sign, key.publicKeySpki, { cn: 'Novella Studio', org: 'Novella' });
  const signed = await signApkV2(new Uint8Array(await blob.arrayBuffer()), cdOffset, eocdOffset, key, cert);
  return new Blob([signed], { type: 'application/vnd.android.package-archive' });
}
