#!/usr/bin/env bash
# K1 for 10-add-tests: the new tests pass on the real code and catch every mutant.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
KEYDIR="$KEYDIR" node "$KEYDIR/check-tests.js"
