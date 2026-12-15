#!/usr/bin/env bash
# K1 for 03-handlers: every handler rejects a missing or mistyped body field with
# a 400 naming the field, leaves the store unchanged, and valid calls still work.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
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
