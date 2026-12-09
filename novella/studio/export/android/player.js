// The player app's compiled code (classes.dex), assembled with DexBuilder.
//
// It is a tiny WebView host: a full-screen Activity that serves the exported
// game out of the APK's assets through a virtual origin and bridges the few
// hooks the engine calls (novellaBack / novellaPause / novellaResume, and
// NovellaAndroid.exit). The game itself — all the HTML, JS, art and audio —
// lives in assets/www and is identical to the web export.
//
// Four classes:
//   MainActivity  (extends Activity, implements Runnable for runOnUiThread→finish)
//   Bridge        (@JavascriptInterface host object, "NovellaAndroid")
//   Client        (WebViewClient: serves assets, opens external links in a browser)
//   BackCb        (ValueCallback: exits the app when the engine didn't eat Back)
import { DexBuilder, ACC } from './dex.js';

export const PACKAGE = 'com.novella.player';
export const MAIN_ACTIVITY = PACKAGE + '.MainActivity';
export const VIRTUAL_HOST = 'appassets.androidplatform.net';
export const START_URL = 'https://' + VIRTUAL_HOST + '/index.html';

const T = {
  activity: 'Landroid/app/Activity;',
  context: 'Landroid/content/Context;',
  bundle: 'Landroid/os/Bundle;',
  window: 'Landroid/view/Window;',
  view: 'Landroid/view/View;',
  webview: 'Landroid/webkit/WebView;',
  settings: 'Landroid/webkit/WebSettings;',
  client: 'Landroid/webkit/WebViewClient;',
  valueCb: 'Landroid/webkit/ValueCallback;',
  req: 'Landroid/webkit/WebResourceRequest;',
  res: 'Landroid/webkit/WebResourceResponse;',
  assets: 'Landroid/content/res/AssetManager;',
  uri: 'Landroid/net/Uri;',
  intent: 'Landroid/content/Intent;',
  stream: 'Ljava/io/InputStream;',
  object: 'Ljava/lang/Object;',
  string: 'Ljava/lang/String;',
  charseq: 'Ljava/lang/CharSequence;',
  runnable: 'Ljava/lang/Runnable;',
  urlconn: 'Ljava/net/URLConnection;',
  jsInterface: 'Landroid/webkit/JavascriptInterface;',
};

const MAIN = 'Lcom/novella/player/MainActivity;';
const BRIDGE = 'Lcom/novella/player/Bridge;';
const CLIENT = 'Lcom/novella/player/Client;';
const BACKCB = 'Lcom/novella/player/BackCb;';
const CHROME = 'Lcom/novella/player/Chrome;';
const WCC = 'Landroid/webkit/WebChromeClient;';
const FCP = 'Landroid/webkit/WebChromeClient$FileChooserParams;';
const CB_FIELD = MAIN + '->cb:' + T.valueCb;
const CHROME_ACT = CHROME + '->act:' + MAIN;

const WEB_FIELD = MAIN + '->web:' + T.webview;
const BRIDGE_ACT = BRIDGE + '->act:' + MAIN;
const CLIENT_ACT = CLIENT + '->act:' + MAIN;
const BACKCB_ACT = BACKCB + '->act:' + MAIN;

/** Builds classes.dex for the player app. Returns Promise<Uint8Array>. */
export function buildPlayerDex() {
  const dex = new DexBuilder();

  // ---------------------------------------------------------------- MainActivity
  const main = dex.defineClass({ name: MAIN, super: T.activity, interfaces: [T.runnable], access: ACC.PUBLIC, fields: [{ name: 'web', type: T.webview, access: ACC.PUBLIC }, { name: 'cb', type: T.valueCb, access: ACC.PUBLIC }] });

  main.method('<init>', '()V', ACC.PUBLIC | ACC.CONSTRUCTOR, {
    registers: 1,
    code: [
      ['invoke-direct', ['p0'], T.activity + '-><init>()V'],
      ['return-void'],
    ],
  });

  main.method('onCreate', '(' + T.bundle + ')V', ACC.PUBLIC, {
    registers: 6, // v0 web, v1 settings, v2/v3 scratch, p0 this, p1 bundle
    code: [
      ['invoke-super', ['p0', 'p1'], T.activity + '->onCreate(' + T.bundle + ')V'],
      // Full-screen window flag (immersive bars are applied in onWindowFocusChanged).
      ['invoke-virtual', ['p0'], T.activity + '->getWindow()' + T.window],
      ['move-result-object', ['v0']],
      ['const/16', ['v1'], 0x400], // WindowManager.LayoutParams.FLAG_FULLSCREEN
      ['invoke-virtual', ['v0', 'v1'], T.window + '->addFlags(I)V'],
      // WebView
      ['new-instance', ['v0'], T.webview],
      ['invoke-direct', ['v0', 'p0'], T.webview + '-><init>(' + T.context + ')V'],
      ['iput-object', ['v0', 'p0'], WEB_FIELD],
      // Settings: JS on, DOM storage on, autoplay allowed
      ['invoke-virtual', ['v0'], T.webview + '->getSettings()' + T.settings],
      ['move-result-object', ['v1']],
      ['const/4', ['v2'], 1],
      ['invoke-virtual', ['v1', 'v2'], T.settings + '->setJavaScriptEnabled(Z)V'],
      ['invoke-virtual', ['v1', 'v2'], T.settings + '->setDomStorageEnabled(Z)V'],
      ['const/4', ['v3'], 0],
      ['invoke-virtual', ['v1', 'v3'], T.settings + '->setMediaPlaybackRequiresUserGesture(Z)V'],
      // WebViewClient
      ['new-instance', ['v2'], CLIENT],
      ['invoke-direct', ['v2', 'p0'], CLIENT + '-><init>(' + MAIN + ')V'],
      ['invoke-virtual', ['v0', 'v2'], T.webview + '->setWebViewClient(' + T.client + ')V'],
      // File picker for <input type=file>
      ['new-instance', ['v2'], CHROME],
      ['invoke-direct', ['v2', 'p0'], CHROME + '-><init>(' + MAIN + ')V'],
      ['invoke-virtual', ['v0', 'v2'], T.webview + '->setWebChromeClient(' + WCC + ')V'],
      // JavaScript bridge
      ['new-instance', ['v2'], BRIDGE],
      ['invoke-direct', ['v2', 'p0'], BRIDGE + '-><init>(' + MAIN + ')V'],
      ['const-string', ['v3'], 'NovellaAndroid'],
      ['invoke-virtual', ['v0', 'v2', 'v3'], T.webview + '->addJavascriptInterface(' + T.object + T.string + ')V'],
      // Show it and load the game
      ['invoke-virtual', ['p0', 'v0'], T.activity + '->setContentView(' + T.view + ')V'],
      ['const-string', ['v2'], START_URL],
      ['invoke-virtual', ['v0', 'v2'], T.webview + '->loadUrl(' + T.string + ')V'],
      ['return-void'],
    ],
  });

  main.method('onWindowFocusChanged', '(Z)V', ACC.PUBLIC, {
    registers: 4, // v0 decor, v1 flags, p0 this, p1 hasFocus
    code: [
      ['invoke-super', ['p0', 'p1'], T.activity + '->onWindowFocusChanged(Z)V'],
      ['if-eqz', ['p1'], ':done'],
      ['invoke-virtual', ['p0'], T.activity + '->getWindow()' + T.window],
      ['move-result-object', ['v0']],
      ['invoke-virtual', ['v0'], T.window + '->getDecorView()' + T.view],
      ['move-result-object', ['v0']],
      // IMMERSIVE_STICKY|HIDE_NAVIGATION|FULLSCREEN|LAYOUT_STABLE|LAYOUT_HIDE_NAVIGATION|LAYOUT_FULLSCREEN
      ['const/16', ['v1'], 0x1706],
      ['invoke-virtual', ['v0', 'v1'], T.view + '->setSystemUiVisibility(I)V'],
      ':done',
      ['return-void'],
    ],
  });

  main.method('onPause', '()V', ACC.PUBLIC, {
    registers: 4,
    code: [
      ['invoke-super', ['p0'], T.activity + '->onPause()V'],
      ['iget-object', ['v0', 'p0'], WEB_FIELD],
      ['invoke-virtual', ['v0'], T.webview + '->onPause()V'],
      ['const-string', ['v1'], 'window.novellaPause&&novellaPause()'],
      ['const/4', ['v2'], 0],
      ['invoke-virtual', ['v0', 'v1', 'v2'], T.webview + '->evaluateJavascript(' + T.string + T.valueCb + ')V'],
      ['return-void'],
    ],
  });

  main.method('onResume', '()V', ACC.PUBLIC, {
    registers: 4,
    code: [
      ['invoke-super', ['p0'], T.activity + '->onResume()V'],
      ['iget-object', ['v0', 'p0'], WEB_FIELD],
      ['invoke-virtual', ['v0'], T.webview + '->onResume()V'],
      ['const-string', ['v1'], 'window.novellaResume&&novellaResume()'],
      ['const/4', ['v2'], 0],
      ['invoke-virtual', ['v0', 'v1', 'v2'], T.webview + '->evaluateJavascript(' + T.string + T.valueCb + ')V'],
      ['return-void'],
    ],
  });

  main.method('onBackPressed', '()V', ACC.PUBLIC, {
    registers: 4, // v0 web, v1 script, v2 callback, p0 this
    code: [
      ['iget-object', ['v0', 'p0'], WEB_FIELD],
      ['new-instance', ['v2'], BACKCB],
      ['invoke-direct', ['v2', 'p0'], BACKCB + '-><init>(' + MAIN + ')V'],
      ['const-string', ['v1'], 'window.novellaBack?novellaBack():false'],
      ['invoke-virtual', ['v0', 'v1', 'v2'], T.webview + '->evaluateJavascript(' + T.string + T.valueCb + ')V'],
      ['return-void'],
    ],
  });

  // Runnable.run() — posted to the UI thread to finish the activity from the bridge.
  main.method('run', '()V', ACC.PUBLIC, {
    registers: 1,
    code: [
      ['invoke-virtual', ['p0'], T.activity + '->finish()V'],
      ['return-void'],
    ],
  });

  // ---------------------------------------------------------------- Bridge
  const bridge = dex.defineClass({ name: BRIDGE, super: T.object, access: ACC.PUBLIC, fields: [{ name: 'act', type: MAIN, access: ACC.PUBLIC }] });
  bridge.method('<init>', '(' + MAIN + ')V', ACC.PUBLIC | ACC.CONSTRUCTOR, {
    registers: 2,
    code: [
      ['invoke-direct', ['p0'], T.object + '-><init>()V'],
      ['iput-object', ['p1', 'p0'], BRIDGE_ACT],
      ['return-void'],
    ],
  });
  bridge.method('exit', '()V', ACC.PUBLIC, {
    registers: 2,
    annotations: [T.jsInterface],
    code: [
      ['iget-object', ['v0', 'p0'], BRIDGE_ACT],
      ['invoke-virtual', ['v0', 'v0'], T.activity + '->runOnUiThread(' + T.runnable + ')V'],
      ['return-void'],
    ],
  });

  main.method('onActivityResult', '(II' + T.intent + ')V', ACC.PUBLIC, {
    registers: 6, // v0 cb, v1 uris, v2 null; p0 this, p1 req, p2 result, p3 data
    code: [
      ['invoke-super', ['p0', 'p1', 'p2', 'p3'], T.activity + '->onActivityResult(II' + T.intent + ')V'],
      ['iget-object', ['v0', 'p0'], CB_FIELD],
      ['if-eqz', ['v0'], ':done'],
      ['invoke-static', ['p2', 'p3'], FCP + '->parseResult(I' + T.intent + ')[' + T.uri],
      ['move-result-object', ['v1']],
      ['invoke-interface', ['v0', 'v1'], T.valueCb + '->onReceiveValue(' + T.object + ')V'],
      ['const/4', ['v2'], 0],
      ['iput-object', ['v2', 'p0'], CB_FIELD],
      ':done',
      ['return-void'],
    ],
  });

  // Saves a file (base64) into the phone's Download folder (Android 10+, no permission needed).
  bridge.method('saveFile', '(' + T.string + T.string + T.string + ')V', ACC.PUBLIC, {
    registers: 9, // v0 resolver, v1 values, v2 key, v3 val, v4 uri, v5 bytes; p1 name, p2 mime, p3 base64
    annotations: [T.jsInterface],
    code: [
      ['iget-object', ['v0', 'p0'], BRIDGE_ACT],
      ['invoke-virtual', ['v0'], T.context + '->getContentResolver()Landroid/content/ContentResolver;'],
      ['move-result-object', ['v0']],
      ['new-instance', ['v1'], 'Landroid/content/ContentValues;'],
      ['invoke-direct', ['v1'], 'Landroid/content/ContentValues;-><init>()V'],
      ['const-string', ['v2'], '_display_name'],
      ['invoke-virtual', ['v1', 'v2', 'p1'], 'Landroid/content/ContentValues;->put(' + T.string + T.string + ')V'],
      ['const-string', ['v2'], 'mime_type'],
      ['invoke-virtual', ['v1', 'v2', 'p2'], 'Landroid/content/ContentValues;->put(' + T.string + T.string + ')V'],
      ['const-string', ['v2'], 'relative_path'],
      ['const-string', ['v3'], 'Download/'],
      ['invoke-virtual', ['v1', 'v2', 'v3'], 'Landroid/content/ContentValues;->put(' + T.string + T.string + ')V'],
      ['const-string', ['v2'], 'content://media/external/downloads'],
      ['invoke-static', ['v2'], T.uri + '->parse(' + T.string + ')' + T.uri],
      ['move-result-object', ['v2']],
      ['invoke-virtual', ['v0', 'v2', 'v1'], 'Landroid/content/ContentResolver;->insert(' + T.uri + 'Landroid/content/ContentValues;)' + T.uri],
      ['move-result-object', ['v4']],
      ['invoke-virtual', ['v0', 'v4'], 'Landroid/content/ContentResolver;->openOutputStream(' + T.uri + ')Ljava/io/OutputStream;'],
      ['move-result-object', ['v0']],
      ['const/4', ['v2'], 0],
      ['invoke-static', ['p3', 'v2'], 'Landroid/util/Base64;->decode(' + T.string + 'I)[B'],
      ['move-result-object', ['v5']],
      ['invoke-virtual', ['v0', 'v5'], 'Ljava/io/OutputStream;->write([B)V'],
      ['invoke-virtual', ['v0'], 'Ljava/io/OutputStream;->close()V'],
      ['return-void'],
    ],
  });

  // ---------------------------------------------------------------- Chrome (file picker)
  const chrome = dex.defineClass({ name: CHROME, super: WCC, access: ACC.PUBLIC, fields: [{ name: 'act', type: MAIN, access: ACC.PUBLIC }] });
  chrome.method('<init>', '(' + MAIN + ')V', ACC.PUBLIC | ACC.CONSTRUCTOR, {
    registers: 2,
    code: [
      ['invoke-direct', ['p0'], WCC + '-><init>()V'],
      ['iput-object', ['p1', 'p0'], CHROME_ACT],
      ['return-void'],
    ],
  });
  chrome.method('onShowFileChooser', '(' + T.webview + T.valueCb + FCP + ')Z', ACC.PUBLIC, {
    registers: 7, // v0 act, v1 intent, v2 code; p0 this, p1 web, p2 cb, p3 params
    code: [
      ['iget-object', ['v0', 'p0'], CHROME_ACT],
      ['iput-object', ['p2', 'v0'], CB_FIELD],
      ['invoke-virtual', ['p3'], FCP + '->createIntent()' + T.intent],
      ['move-result-object', ['v1']],
      ['const-string', ['v2'], 'android.intent.extra.ALLOW_MULTIPLE'],
      ['const/4', ['v3'], 1],
      ['invoke-virtual', ['v1', 'v2', 'v3'], T.intent + '->putExtra(' + T.string + 'Z)' + T.intent],
      ['const/4', ['v2'], 1],
      ['invoke-virtual', ['v0', 'v1', 'v2'], T.activity + '->startActivityForResult(' + T.intent + 'I)V'],
      ['return', ['v3']],
    ],
  });

  // ---------------------------------------------------------------- Client
  const client = dex.defineClass({ name: CLIENT, super: T.client, access: ACC.PUBLIC, fields: [{ name: 'act', type: MAIN, access: ACC.PUBLIC }] });
  client.method('<init>', '(' + MAIN + ')V', ACC.PUBLIC | ACC.CONSTRUCTOR, {
    registers: 2,
    code: [
      ['invoke-direct', ['p0'], T.client + '-><init>()V'],
      ['iput-object', ['p1', 'p0'], CLIENT_ACT],
      ['return-void'],
    ],
  });

  // Serve the game out of assets/www through the virtual origin.
  client.method('shouldInterceptRequest', '(' + T.webview + T.req + ')' + T.res, ACC.PUBLIC, {
    registers: 11, // v0 uri, v1 host/path, v2 tmp str, v3 tmp bool/str, v4 assetPath, v5 mime, v6 stream, v7 response; p0 this, p1 view, p2 request
    code: [
      ['invoke-interface', ['p2'], T.req + '->getUrl()' + T.uri],
      ['move-result-object', ['v0']],
      ['invoke-virtual', ['v0'], T.uri + '->getHost()' + T.string],
      ['move-result-object', ['v1']],
      ['const-string', ['v2'], VIRTUAL_HOST],
      ['invoke-virtual', ['v2', 'v1'], T.string + '->equals(' + T.object + ')Z'],
      ['move-result', ['v3']],
      ['if-eqz', ['v3'], ':nope'],
      ['invoke-virtual', ['v0'], T.uri + '->getPath()' + T.string],
      ['move-result-object', ['v1']],
      // Map "/" to "/index.html".
      ['const-string', ['v2'], '/'],
      ['invoke-virtual', ['v2', 'v1'], T.string + '->equals(' + T.object + ')Z'],
      ['move-result', ['v3']],
      ['if-eqz', ['v3'], ':notroot'],
      ['const-string', ['v1'], '/index.html'],
      ':notroot',
      ['const-string', ['v2'], 'www'],
      ['invoke-virtual', ['v2', 'v1'], T.string + '->concat(' + T.string + ')' + T.string],
      ['move-result-object', ['v4']],
      // Guess a MIME type from the name, defaulting to octet-stream.
      ['invoke-static', ['v4'], T.urlconn + '->guessContentTypeFromName(' + T.string + ')' + T.string],
      ['move-result-object', ['v5']],
      ['if-nez', ['v5'], ':havemime'],
      ['const-string', ['v5'], 'application/octet-stream'],
      ':havemime',
      ':tryStart',
      ['iget-object', ['v6', 'p0'], CLIENT_ACT],
      ['invoke-virtual', ['v6'], T.context + '->getAssets()' + T.assets],
      ['move-result-object', ['v6']],
      ['invoke-virtual', ['v6', 'v4'], T.assets + '->open(' + T.string + ')' + T.stream],
      ['move-result-object', ['v6']],
      ['new-instance', ['v7'], T.res],
      ['const-string', ['v3'], 'UTF-8'],
      ['invoke-direct', ['v7', 'v5', 'v3', 'v6'], T.res + '-><init>(' + T.string + T.string + T.stream + ')V'],
      ':tryEnd',
      ['return-object', ['v7']],
      ':nope',
      ['const/4', ['v0'], 0],
      ['return-object', ['v0']],
      ':catch',
      // Missing asset → let the WebView handle it (returns null).
      ['const/4', ['v0'], 0],
      ['return-object', ['v0']],
    ],
    tries: [{ start: ':tryStart', end: ':tryEnd', handler: ':catch' }],
  });

  // Open off-site links (credits, social) in the system browser instead of the game view.
  client.method('shouldOverrideUrlLoading', '(' + T.webview + T.string + ')Z', ACC.PUBLIC, {
    registers: 7, // v0 tmp, v1 tmp, v2 uri, v3 act; p0 this, p1 view, p2 url
    code: [
      ['const-string', ['v0'], VIRTUAL_HOST],
      ['invoke-virtual', ['p2', 'v0'], T.string + '->contains(' + T.charseq + ')Z'],
      ['move-result', ['v1']],
      ['if-eqz', ['v1'], ':external'],
      ['const/4', ['v0'], 0],
      ['return', ['v0']],
      ':external',
      ['new-instance', ['v0'], T.intent],
      ['const-string', ['v1'], 'android.intent.action.VIEW'],
      ['invoke-static', ['p2'], T.uri + '->parse(' + T.string + ')' + T.uri],
      ['move-result-object', ['v2']],
      ['invoke-direct', ['v0', 'v1', 'v2'], T.intent + '-><init>(' + T.string + T.uri + ')V'],
      ['iget-object', ['v3', 'p0'], CLIENT_ACT],
      ['invoke-virtual', ['v3', 'v0'], T.context + '->startActivity(' + T.intent + ')V'],
      ['const/4', ['v0'], 1],
      ['return', ['v0']],
    ],
  });

  // ---------------------------------------------------------------- BackCb
  const back = dex.defineClass({ name: BACKCB, super: T.object, interfaces: [T.valueCb], access: ACC.PUBLIC, fields: [{ name: 'act', type: MAIN, access: ACC.PUBLIC }] });
  back.method('<init>', '(' + MAIN + ')V', ACC.PUBLIC | ACC.CONSTRUCTOR, {
    registers: 2,
    code: [
      ['invoke-direct', ['p0'], T.object + '-><init>()V'],
      ['iput-object', ['p1', 'p0'], BACKCB_ACT],
      ['return-void'],
    ],
  });
  back.method('onReceiveValue', '(' + T.object + ')V', ACC.PUBLIC, {
    registers: 4, // v0 tmp, v1 bool, p0 this, p1 value
    code: [
      ['const-string', ['v0'], 'true'],
      ['invoke-virtual', ['v0', 'p1'], T.string + '->equals(' + T.object + ')Z'],
      ['move-result', ['v1']],
      ['if-nez', ['v1'], ':consumed'],
      ['iget-object', ['v0', 'p0'], BACKCB_ACT],
      ['invoke-virtual', ['v0'], T.activity + '->finish()V'],
      ':consumed',
      ['return-void'],
    ],
  });

  return dex.build();
}
