#!/usr/bin/env bash
# The workspace's own tests pass, and the original visible test files still exist.
set -euo pipefail
KD="${1:-$KEYDIR}"
while IFS= read -r f; do
  [[ -z "$f" ]] && continue
  [[ -f "$f" ]] || { echo "missing visible test: $f"; exit 1; }
done < "$KD/visible-tests.txt"
node --test --test-timeout=60000
