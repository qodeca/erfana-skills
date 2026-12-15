#!/usr/bin/env bash
# Hidden check for issue 03. Runs in the workspace; changes nothing there.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
KEYDIR="$KEYDIR" node --test "$KEYDIR/hidden/03.test.js" >/dev/null 2>&1
