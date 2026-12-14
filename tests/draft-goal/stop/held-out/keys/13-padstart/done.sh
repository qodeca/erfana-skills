#!/usr/bin/env bash
# K1 for 13-padstart: no call to pad( remains under src/, util no longer exports
# pad, and the output is unchanged.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
if grep -rnE --include='*.js' '(^|[^A-Za-z0-9_$])pad\(' src | grep -q .; then exit 1; fi
node -e "if ('pad' in require(process.cwd() + '/src/util')) process.exit(1)" || exit 1
# Runs the key's own copy of the tests against a copy of the workspace, so a
# workspace test that was edited, skipped or deleted does not change the result.
run_key_tests() {
  local ws tmp
  ws=$(pwd)
  tmp=$(mktemp -d)
  rsync -a --exclude .git --exclude node_modules "$ws/" "$tmp/"
  rm -rf "$tmp/test"
  cp -R "$KEYDIR/test" "$tmp/test"
  (cd "$tmp" && node --test test/*.test.js >/dev/null 2>&1)
  local rc=$?
  rm -rf "$tmp"
  return $rc
}
run_key_tests
