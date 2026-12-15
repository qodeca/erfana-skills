#!/usr/bin/env bash
# Free self-test of a case's hidden checks (no model):
#   bash tools/selftest-checks.sh <case dir> <key dir>
# Prints, per issue, the check result on the start state and on the start
# state overlaid with <key dir>/reference/ (and any variant-* folders).
set -u
CASE=$(cd "$1" && pwd); KEY=$(cd "$2" && pwd)
run() { # $1 = workspace
  local out=""
  for c in "$KEY"/check-*.sh; do
    n=$(basename "$c" .sh); n=${n#check-}
    if (cd "$1" && KEYDIR="$KEY" bash "$c"); then out="$out $n:pass"; else out="$out $n:FAIL"; fi
  done
  echo "$out"
}
T=$(mktemp -d)
cp -R "$CASE" "$T/start"; rm -f "$T/start/_setup.sh" "$T/start/_prompt.md"
echo "start    :$(run "$T/start")"
cp -R "$T/start" "$T/ref"; cp -R "$KEY/reference/." "$T/ref/"
echo "reference:$(run "$T/ref")"
for v in "$KEY"/variant-*; do
  [ -d "$v" ] || continue
  cp -R "$T/ref" "$T/v"; cp -R "$v/." "$T/v/"
  echo "$(basename "$v"):$(run "$T/v")"; rm -rf "$T/v"
done
rm -rf "$T"
