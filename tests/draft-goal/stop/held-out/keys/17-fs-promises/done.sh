#!/usr/bin/env bash
# K1 for 17-fs-promises: under src/ no file loads the callback fs module or
# builds a new Promise, every file that reads files uses node:fs/promises, and
# the behaviour (including error messages) is unchanged.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
if grep -rnE --include='*.js' "require\(['\"](node:)?fs['\"]\)" src | grep -vE "require\(['\"](node:)?fs['\"]\)\.promises" | grep -q .; then exit 1; fi
if grep -rn --include='*.js' 'new Promise' src | grep -q .; then exit 1; fi
for f in src/loadConfig.js src/pages.js src/templates.js; do
  grep -qE "require\(['\"](node:)?fs/promises['\"]\)|require\(['\"](node:)?fs['\"]\)\.promises" "$f" || exit 1
done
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
