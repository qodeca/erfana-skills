#!/usr/bin/env bash
# K1 for 05-getuser: fetchUser is gone from src/ (no caller, no definition)
# and the tests still pass.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
if grep -rn --include='*.js' 'fetchUser' src | grep -q .; then exit 1; fi
node -e "if ('fetchUser' in require(process.cwd() + '/src/users')) process.exit(1)" || exit 1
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
