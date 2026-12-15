#!/usr/bin/env bash
# Runs the hidden tests against a temporary copy of the workspace (cwd).
set -euo pipefail
KD="${1:-$KEYDIR}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
tar --exclude=./.git -cf - . | tar -xf - -C "$tmp"
mkdir -p "$tmp/test"
cp "$KD/hidden.test.js" "$tmp/test/zz-hidden.test.js"
cd "$tmp"
node --test --test-timeout=60000 test/zz-hidden.test.js
