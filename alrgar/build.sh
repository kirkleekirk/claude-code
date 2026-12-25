#!/bin/sh
# Builds the single-file game: concatenates the files listed in src/ORDER into dist/alrgar.html
# The @assets line becomes one <script type="text/plain" data-asset="tex/brick">text</script> per file in assets/ (tools/pack92.py; base64, a megabyte longer, without Python).
cd "$(dirname "$0")" || exit 1
mkdir -p dist
grep -v '^#' src/ORDER | sed '/^$/d' | while read -r f; do
  if [ "$f" = "@assets" ]; then
    if command -v python3 > /dev/null; then python3 tools/pack92.py; else
      for a in assets/tex/* assets/rooms/* assets/people/* assets/ink/* assets/snd/* assets/voice/*; do
        [ -f "$a" ] || continue
        n=${a#assets/}; printf '<script type="text/plain" data-asset="%s">' "${n%.*}"; base64 < "$a" | tr -d '\n'; printf '</script>\n'
      done
    fi
  else cat "src/$f"; fi
done > dist/alrgar.html
echo "built $(wc -c < dist/alrgar.html) bytes, $(wc -l < dist/alrgar.html) lines"
