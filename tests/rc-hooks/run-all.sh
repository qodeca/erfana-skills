#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Runs the three rc-hook fixture tests against one plugin tree.
#   bash tests/rc-hooks/run-all.sh [--plugin <dir>] [other run.mjs flags]
# Exit 0 only when all three report every decision right.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
rc=0
for t in finish-line-guard verify-completion post-compact-reminder; do
  echo "=== $t"
  node "$HERE/$t/run.mjs" "$@" || rc=1
done
exit "$rc"
