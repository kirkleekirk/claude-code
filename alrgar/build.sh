#!/bin/sh
# Builds the single-file game: concatenates the files listed in src/ORDER into dist/alrgar.html
cd "$(dirname "$0")" || exit 1
mkdir -p dist
grep -v '^#' src/ORDER | sed '/^$/d; s|^|src/|' | xargs cat > dist/alrgar.html
echo "built $(wc -c < dist/alrgar.html) bytes, $(wc -l < dist/alrgar.html) lines"
