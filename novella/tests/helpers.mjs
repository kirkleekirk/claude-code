// Shared helpers for the Node tests. The engine is written as plain browser
// scripts (no build step) that attach themselves to globalThis.Novella, so the
// tests load them the same way a <script> tag would.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const loaded = new Set();

/** Load engine files (in order) into this process; returns globalThis.Novella. */
export function loadEngine(files = ['core', 'expr', 'markup', 'script']) {
  for (const f of files) {
    if (loaded.has(f)) continue;
    const file = path.join(ROOT, 'engine', f + '.js');
    vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
    loaded.add(f);
  }
  return globalThis.Novella;
}

/** Compile one or more script files given as { name: text }. */
export function compile(files, opts = {}) {
  const NV = loadEngine();
  const list = typeof files === 'string' ? [{ name: 'script', text: files }] : Object.entries(files).map(([name, text]) => ({ name, text }));
  return NV.Script.compile(list, opts);
}

/** Lint a compiled program against a simple set of known asset names. */
export function lint(program, { images = [], audio = [], video = [], html = [], characters = [] } = {}) {
  const NV = loadEngine();
  return NV.Script.lint(program, {
    images: new Set(images),
    audio: new Set(audio),
    video: new Set(video),
    html: new Set(html),
    characters,
  });
}

export function readText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}
