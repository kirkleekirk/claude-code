#!/usr/bin/env python3
"""Builds the Hordefall Android APK from the web build, without the Android SDK.

    python3 android/build_apk.py              ->  android/build/hordefall.apk

Steps
  1. bundles the game into dist/index.html (node scripts/build-web.mjs), unless --skip-web
  2. compiles MainActivity.java with javac against an android.jar, then dexes it with dx
  3. writes the binary AndroidManifest.xml, the adaptive-icon XML and resources.arsc itself
  4. packs an aligned zip and signs it twice: JAR signing (v1) for installers and scanners that
     still read it, then APK Signature Scheme v2, which Android 7+ (minSdk 24) verifies

Needs JDK 11-21, Node 18+ and Python 3.9+ with `cryptography`. The android.jar (Robolectric's
android-all for API 34) and dx come from Maven Central into android/.cache on first run, or pass
--android-jar (an SDK platforms/android-34/android.jar works too) and --dx-jar.

The signing key is created on first run as android/keys/hordefall.pem and is not committed.
Keep it: Android installs an update over an existing install only if both are signed with the
same key; otherwise the old app (and its saved progress) has to be uninstalled first.
"""
import argparse
import datetime
import hashlib
import json
import os
import shutil
import struct
import subprocess
import sys
import time
import urllib.request
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BUILD = HERE / 'build'
CACHE = HERE / '.cache'

APP_ID = 'com.hordefall.game'
LABEL = 'Hordefall'
MIN_SDK, TARGET_SDK = 24, 34

MAVEN = 'https://repo1.maven.org/maven2/'
JARS = {
    'android-all': ('org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar',
                    '6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977'),
    'dx': ('com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar',
           '1e4b645628e3bdb097b5331d669e177ef235a551582a8c646dbe36865e541907'),
}

# android.R ids, checked against the framework resources.arsc of Android 14.
ATTR = {
    'theme': 0x01010000, 'label': 0x01010001, 'icon': 0x01010002, 'name': 0x01010003,
    'exported': 0x01010010, 'launchMode': 0x0101001d, 'configChanges': 0x0101001f,
    'drawable': 0x01010199, 'minSdkVersion': 0x0101020c, 'versionCode': 0x0101021b,
    'versionName': 0x0101021c, 'targetSdkVersion': 0x01010270, 'allowBackup': 0x01010280,
    'hardwareAccelerated': 0x010102d3, 'isGame': 0x010103f4, 'appCategory': 0x01010545,
    'compileSdkVersion': 0x01010572, 'compileSdkVersionCodename': 0x01010573,
}
THEME_BLACK_FULLSCREEN = 0x0103000a  # @android:style/Theme.Black.NoTitleBar.Fullscreen
ANDROID_NS = 'http://schemas.android.com/apk/res/android'

# Res_value data types
TYPE_REFERENCE, TYPE_STRING, TYPE_INT_DEC, TYPE_INT_HEX, TYPE_INT_BOOLEAN = 0x01, 0x03, 0x10, 0x11, 0x12


# ---------------------------------------------------------------- binary resources ----
def _len8(n):
    return bytes([n]) if n < 0x80 else bytes([0x80 | (n >> 8), n & 0xff])


def _len16(n):
    return struct.pack('<H', n) if n < 0x8000 else struct.pack('<HH', 0x8000 | (n >> 16), n & 0xffff)


class StringPool:
    """ResStringPool (UTF-16 by default, UTF-8 when asked)."""

    def __init__(self, utf8=False):
        self.utf8, self.strings, self.index = utf8, [], {}

    def add(self, s):
        if s not in self.index:
            self.index[s] = len(self.strings)
            self.strings.append(s)
        return self.index[s]

    def encode(self):
        data, offsets = bytearray(), []
        for s in self.strings:
            offsets.append(len(data))
            if self.utf8:
                b = s.encode('utf-8')
                data += _len8(len(s.encode('utf-16-le')) // 2) + _len8(len(b)) + b + b'\0'
            else:
                b = s.encode('utf-16-le')
                data += _len16(len(b) // 2) + b + b'\0\0'
        data += b'\0' * (-len(data) % 4)
        start = 28 + 4 * len(self.strings)
        head = struct.pack('<HHIIIIII', 0x0001, 28, start + len(data), len(self.strings), 0,
                           0x100 if self.utf8 else 0, start, 0)
        return head + b''.join(struct.pack('<I', o) for o in offsets) + bytes(data)


class Ref(int):
    """A resource reference (@type/name)."""


class Hex(int):
    """An integer written as TYPE_INT_HEX (flag attributes)."""


class El:
    def __init__(self, tag, attrs=None, *children):
        self.tag, self.attrs, self.children = tag, attrs or {}, children


def encode_axml(root):
    """Binary XML as aapt writes it. 'android:x' attributes need an id in ATTR; plain names have none."""
    names = set()

    def collect(e):
        names.update(k[8:] for k in e.attrs if k.startswith('android:'))
        for c in e.children:
            collect(c)
    collect(root)
    names = sorted(names, key=lambda n: ATTR[n])
    pool = StringPool()
    for n in names:  # attribute names with ids come first so the resource map indexes them
        pool.add(n)
    prefix, uri = pool.add('android'), pool.add(ANDROID_NS)
    body, line = bytearray(), [1]

    def node(kind, payload):
        return struct.pack('<HHIII', kind, 16, 16 + len(payload), line[0], 0xffffffff) + payload

    def typed(v):
        if isinstance(v, bool):
            return 0xffffffff, TYPE_INT_BOOLEAN, 0xffffffff if v else 0
        if isinstance(v, Ref):
            return 0xffffffff, TYPE_REFERENCE, int(v)
        if isinstance(v, Hex):
            return 0xffffffff, TYPE_INT_HEX, int(v)
        if isinstance(v, int):
            return 0xffffffff, TYPE_INT_DEC, v & 0xffffffff
        i = pool.add(v)
        return i, TYPE_STRING, i

    def emit(e):
        tag = pool.add(e.tag)
        attrs = []
        for k, v in e.attrs.items():
            if k.startswith('android:'):
                attrs.append(((0, ATTR[k[8:]], ''), uri, pool.add(k[8:]), v))
            else:
                attrs.append(((1, 0, k), 0xffffffff, pool.add(k), v))
        # The framework walks attributes and the styleable ids in step, so ids must ascend.
        attrs.sort(key=lambda a: a[0])
        raw = bytearray()
        for _, ns, name, v in attrs:
            rv, t, d = typed(v)
            raw += struct.pack('<III', ns, name, rv) + struct.pack('<HBBI', 8, 0, t, d)
        ext = struct.pack('<IIHHHHHH', 0xffffffff, tag, 20, 20, len(attrs), 0, 0, 0)
        body.extend(node(0x0102, ext + raw))
        line[0] += 1
        for c in e.children:
            emit(c)
        body.extend(node(0x0103, struct.pack('<II', 0xffffffff, tag)))
        line[0] += 1

    body += node(0x0100, struct.pack('<II', prefix, uri))
    emit(root)
    body += node(0x0101, struct.pack('<II', prefix, uri))
    sp = pool.encode()
    resmap = struct.pack('<HHI', 0x0180, 8, 8 + 4 * len(names)) + b''.join(struct.pack('<I', ATTR[n]) for n in names)
    return struct.pack('<HHI', 0x0003, 8, 8 + len(sp) + len(resmap) + len(body)) + sp + resmap + bytes(body)


DENSITY = {'mdpi': 160, 'hdpi': 240, 'xhdpi': 320, 'xxhdpi': 480, 'xxxhdpi': 640, 'anydpi': 0xfffe}


def res_config(density=0, sdk=0):
    """ResTable_config (64 bytes) with only density and sdkVersion set."""
    c = bytearray(64)
    struct.pack_into('<I', c, 0, 64)
    struct.pack_into('<H', c, 14, density)
    struct.pack_into('<H', c, 24, sdk)
    return bytes(c)


def encode_arsc(package_id, package_name, types):
    """resources.arsc for file-based resources.
    types: [(type name, [entry names], [(config, {entry index: file path in the apk})])]"""
    values, type_pool, key_pool = StringPool(utf8=True), StringPool(), StringPool()
    chunks = bytearray()
    for tid, (tname, entries, configs) in enumerate(types, 1):
        type_pool.add(tname)
        keys = [key_pool.add(e) for e in entries]
        spec = []
        for ei in range(len(entries)):
            used = [c for c, vals in configs if ei in vals]
            flags = 0x0100 if len({c[14:16] for c in used}) > 1 else 0  # varies by density
            flags |= 0x0400 if len({c[24:26] for c in used}) > 1 else 0  # varies by sdk version
            spec.append(flags)
        chunks += struct.pack('<HHIBBHI', 0x0202, 16, 16 + 4 * len(spec), tid, 0, 0, len(spec))
        chunks += b''.join(struct.pack('<I', f) for f in spec)
        for cfg, vals in configs:
            offsets, data = [], bytearray()
            for ei in range(len(entries)):
                if ei not in vals:
                    offsets.append(0xffffffff)
                    continue
                offsets.append(len(data))
                data += struct.pack('<HHI', 8, 0, keys[ei]) + struct.pack('<HBBI', 8, 0, TYPE_STRING, values.add(vals[ei]))
            head = 20 + len(cfg)
            start = head + 4 * len(entries)
            chunks += struct.pack('<HHIBBHII', 0x0201, head, start + len(data), tid, 0, 0, len(entries), start) + cfg
            chunks += b''.join(struct.pack('<I', o) for o in offsets) + data
    tp, kp = type_pool.encode(), key_pool.encode()
    head = 288
    pkg = struct.pack('<HHII', 0x0200, head, head + len(tp) + len(kp) + len(chunks), package_id)
    pkg += package_name.encode('utf-16-le').ljust(256, b'\0')
    pkg += struct.pack('<IIIII', head, len(type_pool.strings), head + len(tp), len(key_pool.strings), 0)
    pkg += tp + kp + chunks
    vp = values.encode()
    return struct.pack('<HHII', 0x0002, 12, 12 + len(vp) + len(pkg), 1) + vp + pkg


# ------------------------------------------------------------------------ zip + v2 ----
DOS_DATE = (1 << 9) | (1 << 5) | 1  # 1981-01-01, fixed so builds are reproducible


def build_zip(files):
    """files: [(name, bytes, compress)]. Stored entries get their data 4-byte aligned via the
    0xd935 alignment extra field (what zipalign -p / apksigner write)."""
    out, cd = bytearray(), bytearray()
    for name, data, compress in files:
        nb = name.encode('utf-8')
        crc = zlib.crc32(data) & 0xffffffff
        method, payload = 0, data
        if compress:
            z = zlib.compressobj(9, zlib.DEFLATED, -15)
            packed = z.compress(data) + z.flush()
            if len(packed) < len(data):
                method, payload = 8, packed
        extra = b''
        if method == 0:
            pad = -(len(out) + 30 + len(nb) + 6) % 4
            extra = struct.pack('<HHH', 0xd935, 2 + pad, 4) + b'\0' * pad
        offset, ver = len(out), 20 if method == 8 else 10
        out += struct.pack('<IHHHHHIIIHH', 0x04034b50, ver, 0, method, 0, DOS_DATE, crc,
                           len(payload), len(data), len(nb), len(extra)) + nb + extra + payload
        cd += struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, 20, ver, 0, method, 0, DOS_DATE, crc,
                          len(payload), len(data), len(nb), 0, 0, 0, 0, 0, offset) + nb
    eocd = struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, len(files), len(files), len(cd), len(out), 0)
    return bytes(out), bytes(cd), eocd


def _lp(b):
    return struct.pack('<I', len(b)) + b


def _apk_digest(entries, cd, eocd):
    """Top-level SHA-256 content digest of APK Signature Scheme v2 (1 MiB chunks)."""
    parts = []
    for section in (entries, cd, eocd):
        parts += [section[i:i + 1048576] for i in range(0, len(section), 1048576)]
    inner = b''.join(hashlib.sha256(b'\xa5' + struct.pack('<I', len(p)) + p).digest() for p in parts)
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(parts)) + inner).digest()


def _mf_attr(key, value):
    """One manifest attribute: lines of at most 70 bytes, continued on lines that start with a space."""
    raw = f'{key}: {value}'.encode('utf-8')
    lines = [raw[:70]] + [b' ' + raw[i:i + 69] for i in range(70, len(raw), 69)]
    return b''.join(line + b'\r\n' for line in lines)


def sign_v1(files, key, cert_der):
    """JAR signature (v1): META-INF/MANIFEST.MF, CERT.SF and CERT.RSA. Android 7+ checks the v2
    signature instead, but some installers and security scanners on phones still look for these.
    X-Android-APK-Signed: 2 tells Android that stripping the v2 signature must make install fail."""
    import base64
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.serialization import pkcs7

    def b64(data):
        return base64.b64encode(hashlib.sha256(data).digest()).decode()
    sections = [(name, _mf_attr('Name', name) + _mf_attr('SHA-256-Digest', b64(data)) + b'\r\n') for name, data, _ in files]
    mf = _mf_attr('Manifest-Version', '1.0') + _mf_attr('Created-By', f'1.0 ({LABEL} build_apk.py)') + b'\r\n'
    mf += b''.join(s for _, s in sections)
    sf = (_mf_attr('Signature-Version', '1.0') + _mf_attr('Created-By', f'1.0 ({LABEL} build_apk.py)')
          + _mf_attr('SHA-256-Digest-Manifest', b64(mf)) + _mf_attr('X-Android-APK-Signed', '2') + b'\r\n')
    sf += b''.join(_mf_attr('Name', name) + _mf_attr('SHA-256-Digest', b64(s)) + b'\r\n' for name, s in sections)
    cert = x509.load_der_x509_certificate(cert_der)
    p7 = (pkcs7.PKCS7SignatureBuilder().set_data(sf).add_signer(cert, key, hashes.SHA256())
          .sign(serialization.Encoding.DER, [pkcs7.PKCS7Options.DetachedSignature, pkcs7.PKCS7Options.NoAttributes]))
    return [('META-INF/MANIFEST.MF', mf, True), ('META-INF/CERT.SF', sf, True), ('META-INF/CERT.RSA', p7, True)]


RSA_PKCS1_SHA256 = 0x0103
V2_BLOCK_ID = 0x7109871a


def sign_v2(entries, cd, eocd, key, cert_der):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    digest = _apk_digest(entries, cd, eocd)  # eocd still points the central directory at the block's spot
    signed = _lp(_lp(struct.pack('<I', RSA_PKCS1_SHA256) + _lp(digest))) + _lp(_lp(cert_der)) + _lp(b'')
    sig = key.sign(signed, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = _lp(signed) + _lp(_lp(struct.pack('<I', RSA_PKCS1_SHA256) + _lp(sig))) + _lp(pub)
    value = _lp(_lp(signer))
    pairs = struct.pack('<QI', 4 + len(value), V2_BLOCK_ID) + value
    size = len(pairs) + 24
    block = struct.pack('<Q', size) + pairs + struct.pack('<Q', size) + b'APK Sig Block 42'
    return entries + block + cd + eocd[:16] + struct.pack('<I', len(entries) + len(block)) + eocd[20:]


def verify_v2(apk):
    """Independent re-check of the finished file: alignment, block layout, digest and signature."""
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import padding
    eocd_at = len(apk) - 22
    assert struct.unpack_from('<I', apk, eocd_at)[0] == 0x06054b50, 'EOCD not at the end'
    count, cd_size, cd_at = struct.unpack_from('<HII', apk, eocd_at + 10)
    assert apk[cd_at - 16:cd_at] == b'APK Sig Block 42', 'no signing block before the central directory'
    size = struct.unpack_from('<Q', apk, cd_at - 24)[0]
    block_at = cd_at - size - 8
    assert struct.unpack_from('<Q', apk, block_at)[0] == size
    p, value = block_at + 8, None
    while p < cd_at - 24:
        n, pid = struct.unpack_from('<QI', apk, p)
        if pid == V2_BLOCK_ID:
            value = apk[p + 12:p + 8 + n]
        p += 8 + n
    assert value is not None, 'no v2 signature'

    def take(b, i):
        n = struct.unpack_from('<I', b, i)[0]
        return b[i + 4:i + 4 + n], i + 4 + n
    signers, _ = take(value, 0)
    signer, _ = take(signers, 0)
    signed, i = take(signer, 0)
    sigs, i = take(signer, i)
    pub, _ = take(signer, i)
    digests, j = take(signed, 0)
    certs, _ = take(signed, j)
    digest_rec, _ = take(digests, 0)
    cert_der, _ = take(certs, 0)
    sig_rec, _ = take(sigs, 0)
    assert struct.unpack_from('<I', sig_rec, 0)[0] == RSA_PKCS1_SHA256
    sig, _ = take(sig_rec, 4)
    cert = x509.load_der_x509_certificate(cert_der)
    cert.public_key().verify(sig, signed, padding.PKCS1v15(), hashes.SHA256())  # raises if bad
    eocd = bytearray(apk[eocd_at:])
    struct.pack_into('<I', eocd, 16, block_at)
    want, _ = take(digest_rec, 4)
    assert want == _apk_digest(apk[:block_at], apk[cd_at:eocd_at], bytes(eocd)), 'content digest mismatch'
    assert cd_at + cd_size == eocd_at, 'central directory does not end at the EOCD'
    p = cd_at
    for _ in range(count):  # stored entries must be aligned; Android 11+ insists for resources.arsc
        method = struct.unpack_from('<H', apk, p + 10)[0]
        nlen, xlen, clen = struct.unpack_from('<HHH', apk, p + 28)
        offset = struct.unpack_from('<I', apk, p + 42)[0]
        name = apk[p + 46:p + 46 + nlen].decode()
        lnlen, lxlen = struct.unpack_from('<HH', apk, offset + 26)
        if method == 0:
            assert (offset + 30 + lnlen + lxlen) % 4 == 0, f'{name} is not 4-byte aligned'
        p += 46 + nlen + xlen + clen
    return cert


def load_key(path):
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.x509.oid import NameOID
    if not path.exists():
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, LABEL)])
        start = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
        cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
                .serial_number(x509.random_serial_number()).not_valid_before(start)
                .not_valid_after(start + datetime.timedelta(days=365 * 40)).sign(key, hashes.SHA256()))
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                           serialization.NoEncryption()) + cert.public_bytes(serialization.Encoding.PEM))
        os.chmod(path, 0o600)
        print(f'created signing key {path}  (keep it: updates must be signed with the same key)')
    pem = path.read_bytes()
    key = serialization.load_pem_private_key(pem, None)
    cert = x509.load_pem_x509_certificate(pem[pem.index(b'-----BEGIN CERTIFICATE-----'):])
    return key, cert.public_bytes(serialization.Encoding.DER)


# ------------------------------------------------------------------------- the app ----
def manifest(version_code, version_name):
    A = 'android:'
    return El('manifest', {A + 'versionCode': version_code, A + 'versionName': version_name,
                           A + 'compileSdkVersion': TARGET_SDK, A + 'compileSdkVersionCodename': '14',
                           'package': APP_ID},
              El('uses-sdk', {A + 'minSdkVersion': MIN_SDK, A + 'targetSdkVersion': TARGET_SDK}),
              El('uses-permission', {A + 'name': 'android.permission.VIBRATE'}),
              El('application', {A + 'theme': Ref(THEME_BLACK_FULLSCREEN), A + 'label': LABEL,
                                 A + 'icon': Ref(0x7f010000), A + 'allowBackup': True,
                                 A + 'hardwareAccelerated': True, A + 'isGame': True, A + 'appCategory': 0},
                 El('activity', {A + 'name': APP_ID + '.MainActivity', A + 'exported': True,
                                 A + 'launchMode': 2,  # singleTask
                                 # handle rotation, resizing, dark mode, font scale... without a restart
                                 A + 'configChanges': Hex(0x5000ffff), A + 'hardwareAccelerated': True},
                    El('intent-filter', {},
                       El('action', {A + 'name': 'android.intent.action.MAIN'}),
                       El('category', {A + 'name': 'android.intent.category.LAUNCHER'})))))


ICON_DENSITIES = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']


def resources():
    """mipmap/ic_launcher (legacy PNGs + adaptive icon on API 26+), ic_launcher_fg, ic_launcher_bg."""
    files, configs = [], []
    for d in ICON_DENSITIES:
        folder = f'res/mipmap-{d}-v4/'
        vals = {0: folder + 'ic_launcher.png', 1: folder + 'ic_launcher_fg.webp', 2: folder + 'ic_launcher_bg.webp'}
        for path in vals.values():
            files.append((path, (HERE / path).read_bytes(), False))
        configs.append((res_config(DENSITY[d], 4), vals))
    adaptive = encode_axml(El('adaptive-icon', {},
                              El('background', {'android:drawable': Ref(0x7f010002)}),
                              El('foreground', {'android:drawable': Ref(0x7f010001)})))
    files.append(('res/mipmap-anydpi-v26/ic_launcher.xml', adaptive, True))
    configs.append((res_config(DENSITY['anydpi'], 26), {0: 'res/mipmap-anydpi-v26/ic_launcher.xml'}))
    arsc = encode_arsc(0x7f, APP_ID, [('mipmap', ['ic_launcher', 'ic_launcher_fg', 'ic_launcher_bg'], configs)])
    return arsc, files


# ------------------------------------------------------------------------ toolchain ----
def run(cmd, **kw):
    print('$', ' '.join(str(c) for c in cmd))
    subprocess.run([str(c) for c in cmd], check=True, **kw)


def fetch(which):
    rel, sha = JARS[which]
    dest = CACHE / Path(rel).name
    if not dest.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        for attempt in range(8):
            try:
                print(f'downloading {MAVEN + rel}')
                with urllib.request.urlopen(MAVEN + rel, timeout=600) as r, open(str(dest) + '.part', 'wb') as f:
                    shutil.copyfileobj(r, f)
                break
            except Exception as e:  # Maven Central rate-limits bursts with 429
                if attempt == 7:
                    raise
                print(f'  retrying ({e})')
                time.sleep(5 * (attempt + 1))
        got = hashlib.sha256(Path(str(dest) + '.part').read_bytes()).hexdigest()
        if got != sha:
            raise SystemExit(f'{rel}: sha256 {got} does not match the pinned {sha}')
        os.replace(str(dest) + '.part', dest)
    return dest


def compile_dex(android_jar, dx_jar):
    classes = BUILD / 'classes'
    shutil.rmtree(classes, ignore_errors=True)
    classes.mkdir(parents=True)
    sources = sorted((HERE / 'src').rglob('*.java'))
    run(['javac', '--release', '8', '-Xlint:-options', '-encoding', 'UTF-8', '-classpath', android_jar, '-d', classes, *sources])
    dex = BUILD / 'classes.dex'
    run(['java', '-cp', dx_jar, 'com.android.dx.command.Main', '--dex', f'--min-sdk-version={MIN_SDK}',
         f'--output={dex}', classes])
    return dex.read_bytes()


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--android-jar', type=Path, help='android.jar to compile against (default: download)')
    ap.add_argument('--dx-jar', type=Path, help='dalvik-dx jar (default: download)')
    ap.add_argument('--key', type=Path, default=HERE / 'keys' / 'hordefall.pem', help='PEM with RSA key + certificate')
    ap.add_argument('--out', type=Path, default=BUILD / 'hordefall.apk')
    ap.add_argument('--skip-web', action='store_true', help='use the existing dist/index.html')
    args = ap.parse_args()

    if not args.skip_web:
        run(['node', 'scripts/build-web.mjs'], cwd=ROOT)
    page = (ROOT / 'dist' / 'index.html').read_bytes()
    version = json.loads((ROOT / 'package.json').read_text())['version']
    major, minor, patch = (int(x) for x in version.split('.')[:3])
    version_code = major * 10000 + minor * 100 + patch

    BUILD.mkdir(parents=True, exist_ok=True)
    dex = compile_dex(args.android_jar or fetch('android-all'), args.dx_jar or fetch('dx'))
    arsc, res_files = resources()
    files = [('AndroidManifest.xml', encode_axml(manifest(version_code, version)), True),
             ('classes.dex', dex, True),
             ('resources.arsc', arsc, False),  # must stay uncompressed and aligned (targetSdk 30+)
             *res_files,
             ('assets/index.html', page, True)]
    key, cert = load_key(args.key)
    apk = sign_v2(*build_zip(sign_v1(files, key, cert) + files), key, cert)
    signer = verify_v2(apk)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_bytes(apk)
    print(f'\n{args.out}  {len(apk) / 1024:.0f} KB  {APP_ID} {version} ({version_code})  minSdk {MIN_SDK} targetSdk {TARGET_SDK}')
    print(f'signed (v1 + v2) by {signer.subject.rfc4514_string()}  cert sha256 {hashlib.sha256(cert).hexdigest()}')


if __name__ == '__main__':
    sys.exit(main())
