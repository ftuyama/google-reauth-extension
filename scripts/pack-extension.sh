#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VERSION="$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")"
OUTPUT="${1:-google-reauth-helper-v${VERSION}.zip}"

rm -f "$OUTPUT"
zip -r "$OUTPUT" \
  manifest.json \
  background.js \
  content.js \
  popup.html \
  popup.js \
  styles/ \
  icons/ \
  -x "*.DS_Store"

echo "Created $OUTPUT ($(du -h "$OUTPUT" | cut -f1))"
