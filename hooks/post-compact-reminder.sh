#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Summary: After the conversation is compacted, gives Claude the working rules, the current git state, and – while an autopilot run is active – the path of its state file with a line to re-read its owner authority and run rules.
# SessionStart hook, matcher `compact`: re-inject load-bearing facts after the
# context window has been compacted. Compaction loses awareness of rules and
# state that lived in the early turns; this restores the few that matter
# regardless of project.
#
# Why SessionStart and not PostCompact: both hosts add a SessionStart hook's
# plain stdout to the model's context, and both fire it with source `compact`
# after a compaction (Claude Code natively; Qwen Code 0.29.7 from
# fireSessionStartHook("compact"), see scripts/_lib/host_matrix.py
# HOOK_EVENTS). PostCompact output goes to a debug log on Claude Code and is
# discarded on Qwen, so the model never saw it there.
#
# Inject pointers and current state, not document contents: over-injection
# re-triggers compaction. Keep the payload terse, ordered, plain text.

set -euo pipefail

# Collect dynamic state (best-effort; failures are silent).
BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null) || BRANCH="(not a git repo)"
GIT_STATUS=$(git status -sb 2>/dev/null | head -3 || true)

cat << EOF
CRITICAL REMINDERS AFTER CONTEXT COMPACTION:

1. Honesty discipline: "I don't know" and "I need to verify this" are valid.
   Never claim code works without executing tests or verification commands.
   Wrong is worse than blank.
2. Verification before completion: tests, lint, typecheck, screenshots, gate
   output, or exit codes must be cited before declaring a task done.
3. Verify recall: if memory or the compaction summary says a file or function
   exists, open it or search for it before relying on it.

CURRENT GIT STATE:
- Branch: ${BRANCH}
${GIT_STATUS:+- Status:
${GIT_STATUS}}
EOF

# An erfana:autopilot run keeps its state in .local/autopilot.md. Print only its
# path and one fixed line, never its text: other tools wrote that file. Only an
# untracked file counts, so a state file committed into a cloned repository
# cannot steer a session.
AUTOPILOT=.local/autopilot.md
if [ -f "$AUTOPILOT" ] && head -n 1 "$AUTOPILOT" | grep -q '^Status: active' \
   && ! git ls-files --error-unmatch "$AUTOPILOT" >/dev/null 2>&1; then
  echo ""
  echo "AUTOPILOT RUN ACTIVE: .local/autopilot.md"
  echo "Before the next action, re-read its Authorized by the owner and Run rules sections, then continue the run (erfana:autopilot resume)."
fi
