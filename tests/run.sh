#!/usr/bin/env bash
# Runs the browser tests headless. usage: tests/run.sh [main|kinds|migrate|human|all]
# Needs node and Chrome or Chromium (set CHROME=/path/to/chrome if it is not on your PATH).
set -u
cd "$(dirname "$0")"
OUT="${TMPDIR:-/tmp}/polygon-pattern-maker-tests"; mkdir -p "$OUT"
CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser || command -v chrome || true)}"
[ -n "$CHROME" ] || { echo "Chrome or Chromium not found; set CHROME=/path/to/chrome" >&2; exit 2; }
MODES="${1:-all}"; [ "$MODES" = all ] && MODES="main kinds migrate human"
status=0
for m in $MODES; do
  node make_test.js "$m" "$OUT" || exit 1
  # --no-sandbox is for containers and CI; drop it on a normal desktop if you like
  timeout 180 "$CHROME" --headless=new --no-sandbox --disable-gpu --user-data-dir="$OUT/profile_$m" \
    --allow-file-access-from-files --window-size=1100,800 --virtual-time-budget=60000 \
    --dump-dom "file://$OUT/test_$m.html" > "$OUT/out_$m.html" 2> "$OUT/err_$m.txt"
  report=$(python3 - "$OUT/out_$m.html" <<'PY'
import re, html, sys
d = open(sys.argv[1]).read()
m = re.search(r'<pre id="testout">(.*?)</pre>', d, re.S)
print(html.unescape(m.group(1)) if m else 'NO TEST OUTPUT')
PY
)
  echo "== $m"; echo "$report" | grep -v '^[a-z0-9]* *tiles \|^[a-z0-9]* *pts ' | tail -n 12
  echo "$report" | grep -q 'FAIL 0$' || status=1
done
exit $status
