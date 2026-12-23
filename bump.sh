#!/bin/sh
# Stamp styles.css and script.js with their content hash, so browsers never mix a new page with an old cached file.
# Run before committing a change to either file.
set -eu
cd "$(dirname "$0")"
for f in styles.css script.js; do
  h=$(sha256sum "$f" | cut -c1-8)
  sed -i -E "s#\./$f(\?v=[0-9a-f]+)?\"#./$f?v=$h\"#" index.html
done
grep -nE '(styles\.css|script\.js)\?v=' index.html
