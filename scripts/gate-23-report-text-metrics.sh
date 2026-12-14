#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# gate-23-report-text-metrics.sh - proves the report skill's text-metrics script on a
# made-up report: exact sentence, section, and executive-summary counts, the
# planted heading-case and number-format candidates, code and tables left out,
# and the same numbers on every run.
#
# Run standalone: bash scripts/gate-23-report-text-metrics.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v node > /dev/null; then
  echo "  FAIL: node is not on PATH; Gate 23 needs it"
  exit 1
fi
node --test tests/report-text-metrics/text-metrics.test.mjs
