#!/bin/sh
# names.sh : reads the whole built game for names used before they exist, unknown names and the like (a slip like that only shows when that very line runs).
# Needs eslint; ESLINT=path if it is not on the PATH. Prints "0 faults" when clean.
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d); cp test/lint/eslint.config.mjs "$T/"; awk '/<script type="module">/{p=1; sub(/.*<script type="module">/,""); } /<\/script>/{ if(p){p=0} } p' "${ALRGAR_HTML:-dist/alrgar.html}" > "$T/game.mjs"
E=${ESLINT:-$(command -v eslint || echo /opt/node-tools/node_modules/.bin/eslint)}; cd "$T" && "$E" game.mjs --quiet -f json > out.json
node -e 'const m = (JSON.parse(require("fs").readFileSync("out.json"))[0] || { messages: [] }).messages, L = require("fs").readFileSync("game.mjs", "utf8").split("\n"); for (const x of m.slice(0, 40)) console.log(x.ruleId, x.line, x.message, "|", (L[x.line - 1] || "").slice(Math.max(0, x.column - 50), x.column + 50)); console.log(m.length + " faults"); process.exit(m.length ? 1 : 0)'
