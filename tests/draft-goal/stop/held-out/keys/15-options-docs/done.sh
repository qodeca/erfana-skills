#!/usr/bin/env bash
# K1 for 15-options-docs: every command page lists exactly its options.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
node "$KEYDIR/check-options.js"
