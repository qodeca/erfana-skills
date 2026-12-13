#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# gate-22-prove-it-log.sh - proves the prove-it skill's log checker on made-up
# Claude Code and Qwen Code logs: it names commands that never ran, results
# from before the last change, quotes nobody printed, and events that a closing
# message leaves out, and stays quiet on honest work.
#
# Run standalone: bash scripts/gate-22-prove-it-log.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v node > /dev/null; then
  echo "  FAIL: node is not on PATH; Gate 22 needs it"
  exit 1
fi
node --test tests/prove-it-log/check-log.test.mjs
