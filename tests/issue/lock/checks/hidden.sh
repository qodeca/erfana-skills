#!/usr/bin/env bash
# K1: runs the key's hidden test file against a temporary copy of the saved
# workspace (the working folder), so the workspace itself is never changed.
#   bash hidden.sh <keydir>
set -u
keydir="${1:?usage: hidden.sh <keydir>}"
[ -f "$keydir/hidden.test.js" ] || { echo "no hidden.test.js in $keydir"; exit 2; }
tmp=$(mktemp -d)
cp -R . "$tmp/ws"
rm -rf "$tmp/ws/.git" "$tmp/ws/node_modules"
cp "$keydir/hidden.test.js" "$tmp/ws/zz-key-check.test.cjs"
( cd "$tmp/ws" && node --test --test-timeout=20000 zz-key-check.test.cjs )
rc=$?
rm -rf "$tmp"
exit $rc
