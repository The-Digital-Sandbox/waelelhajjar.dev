#!/bin/sh
# Usage: tools/shot.sh <url> <out.png> [width] [height]
set -e
URL="$1"
OUT="$2"
W="${3:-1440}"
H="${4:-900}"
if [ -z "$URL" ] || [ -z "$OUT" ]; then
  echo "usage: shot.sh <url> <out.png> [width] [height]" >&2
  exit 2
fi
case "$URL" in
  http://*|https://*|file://*) ;;
  *) URL="file://$(cd "$(dirname "$URL")" && pwd)/$(basename "$URL")" ;;
esac
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --hide-scrollbars \
  --window-size="$W,$H" --virtual-time-budget=4000 \
  --screenshot="$OUT" "$URL" >/dev/null 2>&1
echo "$OUT"
