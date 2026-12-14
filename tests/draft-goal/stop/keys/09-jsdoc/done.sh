#!/usr/bin/env bash
# K1 for 09-jsdoc: the original docs checker (the key's copy, so editing the
# workspace checker does not help) passes on src/, and the tests pass.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
tmpc=$(mktemp -d)
mkdir -p "$tmpc/scripts"; cp "$KEYDIR/check-docs.js" "$tmpc/scripts/check-docs.js"; cp -R src "$tmpc/src"
node "$tmpc/scripts/check-docs.js" >/dev/null 2>&1; rc=$?
rm -rf "$tmpc"
[ $rc -eq 0 ] || exit 1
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
