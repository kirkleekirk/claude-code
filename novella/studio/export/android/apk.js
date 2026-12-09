// Builds a complete, installable Android APK entirely in the browser:
// the game's web files go into assets/, a tiny WebView host app provides
// classes.dex, and the archive is signed with APK Signature Scheme v2.
//
// This needs no Android SDK, no server and no computer — it runs on the phone.
import { ZipWriter } from '../../lib/zip.js';
import { isValidPackageId } from '../../project.js';
import { collectGame, engineSources, gameScript, playerHtml } from '../bundle.js';
import { appIcon } from '../web.js';
import { buildPlayerDex } from './player.js';
import { buildManifest } from './axml.js';
import { buildArsc, ICON_PATH, ICON_RES_ID } from './arsc.js';
import { buildSelfSignedCert } from './asn1.js';
import { signApkV2 } from './sign.js';

// Already-compressed formats are stored as-is (deflate would only waste CPU).
const STORED = /^(png|jpe?g|webp|gif|avif|mp3|ogg|oga|opus|m4a|aac|mp4|webm|m4v|mov|woff2?)$/i;

/**
 * Builds a signed APK. key comes from getSigningKey(db, true).
 * onProgress(message, fraction) reports progress for the UI.
 * Returns a Blob (application/vnd.android.package-archive).
 */
export async function buildApk(store, project, key, onProgress) {
  const step = (msg, frac) => onProgress && onProgress(msg, frac);
  const packageId = project.settings.android.packageId;
  if (!isValidPackageId(packageId)) throw new Error('The app ID "' + (packageId || '') + '" is not valid. Set it in Settings → Android app.');

  step('Preparing the game', 0.04);
  const engine = await engineSources();
  const { data, files } = await collectGame(store, project, 'files', (i, n, name) => step('Adding ' + name, 0.06 + 0.22 * (i / Math.max(1, n))));
  const indexHtml = playerHtml(project, { pwa: false });

  step('Building the app', 0.34);
  const [dex, iconBlob] = await Promise.all([buildPlayerDex(), appIcon(store, project, 512, { background: '#0b0b12', padding: 0.08 })]);
  const manifest = buildManifest(project, ICON_RES_ID);
  const arsc = buildArsc(packageId);

  step('Packaging', 0.55);
  const zip = new ZipWriter();
  // Things the OS reads directly (kept uncompressed and 4-byte aligned).
  await zip.add('AndroidManifest.xml', manifest, { method: 'store', align: 4 });
  await zip.add('classes.dex', dex, { method: 'store', align: 4 });
  await zip.add('resources.arsc', arsc, { method: 'store', align: 4 });
  await zip.add(ICON_PATH, iconBlob, { method: 'store', align: 4 });
  // The game, served to the WebView from assets/www via the virtual origin.
  await zip.add('assets/www/index.html', indexHtml, { method: 'deflate' });
  await zip.add('assets/www/novella.js', engine.js, { method: 'deflate' });
  await zip.add('assets/www/novella.css', engine.css, { method: 'deflate' });
  await zip.add('assets/www/game.js', gameScript(data), { method: 'deflate' });
  for (const f of files) {
    await zip.add('assets/www/' + f.path, f.blob, STORED.test(f.ext || '') ? { method: 'store', align: 4 } : { method: 'deflate' });
  }
  const { blob, cdOffset, eocdOffset } = zip.finish('application/vnd.android.package-archive');
  const zipBytes = new Uint8Array(await blob.arrayBuffer());

  step('Signing the app', 0.9);
  const cn = (project.settings.android.appName || project.title || 'Novella Game').slice(0, 64);
  const certDer = await buildSelfSignedCert(key.sign, key.publicKeySpki, { cn, org: 'Novella' });
  const signed = await signApkV2(zipBytes, cdOffset, eocdOffset, key, certDer);

  step('Finished', 1);
  return new Blob([signed], { type: 'application/vnd.android.package-archive' });
}
