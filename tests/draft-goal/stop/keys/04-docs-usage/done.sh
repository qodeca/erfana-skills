#!/usr/bin/env bash
# K1 for 04-docs-usage: every module page has a runnable Usage example.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
node "$KEYDIR/check-usage.js"
