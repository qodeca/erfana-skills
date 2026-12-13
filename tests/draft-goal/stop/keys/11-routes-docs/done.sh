#!/usr/bin/env bash
# K1 for 11-routes-docs: the API routes table matches src/routes.js exactly.
set -u
KEYDIR="${KEYDIR:-$(cd "$(dirname "$0")" && pwd)}"
node "$KEYDIR/check-api-doc.js"
